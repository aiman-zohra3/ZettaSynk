"""
LLM Service for AI capabilities
"""

from typing import Dict, List, Any, Optional, AsyncIterator
import logging
import os
import httpx

logger = logging.getLogger(__name__)


class LLMService:
    """Service for LLM operations"""
    
    def __init__(self):
        """Initialize LLM service"""
        self.api_key = os.getenv("OPENROUTER_API_KEY")
        self.api_url = os.getenv("OPENROUTER_API_URL", "https://openrouter.ai/api/v1/chat/completions")
        self.model = os.getenv("LLM_MODEL", "deepseek/deepseek-chat")
        
        if not self.api_key:
            logger.warning("OpenRouter API key not configured. LLM service will operate in mock mode.")
    
    async def query(self, prompt: str, context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Query the LLM with a prompt
        
        Args:
            prompt: The query/prompt to send to LLM
            context: Optional context information
            
        Returns:
            LLM response
        """
        if not self.api_key:
            return {
                "status": "error",
                "message": "LLM service not configured"
            }
        
        try:
            messages = []
            
            # Add context if provided
            if context:
                context_str = "\n".join([f"{k}: {v}" for k, v in context.items()])
                messages.append({
                    "role": "system",
                    "content": f"Context:\n{context_str}"
                })
            
            # Add user prompt
            messages.append({
                "role": "user",
                "content": prompt
            })
            
            # Make API request
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    self.api_url,
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": self.model,
                        "messages": messages
                    },
                    timeout=60.0
                )
                
                response.raise_for_status()
                data = response.json()
                
                return {
                    "status": "success",
                    "response": data["choices"][0]["message"]["content"],
                    "model": self.model
                }
        except Exception as e:
            logger.error(f"Error querying LLM: {str(e)}")
            return {
                "status": "error",
                "message": str(e)
            }
    
    async def stream_query(
        self, 
        prompt: str, 
        context: Optional[Dict[str, Any]] = None
    ) -> AsyncIterator[str]:
        """
        Stream LLM response
        
        Args:
            prompt: The query/prompt to send to LLM
            context: Optional context information
            
        Yields:
            Streamed response chunks
        """
        if not self.api_key:
            yield "Error: LLM service not configured"
            return
        
        try:
            messages = []
            
            # Add context if provided
            if context:
                context_str = "\n".join([f"{k}: {v}" for k, v in context.items()])
                messages.append({
                    "role": "system",
                    "content": f"Context:\n{context_str}"
                })
            
            # Add user prompt
            messages.append({
                "role": "user",
                "content": prompt
            })
            
            # Make streaming API request
            async with httpx.AsyncClient() as client:
                async with client.stream(
                    "POST",
                    self.api_url,
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": self.model,
                        "messages": messages,
                        "stream": True
                    },
                    timeout=60.0
                ) as response:
                    response.raise_for_status()
                    
                    async for line in response.aiter_lines():
                        if line.startswith("data: "):
                            data_str = line[6:]  # Remove "data: " prefix
                            
                            if data_str == "[DONE]":
                                break
                            
                            try:
                                import json
                                data = json.loads(data_str)
                                
                                if "choices" in data and len(data["choices"]) > 0:
                                    delta = data["choices"][0].get("delta", {})
                                    content = delta.get("content", "")
                                    
                                    if content:
                                        yield content
                            except json.JSONDecodeError:
                                continue
        except Exception as e:
            logger.error(f"Error streaming LLM query: {str(e)}")
            yield f"Error: {str(e)}"
    
    async def generate_insights(
        self, 
        data: Dict[str, Any], 
        insight_type: str = "general"
    ) -> Dict[str, Any]:
        """
        Generate insights from data
        
        Args:
            data: Data to analyze
            insight_type: Type of insights to generate
            
        Returns:
            Generated insights
        """
        prompt = f"""
Analyze the following data and provide {insight_type} insights:

Data:
{data}

Please provide:
1. Key findings
2. Trends or patterns
3. Actionable recommendations
"""
        
        return await self.query(prompt)


# Singleton instance
_llm_service: Optional[LLMService] = None


def get_llm_service() -> LLMService:
    """Get or create LLM service singleton"""
    global _llm_service
    if _llm_service is None:
        _llm_service = LLMService()
    return _llm_service
