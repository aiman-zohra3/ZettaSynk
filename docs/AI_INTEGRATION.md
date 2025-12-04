# AI Assistant Integration with DeepSeek

This document describes the integration of DeepSeek AI into the ZettaSynk platform's AI Assistant module.

## Overview

The AI Assistant uses DeepSeek's language model to provide intelligent business insights, answer questions about data, and assist with decision-making.

## Setup

### 1. Environment Configuration

The DeepSeek API key is stored in `.env.local`:

```env
DEEPSEEK_API_KEY=[REDACTED_API_KEY]
DEEPSEEK_API_URL=https://api.deepseek.com/v1/chat/completions
```

**Important:** Never commit `.env.local` to version control. It's already included in `.gitignore`.

### 2. API Route

The integration uses a Next.js API route at `/api/ai-chat` to:
- Securely handle API key authentication
- Build conversation context
- Call DeepSeek API
- Handle errors and fallbacks

### 3. Frontend Integration

The `ChatInterface` component has been updated to:
- Send user messages to the API route
- Display AI responses in real-time
- Maintain conversation history
- Fallback to mock responses if API is unavailable

## Features

### Conversation Context
- Maintains last 10 messages for context
- System prompt optimized for business analytics
- Role-based message formatting

### Error Handling
- Graceful fallback to mock responses
- User-friendly error messages
- Console logging for debugging

### AI Capabilities
The AI assistant can:
- Analyze sales and revenue data
- Provide inventory insights
- Answer customer behavior questions
- Offer business recommendations
- Identify trends and patterns

## Usage

### Testing the Integration

1. Start the development server:
```bash
npm run dev
```

2. Navigate to `/ai-assistant`

3. Try asking questions like:
   - "What's my sales performance today?"
   - "Show me inventory status"
   - "Revenue summary for this month"
   - "Customer retention analysis"

### API Request Format

```json
{
  "message": "User's question",
  "conversationHistory": [
    {
      "type": "user|assistant",
      "message": "Previous message"
    }
  ]
}
```

### API Response Format

```json
{
  "message": "AI's response",
  "usage": {
    "prompt_tokens": 123,
    "completion_tokens": 456,
    "total_tokens": 579
  },
  "model": "deepseek-chat"
}
```

## Configuration

### Model Parameters

Current configuration in `/api/ai-chat/route.js`:
- **model**: `deepseek-chat`
- **temperature**: `0.7` (balanced creativity and consistency)
- **max_tokens**: `1000` (reasonable response length)
- **stream**: `false` (complete responses)

You can adjust these parameters based on your needs.

### System Prompt

The AI is configured with a specialized system prompt for business analytics. Update the prompt in `/api/ai-chat/route.js` to customize the AI's behavior and expertise.

## Security

- API key is stored server-side only
- Never exposed to client-side code
- API route acts as a secure proxy
- Rate limiting should be implemented in production

## Troubleshooting

### API Key Issues
- Verify the API key is correct in `.env.local`
- Restart the dev server after changing environment variables

### API Errors
- Check the browser console for error messages
- Verify DeepSeek API status
- Check API quota/credits

### Fallback Mode
If you see "⚠️ Using offline mode" prefix, the system is using mock responses because:
- API key is missing/invalid
- Network connectivity issues
- DeepSeek API is unavailable

## Future Enhancements

- [ ] Streaming responses for real-time output
- [ ] Token usage tracking and analytics
- [ ] Rate limiting implementation
- [ ] User-specific conversation history persistence
- [ ] Integration with actual business data sources
- [ ] Multi-language support
- [ ] Voice input/output capabilities

## Resources

- [DeepSeek API Documentation](https://platform.deepseek.com/docs)
- [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
- [Environment Variables in Next.js](https://nextjs.org/docs/app/building-your-application/configuring/environment-variables)
