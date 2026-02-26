"""
Agentic AI with MCP Tool Calling
The AI assistant decides which MCP tools to call based on the user's question,
executes them, and generates a response using the tool results as context.
"""

import json
import logging
from typing import Dict, List, Any, Optional, AsyncIterator
import httpx

from app.config import settings
from app.core.mcp_server import MCPServer

logger = logging.getLogger(__name__)

# Define CRM/Odoo tools in OpenAI function-calling format
CRM_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "crm_get_leads",
            "description": "Search and retrieve CRM leads/opportunities from Odoo. Use this when the user asks about leads, pipeline, deals, opportunities, or sales prospects.",
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Optional search term to filter leads by name, contact, or company"
                    },
                    "stage": {
                        "type": "string",
                        "description": "Filter by pipeline stage: 'New', 'Qualified', 'Proposition', 'Won'"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max number of leads to return (default 10, max 50)",
                        "default": 10
                    }
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "crm_get_contacts",
            "description": "Search and retrieve contacts/partners from Odoo. Use this when the user asks about customers, contacts, companies, or partners.",
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Search term to filter contacts by name or email"
                    },
                    "is_company": {
                        "type": "boolean",
                        "description": "Filter by company (true) or individual (false)"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max number of contacts to return (default 10)",
                        "default": 10
                    }
                },
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "crm_get_pipeline_stats",
            "description": "Get CRM pipeline statistics including total leads, contacts, revenue by stage, conversion rate. Use this when the user asks for a summary, overview, KPIs, or statistics of the CRM.",
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "crm_get_stages",
            "description": "Get CRM pipeline stages with lead counts and revenue per stage. Use this when the user asks about pipeline stages, funnel breakdown, or stage distribution.",
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "odoo_search_records",
            "description": "Search any Odoo model directly. Use this for advanced queries or models not covered by other tools (e.g., products, invoices, sales orders). Common models: 'res.partner', 'crm.lead', 'product.product', 'sale.order', 'account.move'.",
            "parameters": {
                "type": "object",
                "properties": {
                    "model": {
                        "type": "string",
                        "description": "Odoo model name, e.g. 'crm.lead', 'res.partner', 'product.product'"
                    },
                    "domain": {
                        "type": "array",
                        "description": "Odoo domain filter as a list of tuples, e.g. [['stage_id.name', '=', 'Won']]",
                        "items": {}
                    },
                    "fields": {
                        "type": "array",
                        "description": "List of field names to return",
                        "items": {"type": "string"}
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max records to return",
                        "default": 10
                    }
                },
                "required": ["model"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "odoo_count_records",
            "description": "Count records in any Odoo model matching a filter. Use this when the user asks 'how many' or wants totals/counts.",
            "parameters": {
                "type": "object",
                "properties": {
                    "model": {
                        "type": "string",
                        "description": "Odoo model name, e.g. 'crm.lead', 'res.partner'"
                    },
                    "domain": {
                        "type": "array",
                        "description": "Odoo domain filter",
                        "items": {}
                    }
                },
                "required": ["model"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "rag_search",
            "description": "Search the indexed knowledge base using semantic search (RAG). Use this for general questions about historical data, documentation, or when other tools don't have enough information.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "The search query"
                    },
                    "top_k": {
                        "type": "integer",
                        "description": "Number of results to return",
                        "default": 5
                    }
                },
                "required": ["query"]
            }
        }
    }
]

SYSTEM_PROMPT = """You are ZettaSynk AI — an intelligent business analytics assistant connected to a live Odoo ERP system via MCP (Model Context Protocol).

You have access to real-time CRM data through tools. ALWAYS use the appropriate tool to fetch data before answering questions about:
- Leads, pipeline, deals, opportunities → use crm_get_leads or crm_get_pipeline_stats
- Contacts, customers, partners → use crm_get_contacts
- Pipeline stages, funnel → use crm_get_stages
- Record counts → use odoo_count_records
- Other Odoo data → use odoo_search_records
- General/historical questions → use rag_search

IMPORTANT RULES:
1. ALWAYS call a tool first when the user asks about data. Never guess or make up numbers.
2. You can call multiple tools in one turn if needed.
3. After receiving tool results, provide a clear, concise answer with specific numbers.
4. Format data in tables or lists when presenting multiple records.
5. If a tool returns an error, explain the issue and suggest alternatives.
6. Be professional, data-driven, and concise.

You are connected to Odoo instance: webrange-solutions.odoo.com (Odoo v19)
Available CRM stages: New, Qualified, Proposition, Won
"""


