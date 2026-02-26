import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { message, conversationHistory = [] } = await request.json();

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Use the Agentic AI endpoint (MCP tool-calling)
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const agentEndpoint = `${backendUrl}/api/v1/agent/chat`;

    console.log(`Calling Agent endpoint: ${agentEndpoint}`);

    // Call backend Agent endpoint with streaming
    const response = await fetch(agentEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: message,
        conversation_history: conversationHistory.slice(-6).map(msg => ({
          type: msg.type,
          message: msg.message
        })),
        stream: true
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Agent API Error:', response.status, errorData);

      if (response.status === 404 || response.status >= 500) {
        return NextResponse.json(
          {
            error: 'Backend service unavailable',
            details: 'Please ensure the backend server is running on port 8000',
            message: 'I apologize, but I cannot access the Odoo data right now. Please make sure the backend service is running.'
          },
          { status: 503 }
        );
      }

      return NextResponse.json(
        { error: 'Failed to get response from AI service', details: errorData },
        { status: response.status }
      );
    }

    // Forward the SSE stream from backend to frontend
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const reader = response.body.getReader();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const text = decoder.decode(value, { stream: true });
            const lines = text.split('\n');

            for (const line of lines) {
              if (!line.startsWith('data: ')) continue;
              const dataStr = line.slice(6).trim();

              if (dataStr === '[DONE]') {
                controller.enqueue(encoder.encode('data: [DONE]\n\n'));
                continue;
              }

              try {
                const event = JSON.parse(dataStr);

                if (event.type === 'tool_call') {
                  // Forward tool call notification
                  controller.enqueue(encoder.encode(
                    `data: ${JSON.stringify({
                      type: 'tool_call',
                      tool: event.tool,
                      content: `🔧 Querying: ${event.tool.replace(/_/g, ' ')}...\n`
                    })}\n\n`
                  ));
                } else if (event.type === 'tools_done') {
                  // Tools finished, response coming
                  const toolNames = (event.tools_used || []).map(t => t.replace(/_/g, ' '));
                  if (toolNames.length > 0) {
                    controller.enqueue(encoder.encode(
                      `data: ${JSON.stringify({
                        type: 'tool_call',
                        content: `✅ Data retrieved via MCP (${toolNames.join(', ')})\n\n`
                      })}\n\n`
                    ));
                  }
                } else if (event.type === 'content') {
                  controller.enqueue(encoder.encode(
                    `data: ${JSON.stringify({ content: event.content })}\n\n`
                  ));
                } else if (event.type === 'error') {
                  controller.enqueue(encoder.encode(
                    `data: ${JSON.stringify({ content: `\n\n⚠️ Error: ${event.content}` })}\n\n`
                  ));
                } else if (event.type === 'done') {
                  // Final event with metadata
                  if (event.tools_used && event.tools_used.length > 0) {
                    controller.enqueue(encoder.encode(
                      `data: ${JSON.stringify({
                        metadata: {
                          tools_used: event.tools_used.map(t => t.tool),
                          source: 'MCP Agent'
                        }
                      })}\n\n`
                    ));
                  }
                }
              } catch (parseErr) {
                // Not JSON, skip
              }
            }
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        } catch (error) {
          console.error('Stream relay error:', error);
          controller.error(error);
        } finally {
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error) {
    console.error('AI Chat API Error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error.message,
        message: 'An unexpected error occurred. Please try again.'
      },
      { status: 500 }
    );
  }
}
