"""
LLM Service for AI capabilities with RAG support
"""

from typing import Dict, List, Any, Optional, AsyncIterator
import logging
import os
import httpx
import json

logger = logging.getLogger(__name__)


class LLMService:
    """Service for LLM operations with RAG support"""
    
    def __init__(self):
        """Initialize LLM service"""
        from app.config import settings
        
        self.api_key = settings.OPENROUTER_API_KEY
        self.api_url = settings.OPENROUTER_API_URL
        self.model = settings.LLM_MODEL
        self.max_tokens = settings.LLM_MAX_TOKENS
        self.temperature = settings.LLM_TEMPERATURE
        
        if not self.api_key:
            logger.warning("OpenRouter API key not configured. LLM service will operate in mock mode.")
        else:
            logger.info(f"LLM service initialized with model: {self.model}")
    
    def format_prompt_with_context(
        self, 
        query: str, 
        context: str,
        system_prompt: Optional[str] = None
    ) -> List[Dict[str, str]]:
        """
        Format user query with retrieved context for RAG
        
        Args:
            query: User's question
            context: Retrieved context from RAG
            system_prompt: Optional system prompt
            
        Returns:
            Formatted messages array
        """
        default_system = """You are a helpful AI assistant with access to data from an Odoo ERP system. 
Use the provided context to answer questions accurately. If the context doesn't contain enough information, 
say so clearly. Always cite the source documents when providing information."""
        
        system = system_prompt or default_system
        
        messages = [
            {"role": "system", "content": system}
        ]
        
        if context:
            user_content = f"""CONTEXT FROM ODOO DATABASE:
{context}

USER QUESTION:
{query}

Please provide a clear, accurate answer based on the context above. If you reference specific information, 
mention which document it came from."""
        else:
            user_content = f"""USER QUESTION:
{query}

Note: No relevant context was found in the database. Please provide a general response or indicate that 
you need more specific information from the Odoo system."""
        
        messages.append({"role": "user", "content": user_content})
        return messages
    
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
    
    async def generate_with_context(
        self,
        query: str,
        context: str,
        sources: list = None,
        stream: bool = False,
        system_prompt: Optional[str] = None,
        max_tokens: Optional[int] = None,
        temperature: Optional[float] = None
    ) -> Dict[str, Any]:
        """
        Generate response with RAG context
        
        Args:
            query: User question
            context: Retrieved context from vector store
            sources: Source documents metadata
            stream: Whether to stream the response
            system_prompt: Optional custom system prompt
            max_tokens: Override max tokens
            temperature: Override temperature
            
        Returns:
            Response dict with content and sources
        """
        if not self.api_key:
            return {
                "status": "error",
                "message": "LLM service not configured",
                "sources": sources or []
            }
        
        try:
            # Format messages with context
            messages = self.format_prompt_with_context(query, context, system_prompt)
            
            # Make API request
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    self.api_url,
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": "http://localhost:8000",
                        "X-Title": "ZettaSynk RAG"
                    },
                    json={
                        "model": self.model,
                        "messages": messages,
                        "max_tokens": max_tokens or self.max_tokens,
                        "temperature": temperature or self.temperature,
                        "stream": stream
                    },
                    timeout=120.0
                )
                
                response.raise_for_status()
                data = response.json()
                
                return {
                    "status": "success",
                    "response": data["choices"][0]["message"]["content"],
                    "model": data.get("model", self.model),
                    "usage": data.get("usage", {}),
                    "sources": sources or []
                }
                
        except Exception as e:
            logger.error(f"Error generating with context: {str(e)}")
            return {
                "status": "error",
                "message": str(e),
                "sources": sources or []
            }
    
    async def stream_with_context(
        self,
        query: str,
        context: str,
        sources: list = None,
        system_prompt: Optional[str] = None,
        max_tokens: Optional[int] = None,
        temperature: Optional[float] = None
    ) -> AsyncIterator[Dict[str, Any]]:
        """
        Stream LLM response with RAG context
        
        Args:
            query: User question
            context: Retrieved context
            sources: Source documents
            system_prompt: Optional system prompt
            max_tokens: Override max tokens
            temperature: Override temperature
            
        Yields:
            Response chunks with metadata
        """
        if not self.api_key:
            yield {"error": "LLM service not configured"}
            return
        
        try:
            # Format messages with context
            messages = self.format_prompt_with_context(query, context, system_prompt)
            
            # First yield sources
            yield {
                "type": "sources",
                "sources": sources or []
            }
            
            # Make streaming API request
            async with httpx.AsyncClient() as client:
                async with client.stream(
                    "POST",
                    self.api_url,
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": "http://localhost:8000",
                        "X-Title": "ZettaSynk RAG"
                    },
                    json={
                        "model": self.model,
                        "messages": messages,
                        "max_tokens": max_tokens or self.max_tokens,
                        "temperature": temperature or self.temperature,
                        "stream": True
                    },
                    timeout=120.0
                ) as response:
                    response.raise_for_status()
                    
                    async for line in response.aiter_lines():
                        if line.startswith("data: "):
                            data_str = line[6:]
                            
                            if data_str == "[DONE]":
                                yield {"type": "done"}
                                break
                            
                            try:
                                data = json.loads(data_str)
                                
                                if "choices" in data and len(data["choices"]) > 0:
                                    delta = data["choices"][0].get("delta", {})
                                    content = delta.get("content", "")
                                    
                                    if content:
                                        yield {
                                            "type": "content",
                                            "content": content
                                        }
                            except json.JSONDecodeError:
                                continue
                                
        except Exception as e:
            logger.error(f"Error streaming with context: {str(e)}")
            yield {"error": str(e)}


# Singleton instance
_llm_service: Optional[LLMService] = None


def get_llm_service() -> LLMService:
    """Get or create LLM service singleton"""
    global _llm_service
    if _llm_service is None:
        _llm_service = LLMService()
    return _llm_service
