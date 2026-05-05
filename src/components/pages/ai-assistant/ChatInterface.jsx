'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Send, MessageSquare, Brain, TrendingUp, BarChart3, Users } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const quickQuestions = [
  // CRM
  "Show me CRM pipeline overview",
  "How many leads do I have?",
  // Sales
  "Show me all sales orders",
  "What are my top selling products?",
  // Inventory
  "Show current stock levels",
  "List all warehouse transfers",
  // HR
  "How many employees do we have?",
  "Show departments and headcount",
];

const aiInsights = [
  {
    title: "MCP Connected",
    insight: "Live connection to Odoo v19 via Model Context Protocol. Real-time ERP data access enabled.",
    confidence: 100,
    category: "system"
  },
  {
    title: "Agentic AI",
    insight: "AI agent automatically selects and calls the right tools to answer your questions with real data.",
    confidence: 95,
    category: "ai"
  },
  {
    title: "8 Modules Live",
    insight: "CRM, Sales, Inventory, HR, Finance, Analytics, Workflows & Forecasting — full MCP tool coverage across your entire ERP.",
    confidence: 100,
    category: "tools"
  },
  {
    title: "Live Data",
    insight: "All responses use real-time Odoo data — no cached or stale information.",
    confidence: 98,
    category: "data"
  }
];

export function ChatInterface() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      message: "Hello! I'm your AI assistant powered by **MCP (Model Context Protocol)**. I can query your **Odoo ERP** in real-time across all business modules:\n\n- **CRM**: Leads, pipeline, contacts & stages\n- **Sales**: Orders, quotations, products & customers\n- **Inventory**: Stock levels, warehouses & transfers\n- **HR**: Employees, departments & job positions\n- **Finance / Accounting**: Invoices, payments, journal entries & P&L\n- **Analytics**: KPIs, trends & business intelligence\n- **Workflows**: Automation status, execution logs & follow-ups\n- **Forecasting**: Demand forecasting & predictive insights\n\nWhat would you like to know?",
      type: 'assistant',
      timestamp: new Date().toISOString(),
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (message) => {
    if (!message.trim()) return;

    const userMessage = {
      id: Date.now(),
      message: message.trim(),
      type: 'user',
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);

    // Create placeholder for streaming response
    const aiMessageId = Date.now() + 1;
    const aiResponse = {
      id: aiMessageId,
      message: '',
      type: 'assistant',
      timestamp: new Date().toISOString(),
    };
    
    setMessages(prev => [...prev, aiResponse]);

    try {
      // Call the API with streaming support
      const response = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: message.trim(),
          conversationHistory: messages.slice(-10),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get AI response');
      }

      // Handle streaming response
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedMessage = '';
      let sseBuffer = ''; // Buffer for partial SSE lines across TCP chunks

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });

        // Split on double newline (SSE event boundary)
        const parts = sseBuffer.split('\n\n');
        // Keep last part — may be incomplete
        sseBuffer = parts.pop() || '';

        for (const part of parts) {
          const lines = part.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const data = line.slice(6).trim();
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                accumulatedMessage += parsed.content;
                
                // Update the message in real-time
                setMessages(prev => 
                  prev.map(msg => 
                    msg.id === aiMessageId 
                      ? { ...msg, message: accumulatedMessage }
                      : msg
                  )
                );
              }
              if (parsed.metadata) {
                // Store metadata (tools used, source) on the message
                setMessages(prev =>
                  prev.map(msg =>
                    msg.id === aiMessageId
                      ? { ...msg, metadata: parsed.metadata }
                      : msg
                  )
                );
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }

      // Process any remaining buffer
      if (sseBuffer.trim()) {
        const lines = sseBuffer.split('\n');
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') continue;
          try {
            const parsed = JSON.parse(data);
            if (parsed.content) {
              accumulatedMessage += parsed.content;
              setMessages(prev =>
                prev.map(msg =>
                  msg.id === aiMessageId
                    ? { ...msg, message: accumulatedMessage }
                    : msg
                )
              );
            }
          } catch (e) { /* skip */ }
        }
      }

      setLoading(false);
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Show clear error message — no mock/fake responses
      const errorMsg = `❌ **Error:** Failed to get AI response.\n\n` +
        `This could be due to:\n` +
        `- Backend server not running (port 8000)\n` +
        `- LLM API credits exhausted (402)\n` +
        `- Network connectivity issue\n\n` +
        `**Technical detail:** ${error.message}\n\n` +
        `Please check the backend terminal logs for detailed diagnostics.`;

      // Update the AI message with error
      setMessages(prev => 
        prev.map(msg => 
          msg.id === aiMessageId 
            ? { ...msg, message: errorMsg }
            : msg
        )
      );
      
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputMessage);
  };

  return (
    <div className="space-y-2">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">AI Assistant</h1>
        <p className="text-muted-foreground">
          Get intelligent insights and answers about your business data
        </p>
      </div>

      {/* AI Insights Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-2">
        {aiInsights.map((insight, index) => (
          <Card key={index}>
            <CardHeader className="pb-1 ">
              <div className="flex items-center justify-between">
                <Brain className="h-4 w-4 text-primary" />
                <Badge variant="secondary">{insight.confidence}% confidence</Badge>
              </div>
              <CardTitle className="text-sm">{insight.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">{insight.insight}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Chat Interface */}
        <div className="lg:col-span-3">
          <Card className="h-[calc(100vh-260px)] min-h-[450px] flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                AI Chat Assistant
              </CardTitle>
              <CardDescription>
                Ask questions about your business data and get intelligent insights
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col overflow-hidden">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-4 mb-4 pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg p-3 ${
                        message.type === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      <div className="text-sm prose prose-sm max-w-none dark:prose-invert prose-headings:mt-2 prose-headings:mb-1 prose-p:my-1 prose-ul:my-1 prose-ol:my-1 prose-li:my-0">
                        {message.type === 'assistant' ? (
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {message.message}
                          </ReactMarkdown>
                        ) : (
                          <p>{message.message}</p>
                        )}
                      </div>
                      {message.metadata?.source && (
                        <div className="mt-1">
                          <Badge variant="outline" className="text-[10px] py-0 px-1.5 opacity-70">
                            {message.metadata.source}
                          </Badge>
                        </div>
                      )}
                      <p className="text-xs opacity-70 mt-2">
                        {new Date(message.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-muted rounded-lg p-3">
                      <div className="flex items-center space-x-2">
                        <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full"></div>
                        <span className="text-sm">AI is analyzing...</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Input */}
              <form onSubmit={handleSubmit} className="flex gap-2">
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Ask me anything about your business..."
                  disabled={loading}
                />
                <Button type="submit" disabled={loading || !inputMessage.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar with Quick Questions and Analytics */}
        <div className="space-y-2">
          <Card>
            <CardHeader>
              <CardTitle>Quick Questions</CardTitle>
              <CardDescription>
                Popular business queries
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {quickQuestions.map((question, index) => (
                <Button
                  key={index}
                  variant="outline"
                  className="w-full justify-start h-auto p-2.5 text-left text-xs"
                  onClick={() => sendMessage(question)}
                  disabled={loading}
                >
                  {question}
                </Button>
              ))}
            </CardContent>
          </Card>

          {/* <Card>
            <CardHeader>
              <CardTitle className="text-sm">AI Performance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-xs">
                <span>Response Accuracy</span>
                <span className="font-semibold">94.2%</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Queries Today</span>
                <span className="font-semibold">127</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Avg Response Time</span>
                <span className="font-semibold">1.2s</span>
              </div>
            </CardContent>
          </Card> */}
        </div>
      </div>
    </div>
  );
}
