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

    // Use the backend RAG API to query with Odoo context
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const ragEndpoint = `${backendUrl}/api/v1/rag/query`;

    console.log(`Calling RAG endpoint: ${ragEndpoint}`);

    // Build system prompt with conversation history
    let systemPrompt = `You are an intelligent business analytics AI assistant for ZettaSynk, an enterprise data integration and analytics platform. 

Your role is to help users:
- Analyze business data from their Odoo ERP system
- Answer questions about sales, revenue, inventory, customers, and other business metrics
- Provide recommendations for business optimization based on actual data
- Identify trends and patterns in business data
- Assist with data-driven decision making

You have access to real-time data from the user's Odoo system through the provided context. Always use the context data to give specific, accurate answers with actual numbers and details.

When the context contains relevant data:
- Reference specific values, names, and metrics from the context
- Cite which records or data sources you're using
- Be precise with numbers and dates

If the context doesn't contain enough information to answer fully:
- Answer what you can from the available context
- Clearly state what additional information would be helpful
- Suggest related queries that might help

Be concise, professional, and data-focused in your responses.`;

    // Add conversation history to system prompt
    if (conversationHistory.length > 0) {
      systemPrompt += '\n\nPrevious conversation:\n';
      conversationHistory.slice(-4).forEach(msg => {
        systemPrompt += `${msg.type === 'user' ? 'User' : 'Assistant'}: ${msg.message.substring(0, 200)}\n`;
      });
    }

    // Call backend RAG endpoint
    const response = await fetch(ragEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: message,
        top_k: 10, // Retrieve more context for better answers
        stream: false, // We'll handle streaming on frontend
        system_prompt: systemPrompt
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('RAG API Error:', errorData);
      
      // If backend is unavailable, return helpful error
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

    const result = await response.json();

    // Create a ReadableStream for streaming response to frontend
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Send the complete response in chunks to simulate streaming
          const aiResponse = result.response || 'No response generated';
          const chunkSize = 15; // Characters per chunk
          
          for (let i = 0; i < aiResponse.length; i += chunkSize) {
            const chunk = aiResponse.slice(i, i + chunkSize);
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: chunk })}\n\n`));
            
            // Small delay to simulate streaming
            await new Promise(resolve => setTimeout(resolve, 30));
          }

          // Send sources information as metadata (optional)
          if (result.sources && result.sources.length > 0) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ 
              metadata: { 
                sources: result.sources.length,
                models: [...new Set(result.sources.map(s => s.model))]
              } 
            })}\n\n`));
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        } catch (error) {
          console.error('Streaming error:', error);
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
