"""
Agentic AI Chat API Route
Uses MCP tool-calling for real-time Odoo data access
"""

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional, List, Dict
import json
import logging
import sys

# Force logger to print to stderr
logger = logging.getLogger("agent.api")
logger.setLevel(logging.DEBUG)
if not logger.handlers:
    _handler = logging.StreamHandler(sys.stderr)
    _handler.setLevel(logging.DEBUG)
    _handler.setFormatter(logging.Formatter(
        "[%(asctime)s] [AGENT-API] %(levelname)s  %(message)s",
        datefmt="%H:%M:%S"
    ))
    logger.addHandler(_handler)
    logger.propagate = False

router = APIRouter(tags=["Agent"])


class AgentChatRequest(BaseModel):
    message: str
    conversation_history: Optional[List[Dict]] = []
    stream: Optional[bool] = True
    system_prompt: Optional[str] = None


class AgentChatResponse(BaseModel):
    response: str
    tools_used: List[Dict] = []
    model: str = ""
    usage: Dict = {}


@router.post("/chat")
async def agent_chat(request_body: AgentChatRequest, request: Request):
    """
    Agentic AI chat endpoint with MCP tool calling.
    
    The AI agent:
    1. Analyzes the user's question
    2. Decides which MCP tools to call (CRM data, Odoo search, RAG, etc.)
    3. Executes the tools to get real-time data
    4. Generates a natural language response using the data
    
    Supports streaming (SSE) and non-streaming modes.
    """
    try:
        from app.core.agent import get_agent
        
        mcp_server = getattr(request.app.state, 'mcp_server', None)
        agent = get_agent(mcp_server)
        
        logger.info(f"📨 Agent chat request: stream={request_body.stream}, message='{request_body.message[:100]}...'")
        logger.info(f"📨 History length: {len(request_body.conversation_history) if request_body.conversation_history else 0}")

        if not agent:
            logger.error("❌ Agent not initialized!")
            raise HTTPException(status_code=503, detail="Agent not initialized")

        if request_body.stream:
            # Streaming response
            async def event_stream():
                event_count = 0
                try:
                    async for event in agent.stream_chat(
                        message=request_body.message,
                        conversation_history=request_body.conversation_history,
                        system_prompt=request_body.system_prompt
                    ):
                        event_count += 1
                        event_type = event.get("type", "unknown")
                        logger.debug(f"📤 SSE Event #{event_count}: type={event_type}, size={len(json.dumps(event, default=str))}")
                        yield f"data: {json.dumps(event, default=str)}\n\n"
                    logger.info(f"📤 SSE stream complete — {event_count} events sent")
                    yield "data: [DONE]\n\n"
                except Exception as e:
                    logger.error(f"❌ Stream error: {e}")
                    import traceback
                    logger.error(f"❌ Stream traceback:\n{traceback.format_exc()}")
                    yield f"data: {json.dumps({'type': 'error', 'content': str(e)})}\n\n"
                    yield "data: [DONE]\n\n"

            return StreamingResponse(
                event_stream(),
                media_type="text/event-stream",
                headers={
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                    "X-Accel-Buffering": "no"
                }
            )
        else:
            # Non-streaming response
            result = await agent.chat(
                message=request_body.message,
                conversation_history=request_body.conversation_history,
                system_prompt=request_body.system_prompt
            )
            return AgentChatResponse(**result)

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Agent chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tools")
async def get_agent_tools(request: Request):
    """List all MCP tools available to the agent"""
    from app.core.agent import CRM_TOOLS
    
    tools_summary = []
    for tool in CRM_TOOLS:
        fn = tool["function"]
        tools_summary.append({
            "name": fn["name"],
            "description": fn["description"],
            "parameters": list(fn["parameters"].get("properties", {}).keys())
        })
    
    return {
        "success": True,
        "tools": tools_summary,
        "count": len(tools_summary)
    }