class AgenticAI:
    """Agentic AI that uses MCP tools to answer user questions"""

    def __init__(self, mcp_server: MCPServer):
        self.mcp_server = mcp_server
        self.api_key = settings.OPENROUTER_API_KEY
        self.api_url = settings.OPENROUTER_API_URL
        self.model = settings.LLM_MODEL
        self.max_tokens = settings.LLM_MAX_TOKENS
        self.temperature = settings.LLM_TEMPERATURE

    async def _execute_tool(self, tool_name: str, arguments: dict) -> dict:
        """Execute an MCP tool and return the result"""
        logger.info(f"🔧 Executing tool: {tool_name} with args: {json.dumps(arguments, default=str)[:200]}")

        try:
            from app.services.odoo_service import get_odoo_service
            odoo = get_odoo_service()
            client = odoo.client if odoo else None

            if tool_name == "crm_get_leads":
                if not client:
                    return {"error": "Odoo not connected"}
                domain = []
                if arguments.get("search"):
                    domain = ['|', '|',
                              ('name', 'ilike', arguments['search']),
                              ('contact_name', 'ilike', arguments['search']),
                              ('partner_name', 'ilike', arguments['search'])]
                if arguments.get("stage"):
                    domain.append(('stage_id.name', '=', arguments['stage']))
                limit = min(arguments.get("limit", 10), 50)
                leads = client.search_read(
                    'crm.lead', domain,
                    fields=['name', 'contact_name', 'partner_name', 'email_from',
                            'phone', 'stage_id', 'expected_revenue', 'probability',
                            'create_date', 'user_id'],
                    limit=limit, order='create_date DESC'
                )
                total = client.search_count('crm.lead', domain)
                return {"leads": leads, "total": total, "returned": len(leads)}

            elif tool_name == "crm_get_contacts":
                if not client:
                    return {"error": "Odoo not connected"}
                domain = []
                if arguments.get("search"):
                    domain = ['|',
                              ('name', 'ilike', arguments['search']),
                              ('email', 'ilike', arguments['search'])]
                if arguments.get("is_company") is not None:
                    domain.append(('is_company', '=', arguments['is_company']))
                limit = min(arguments.get("limit", 10), 50)
                contacts = client.search_read(
                    'res.partner', domain,
                    fields=['name', 'email', 'phone', 'function', 'is_company',
                            'city', 'country_id', 'website'],
                    limit=limit, order='name ASC'
                )
                total = client.search_count('res.partner', domain)
                return {"contacts": contacts, "total": total, "returned": len(contacts)}

            elif tool_name == "crm_get_pipeline_stats":
                if not client:
                    return {"error": "Odoo not connected"}
                total_contacts = client.search_count('res.partner', [])
                total_leads = client.search_count('crm.lead', [])
                stages = client.search_read('crm.stage', [], fields=['name', 'sequence'], order='sequence ASC')
                pipeline = []
                for stage in stages:
                    count = client.search_count('crm.lead', [('stage_id', '=', stage['id'])])
                    # Sample revenue
                    sample = client.search_read(
                        'crm.lead', [('stage_id', '=', stage['id'])],
                        fields=['expected_revenue'], limit=100
                    )
                    revenue = sum(l.get('expected_revenue', 0) or 0 for l in sample)
                    pipeline.append({"stage": stage['name'], "leads": count, "revenue": revenue})
                won = next((p for p in pipeline if p['stage'].lower() == 'won'), {})
                return {
                    "total_contacts": total_contacts,
                    "total_leads": total_leads,
                    "pipeline": pipeline,
                    "won_count": won.get('leads', 0),
                    "won_revenue": won.get('revenue', 0),
                    "conversion_rate": round((won.get('leads', 0) / total_leads * 100), 1) if total_leads > 0 else 0
                }

            elif tool_name == "crm_get_stages":
                if not client:
                    return {"error": "Odoo not connected"}
                stages = client.search_read('crm.stage', [], fields=['name', 'sequence'], order='sequence ASC')
                for stage in stages:
                    stage['lead_count'] = client.search_count('crm.lead', [('stage_id', '=', stage['id'])])
                    sample = client.search_read(
                        'crm.lead', [('stage_id', '=', stage['id'])],
                        fields=['expected_revenue'], limit=100
                    )
                    stage['total_revenue'] = sum(l.get('expected_revenue', 0) or 0 for l in sample)
                return {"stages": stages}

            elif tool_name == "odoo_search_records":
                if not client:
                    return {"error": "Odoo not connected"}
                model = arguments.get("model", "res.partner")
                domain = arguments.get("domain", [])
                fields = arguments.get("fields")
                limit = min(arguments.get("limit", 10), 50)
                records = client.search_read(model, domain, fields=fields, limit=limit)
                total = client.search_count(model, domain)
                return {"model": model, "records": records, "total": total, "returned": len(records)}

            elif tool_name == "odoo_count_records":
                if not client:
                    return {"error": "Odoo not connected"}
                model = arguments.get("model", "res.partner")
                domain = arguments.get("domain", [])
                count = client.search_count(model, domain)
                return {"model": model, "count": count, "domain": domain}

            elif tool_name == "rag_search":
                if self.mcp_server:
                    return await self.mcp_server.call_tool("odoo_retriever", {
                        "query": arguments.get("query", ""),
                        "top_k": arguments.get("top_k", 5)
                    })
                return {"error": "RAG pipeline not available"}

            else:
                return {"error": f"Unknown tool: {tool_name}"}

        except Exception as e:
            logger.error(f"Tool execution error ({tool_name}): {str(e)}")
            return {"error": str(e)}

    async def chat(
        self,
        message: str,
        conversation_history: List[Dict[str, str]] = None,
        system_prompt: str = None
    ) -> Dict[str, Any]:
        """
        Process a user message through the agentic AI pipeline:
        1. Send user message + tools to LLM
        2. If LLM calls tools → execute them via MCP
        3. Send tool results back to LLM
        4. Return final response
        """
        if not self.api_key:
            return {"response": "AI service not configured. Please set OPENROUTER_API_KEY.", "tools_used": []}

        messages = [{"role": "system", "content": system_prompt or SYSTEM_PROMPT}]

        # Add conversation history
        if conversation_history:
            for msg in conversation_history[-6:]:  # Last 6 messages for context
                role = "user" if msg.get("type") == "user" else "assistant"
                messages.append({"role": role, "content": msg.get("message", "")[:500]})

        messages.append({"role": "user", "content": message})

        tools_used = []
        max_iterations = 3  # Prevent infinite tool-calling loops

        async with httpx.AsyncClient(timeout=120.0) as http_client:
            for iteration in range(max_iterations):
                logger.info(f"🤖 Agent iteration {iteration + 1}, messages: {len(messages)}")

                # Call LLM with tools
                payload = {
                    "model": self.model,
                    "messages": messages,
                    "tools": CRM_TOOLS,
                    "tool_choice": "auto",
                    "max_tokens": self.max_tokens,
                    "temperature": self.temperature,
                }

                response = await http_client.post(
                    self.api_url,
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": "http://localhost:8000",
                        "X-Title": "ZettaSynk MCP Agent"
                    },
                    json=payload
                )
                response.raise_for_status()
                data = response.json()

                choice = data["choices"][0]
                assistant_msg = choice["message"]
                finish_reason = choice.get("finish_reason", "stop")

                logger.info(f"LLM finish_reason: {finish_reason}")

                # If LLM wants to call tools
                if finish_reason == "tool_calls" or assistant_msg.get("tool_calls"):
                    # Add assistant message (with tool_calls) to conversation
                    messages.append(assistant_msg)

                    tool_calls = assistant_msg.get("tool_calls", [])
                    for tool_call in tool_calls:
                        fn = tool_call["function"]
                        tool_name = fn["name"]
                        try:
                            tool_args = json.loads(fn["arguments"]) if isinstance(fn["arguments"], str) else fn["arguments"]
                        except json.JSONDecodeError:
                            tool_args = {}

                        logger.info(f"🔧 Tool call: {tool_name}({json.dumps(tool_args, default=str)[:100]})")

                        # Execute the tool
                        result = await self._execute_tool(tool_name, tool_args)
                        tools_used.append({
                            "tool": tool_name,
                            "args": tool_args,
                            "result_preview": json.dumps(result, default=str)[:200]
                        })

                        # Add tool result to messages
                        messages.append({
                            "role": "tool",
                            "tool_call_id": tool_call["id"],
                            "content": json.dumps(result, default=str)
                        })

                    # Continue loop — LLM will see tool results and either call more tools or respond
                    continue

                else:
                    # LLM gave a final text response
                    final_response = assistant_msg.get("content", "I couldn't generate a response.")
                    return {
                        "response": final_response,
                        "tools_used": tools_used,
                        "model": data.get("model", self.model),
                        "usage": data.get("usage", {})
                    }

        # Fallback if max iterations reached
        return {
            "response": "I processed your request but reached the maximum number of tool calls. Here's what I found so far based on the data retrieved.",
            "tools_used": tools_used,
            "model": self.model,
            "usage": {}
        }

    async def stream_chat(
        self,
        message: str,
        conversation_history: List[Dict[str, str]] = None,
        system_prompt: str = None
    ) -> AsyncIterator[Dict[str, Any]]:
        """
        Stream version of chat - first does tool calls, then streams the final response.
        Yields events: {type: 'tool_call'}, {type: 'content'}, {type: 'done'}
        """
        if not self.api_key:
            yield {"type": "error", "content": "AI service not configured"}
            return

        messages = [{"role": "system", "content": system_prompt or SYSTEM_PROMPT}]

        if conversation_history:
            for msg in conversation_history[-6:]:
                role = "user" if msg.get("type") == "user" else "assistant"
                messages.append({"role": role, "content": msg.get("message", "")[:500]})

        messages.append({"role": "user", "content": message})

        tools_used = []

        async with httpx.AsyncClient(timeout=120.0) as http_client:
            # Phase 1: Non-streaming tool-calling loop
            for iteration in range(3):
                payload = {
                    "model": self.model,
                    "messages": messages,
                    "tools": CRM_TOOLS,
                    "tool_choice": "auto",
                    "max_tokens": self.max_tokens,
                    "temperature": self.temperature,
                    "stream": False  # Don't stream during tool-calling phase
                }

                response = await http_client.post(
                    self.api_url,
                    headers={
                        "Authorization": f"Bearer {self.api_key}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": "http://localhost:8000",
                        "X-Title": "ZettaSynk MCP Agent"
                    },
                    json=payload
                )
                response.raise_for_status()
                data = response.json()

                choice = data["choices"][0]
                assistant_msg = choice["message"]
                finish_reason = choice.get("finish_reason", "stop")

                if finish_reason == "tool_calls" or assistant_msg.get("tool_calls"):
                    messages.append(assistant_msg)

                    for tool_call in assistant_msg.get("tool_calls", []):
                        fn = tool_call["function"]
                        tool_name = fn["name"]
                        try:
                            tool_args = json.loads(fn["arguments"]) if isinstance(fn["arguments"], str) else fn["arguments"]
                        except json.JSONDecodeError:
                            tool_args = {}

                        # Notify frontend about tool call
                        yield {"type": "tool_call", "tool": tool_name, "args": tool_args}

                        result = await self._execute_tool(tool_name, tool_args)
                        tools_used.append({"tool": tool_name, "args": tool_args})

                        messages.append({
                            "role": "tool",
                            "tool_call_id": tool_call["id"],
                            "content": json.dumps(result, default=str)
                        })

                    continue
                else:
                    # LLM gave final response without needing to stream
                    # But we want to stream it to the user
                    break

            # Phase 2: Stream the final response
            # Remove tools to get a clean streaming response
            yield {"type": "tools_done", "tools_used": [t["tool"] for t in tools_used]}

            payload = {
                "model": self.model,
                "messages": messages,
                "max_tokens": self.max_tokens,
                "temperature": self.temperature,
                "stream": True
            }

            async with http_client.stream(
                "POST",
                self.api_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                    "HTTP-Referer": "http://localhost:8000",
                    "X-Title": "ZettaSynk MCP Agent"
                },
                json=payload
            ) as response:
                response.raise_for_status()

                async for line in response.aiter_lines():
                    if line.startswith("data: "):
                        data_str = line[6:]
                        if data_str == "[DONE]":
                            break
                        try:
                            data = json.loads(data_str)
                            if "choices" in data and len(data["choices"]) > 0:
                                delta = data["choices"][0].get("delta", {})
                                content = delta.get("content", "")
                                if content:
                                    yield {"type": "content", "content": content}
                        except json.JSONDecodeError:
                            continue

        yield {"type": "done", "tools_used": tools_used}


# Singleton
_agent: Optional[AgenticAI] = None


def get_agent(mcp_server: MCPServer = None) -> Optional[AgenticAI]:
    """Get or create the agentic AI singleton"""
    global _agent
    if _agent is None and mcp_server:
        _agent = AgenticAI(mcp_server)
    return _agent
