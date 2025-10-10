'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Send, MessageSquare, Brain, TrendingUp, BarChart3, Users } from 'lucide-react';

const quickQuestions = [
  "Show today's sales performance",
  "What's my inventory status?",
  "Revenue summary for this month", 
  "Customer churn analysis",
  "Show me top performing products",
  "Predict next quarter sales",
  "Identify cost reduction opportunities",
  "Show me anomaly detection results",
];

const aiInsights = [
  {
    title: "Revenue Trend",
    insight: "Revenue is up 12% compared to last month, driven primarily by enterprise software sales.",
    confidence: 94,
    category: "financial"
  },
  {
    title: "Customer Behavior", 
    insight: "Customer retention rate improved by 8% after implementing new onboarding process.",
    confidence: 87,
    category: "customer"
  },
  {
    title: "Inventory Optimization",
    insight: "Recommend increasing stock for ESL-001 by 40% based on demand patterns.",
    confidence: 91,
    category: "inventory"
  },
  {
    title: "Market Opportunity",
    insight: "Analytics services show 23% growth potential in Q4 based on market trends.",
    confidence: 78,
    category: "market"
  }
];

export function ChatInterface() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      message: "Hello! I'm your AI assistant. I can help you analyze your business data and provide insights. What would you like to know?",
      type: 'assistant',
      timestamp: new Date().toISOString(),
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const mockResponses = {
    "sales": "Today's sales are performing exceptionally well! We've generated $47,500 in revenue so far, which is 15% above our daily target. Top performing products include Enterprise Software Licenses and Professional Services.",
    "inventory": "Current inventory status shows 5 items requiring attention: ESL-001 (20 units, below reorder level), SAS-005 (5 units, critical), and 3 others. I recommend immediate restocking for ESL-001 as demand has increased 40% this quarter.",
    "revenue": "This month's revenue summary: $1,380,000 total (↑12% vs last month). Software category leads at $450,000, followed by Services at $320,000. We're on track to exceed Q4 targets by 8%.",
    "customer": "Customer analysis reveals positive trends: 87% retention rate (↑8% vs last quarter), average customer value increased to $5,640, and customer satisfaction scores improved to 4.3/5.",
    "default": "I've analyzed your request. Based on current data patterns, I recommend focusing on customer retention strategies and inventory optimization for maximum impact on revenue growth."
  };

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

    // Simulate AI processing delay
    setTimeout(() => {
      let response = mockResponses.default;
      const messageLower = message.toLowerCase();
      
      if (messageLower.includes('sales') || messageLower.includes('today')) {
        response = mockResponses.sales;
      } else if (messageLower.includes('inventory') || messageLower.includes('stock')) {
        response = mockResponses.inventory;
      } else if (messageLower.includes('revenue') || messageLower.includes('summary')) {
        response = mockResponses.revenue;
      } else if (messageLower.includes('customer') || messageLower.includes('churn')) {
        response = mockResponses.customer;
      }

      const aiResponse = {
        id: Date.now() + 1,
        message: response,
        type: 'assistant',
        timestamp: new Date().toISOString(),
      };
      
      setMessages(prev => [...prev, aiResponse]);
      setLoading(false);
    }, 1500);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputMessage);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">AI Assistant</h1>
        <p className="text-muted-foreground">
          Get intelligent insights and answers about your business data
        </p>
      </div>

      {/* AI Insights Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        {aiInsights.map((insight, index) => (
          <Card key={index}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Brain className="h-5 w-5 text-primary" />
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
          <Card className="h-[600px] flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                AI Chat Assistant
              </CardTitle>
              <CardDescription>
                Ask questions about your business data and get intelligent insights
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto space-y-4 mb-4">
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
                      <p className="text-sm">{message.message}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {new Date(message.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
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
        <div className="space-y-6">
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
                  className="w-full justify-start h-auto p-3 text-left text-xs"
                  onClick={() => sendMessage(question)}
                  disabled={loading}
                >
                  {question}
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card>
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
          </Card>
        </div>
      </div>
    </div>
  );
}
