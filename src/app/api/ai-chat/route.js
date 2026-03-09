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
        let buffer = ''; // Buffer for incomplete SSE lines across TCP chunks

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            // Append decoded chunk to buffer
            buffer += decoder.decode(value, { stream: true });

            // Split on double newline (SSE event separator)
            const parts = buffer.split('\n\n');
            // Keep the last part as it may be incomplete
            buffer = parts.pop() || '';

            for (const part of parts) {
              const lines = part.split('\n');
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
                    // Forward tool call notification — show which tool is being called
                    const toolLabel = event.tool.replace(/_/g, ' ').replace(/crm /i, 'CRM ');
                    controller.enqueue(encoder.encode(
                      `data: ${JSON.stringify({
                        content: `🔧 *Calling: ${toolLabel}...*\n`
                      })}\n\n`
                    ));
                  } else if (event.type === 'tools_done') {
                    // Tools finished, final response coming
                    const toolNames = (event.tools_used || []).map(t =>
                      t.replace(/_/g, ' ').replace(/crm /i, 'CRM ')
                    );
                    if (toolNames.length > 0) {
                      controller.enqueue(encoder.encode(
                        `data: ${JSON.stringify({
                          content: `✅ *Done — ${toolNames.join(', ')}*\n\n`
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
                            tools_used: event.tools_used.map(t => t.tool || t),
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
          }

          // Process any remaining buffer
          if (buffer.trim()) {
            const lines = buffer.split('\n');
            for (const line of lines) {
              if (!line.startsWith('data: ')) continue;
              const dataStr = line.slice(6).trim();
              if (dataStr === '[DONE]') continue;
              try {
                const event = JSON.parse(dataStr);
                if (event.type === 'content') {
                  controller.enqueue(encoder.encode(
                    `data: ${JSON.stringify({ content: event.content })}\n\n`
                  ));
                }
              } catch (e) { /* skip */ }
            }
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        } catch (error) {
          console.error('Stream relay error:', error);
          controller.enqueue(encoder.encode(
            `data: ${JSON.stringify({ content: '\n\n⚠️ Connection error. Please try again.' })}\n\n`
          ));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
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
