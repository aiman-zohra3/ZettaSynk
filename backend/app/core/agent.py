"""
Agentic AI with MCP Tool Calling
The AI assistant decides which MCP tools to call based on the user's question,
executes them, and generates a response using the tool results as context.
"""

import json
import logging
import sys
from typing import Dict, List, Any, Optional, AsyncIterator
import httpx

from app.config import settings
from app.core.mcp_server import MCPServer
from app.core.tools import ALL_TOOL_DEFINITIONS, dispatch_tool

# ---- Force logger to print to stderr so logs always appear in terminal ----
logger = logging.getLogger("agent")
logger.setLevel(logging.DEBUG)
if not logger.handlers:
    _handler = logging.StreamHandler(sys.stderr)
    _handler.setLevel(logging.DEBUG)
    _handler.setFormatter(logging.Formatter(
        "[%(asctime)s] [AGENT] %(levelname)s  %(message)s",
        datefmt="%H:%M:%S"
    ))
    logger.addHandler(_handler)
    logger.propagate = False  # avoid duplicate logs

# Legacy inline list kept only so the file continues to parse — no longer used.
# All tool definitions now live in app/core/tools/ (per-platform files).
_LEGACY_CRM_TOOLS_STUB = [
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
    },
    {
        "type": "function",
        "function": {
            "name": "crm_update_lead",
            "description": "Update/edit an existing CRM lead in Odoo. Use this when the user wants to modify, edit, or update a lead's details like name, contact info, revenue, stage, etc. Changes sync to Odoo in real-time.",
            "parameters": {
                "type": "object",
                "properties": {
                    "lead_id": {
                        "type": "integer",
                        "description": "The ID of the lead to update"
                    },
                    "name": {
                        "type": "string",
                        "description": "New name/title for the lead"
                    },
                    "contact_name": {
                        "type": "string",
                        "description": "Contact person name"
                    },
                    "partner_name": {
                        "type": "string",
                        "description": "Company name"
                    },
                    "email_from": {
                        "type": "string",
                        "description": "Contact email address"
                    },
                    "phone": {
                        "type": "string",
                        "description": "Phone number"
                    },
                    "expected_revenue": {
                        "type": "number",
                        "description": "Expected revenue amount"
                    },
                    "probability": {
                        "type": "number",
                        "description": "Win probability percentage (0-100)"
                    },
                    "stage_id": {
                        "type": "integer",
                        "description": "Pipeline stage ID (1=New, 2=Qualified, 3=Proposition, 4=Won)"
                    },
                    "description": {
                        "type": "string",
                        "description": "Notes/description for the lead"
                    }
                },
                "required": ["lead_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "crm_delete_lead",
            "description": "Delete a CRM lead from Odoo permanently. Use this when the user wants to remove or delete a lead. This action cannot be undone. The lead will be removed from Odoo.",
            "parameters": {
                "type": "object",
                "properties": {
                    "lead_id": {
                        "type": "integer",
                        "description": "The ID of the lead to delete"
                    }
                },
                "required": ["lead_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "crm_create_lead",
            "description": "Create a new CRM lead in Odoo. Use this when the user wants to add a new lead or opportunity. The lead will be created in Odoo and synced in real-time.",
            "parameters": {
                "type": "object",
                "properties": {
                    "name": {
                        "type": "string",
                        "description": "Lead/opportunity title (required)"
                    },
                    "contact_name": {
                        "type": "string",
                        "description": "Contact person name"
                    },
                    "partner_name": {
                        "type": "string",
                        "description": "Company name"
                    },
                    "email_from": {
                        "type": "string",
                        "description": "Contact email"
                    },
                    "phone": {
                        "type": "string",
                        "description": "Phone number"
                    },
                    "expected_revenue": {
                        "type": "number",
                        "description": "Expected revenue"
                    },
                    "stage_id": {
                        "type": "integer",
                        "description": "Pipeline stage ID (1=New, 2=Qualified, 3=Proposition, 4=Won)"
                    },
                    "description": {
                        "type": "string",
                        "description": "Notes/description"
                    }
                },
                "required": ["name"]
            }
        }
    }
]

SYSTEM_PROMPT = """You are ZettaSynk AI — an intelligent business analytics assistant connected to a live Odoo ERP system via MCP (Model Context Protocol).

You have access to real-time data through tools across the following modules:
- **CRM**: Leads, pipeline, deals, contacts → crm_get_leads, crm_get_pipeline_stats, crm_get_contacts, crm_get_stages
- **Sales**: Orders, products, revenue → sales_get_orders, sales_get_products, sales_get_stats
- **Inventory**: Stock levels, transfers, warehouses → inventory_get_stock_levels, inventory_get_transfers, inventory_get_warehouses
- **HR**: Employees, departments, leave requests → hr_get_employees, hr_get_departments, hr_get_leave_requests, hr_get_stats
- **Finance**: Invoices, payments, journal entries → finance_get_invoices, finance_get_payments, finance_get_stats
- **Email Marketing**: Campaigns, mailing lists, stats → email_get_campaigns, email_get_mailing_lists, email_get_stats
- **General Odoo**: Any model → odoo_search_records, odoo_count_records
- **Knowledge Base**: Historical/doc questions → rag_search

You can also MODIFY CRM data in Odoo:
- Edit/update a lead → use crm_update_lead (changes sync to Odoo instantly)
- Delete a lead → use crm_delete_lead (permanent, cannot be undone)
- Create a new lead → use crm_create_lead (creates in Odoo instantly)
- Move lead to different stage → use crm_update_lead with stage_id

IMPORTANT RULES:
1. ALWAYS call a tool first when the user asks about data. Never guess or make up numbers.
2. You can call multiple tools in one turn if needed. For example, search for a lead AND update it in the same turn.
3. For CRUD operations: first call crm_get_leads to find the lead_id, then call crm_update_lead/crm_delete_lead with that lead_id. You MUST call both tools — do not skip the update tool.
4. After receiving tool results, provide a clear, concise answer with specific numbers.
5. Format data in tables or lists when presenting multiple records.
6. If a tool returns an error, explain the issue and suggest alternatives.
7. Before deleting, confirm what will be deleted. If the user already confirmed, proceed.
8. When updating, ALWAYS use the crm_update_lead tool. Confirm what was changed and show the updated values from the tool result. Show BEFORE → AFTER values from the "changes" field in the result.
9. Be professional, data-driven, and concise.
10. NEVER say you updated something unless you actually called crm_update_lead and received a success response.
11. After ANY successful update/create/delete, ALWAYS tell the user: "🔄 Please refresh your Odoo browser page to see the updated data." Changes made via API won't auto-refresh the Odoo web UI.
12. If a tool returns status "not_implemented", politely tell the user that module integration is coming soon.

You are connected to Odoo instance: webrange-solutions.odoo.com (Odoo v19)
Available CRM stages: New (ID:1), Qualified (ID:2), Proposition (ID:3), Won (ID:4)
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
        """Execute an MCP tool and return the result.
        Delegates to the per-platform tool executor via dispatch_tool().
        """
        logger.info(f"{'='*60}")
        logger.info(f"🔧 TOOL EXECUTION START: {tool_name}")
        logger.info(f"🔧 Arguments: {json.dumps(arguments, default=str)}")
        logger.info(f"{'='*60}")

        try:
            from app.services.odoo_service import get_odoo_service
            odoo = get_odoo_service()
            client = odoo.client if odoo else None
            logger.info(f"🔧 Odoo service available: {odoo is not None}, client available: {client is not None}")
            if client:
                logger.info(f"🔧 Odoo UID: {client.uid}, URL: {client.url}")

            result = await dispatch_tool(
                tool_name, arguments, client, mcp_server=self.mcp_server
            )
            logger.info(f"🔧 TOOL RESULT ({tool_name}): {json.dumps(result, default=str)[:500]}")
            return result

        except Exception as e:
            logger.error(f"❌ TOOL EXECUTION EXCEPTION ({tool_name}): {str(e)}")
            import traceback
            logger.error(f"❌ Traceback:\n{traceback.format_exc()}")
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
        logger.info(f"{'#'*60}")
        logger.info(f"## CHAT (non-streaming) START")
        logger.info(f"## User message: {message[:200]}")
        logger.info(f"{'#'*60}")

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
        max_iterations = 5  # Allow enough iterations for search + update + response

        async with httpx.AsyncClient(timeout=120.0) as http_client:
            for iteration in range(max_iterations):
                logger.info(f"🤖 Chat iteration {iteration + 1}/{max_iterations}, messages: {len(messages)}")

                # Call LLM with tools
                payload = {
                    "model": self.model,
                    "messages": messages,
                    "tools": ALL_TOOL_DEFINITIONS,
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
                
                if response.status_code != 200:
                    error_body = response.text[:500]
                    logger.error(f"❌ Chat LLM API error {response.status_code}: {error_body}")
                    if response.status_code == 402:
                        return {
                            "response": "❌ **LLM API credits exhausted** (402 Payment Required). Please top up your OpenRouter account at https://openrouter.ai/credits",
                            "tools_used": tools_used, "model": self.model, "usage": {}
                        }
                    response.raise_for_status()
                    
                data = response.json()

                choice = data["choices"][0]
                assistant_msg = choice["message"]
                finish_reason = choice.get("finish_reason", "stop")

                logger.info(f"🤖 Chat finish_reason: {finish_reason}, has_tool_calls: {bool(assistant_msg.get('tool_calls'))}")

                # If LLM wants to call tools
                if finish_reason == "tool_calls" or assistant_msg.get("tool_calls"):
                    # Add assistant message (with tool_calls) to conversation
                    messages.append(assistant_msg)

                    tool_calls = assistant_msg.get("tool_calls", [])
                    logger.info(f"🤖 Chat: LLM requested {len(tool_calls)} tool call(s)")

                    for tool_call in tool_calls:
                        fn = tool_call["function"]
                        tool_name = fn["name"]
                        try:
                            tool_args = json.loads(fn["arguments"]) if isinstance(fn["arguments"], str) else fn["arguments"]
                        except json.JSONDecodeError:
                            tool_args = {}

                        logger.info(f"🔧 Chat tool call: {tool_name}({json.dumps(tool_args, default=str)[:200]})")

                        # Execute the tool
                        result = await self._execute_tool(tool_name, tool_args)
                        result_str = json.dumps(result, default=str)
                        logger.info(f"🔧 Chat tool result ({len(result_str)} chars): {result_str[:300]}")

                        tools_used.append({
                            "tool": tool_name,
                            "args": tool_args,
                            "result_preview": result_str[:200]
                        })

                        # Add tool result to messages
                        messages.append({
                            "role": "tool",
                            "tool_call_id": tool_call["id"],
                            "content": result_str
                        })

                    # Continue loop — LLM will see tool results and either call more tools or respond
                    continue

                else:
                    # LLM gave a final text response
                    final_response = assistant_msg.get("content", "I couldn't generate a response.")
                    logger.info(f"📝 Chat final response ({len(final_response)} chars): {final_response[:300]}")
                    return {
                        "response": final_response,
                        "tools_used": tools_used,
                        "model": data.get("model", self.model),
                        "usage": data.get("usage", {})
                    }

        # Fallback if max iterations reached
        logger.warning(f"⚠️ Chat: Max iterations ({max_iterations}) reached! tools_used: {[t['tool'] for t in tools_used]}")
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
        logger.info(f"{'#'*60}")
        logger.info(f"## STREAM_CHAT START")
        logger.info(f"## User message: {message[:200]}")
        logger.info(f"## History length: {len(conversation_history) if conversation_history else 0}")
        logger.info(f"{'#'*60}")

        if not self.api_key:
            logger.error("❌ No API key configured!")
            yield {"type": "error", "content": "AI service not configured"}
            return

        messages = [{"role": "system", "content": system_prompt or SYSTEM_PROMPT}]

        if conversation_history:
            for msg in conversation_history[-6:]:
                role = "user" if msg.get("type") == "user" else "assistant"
                messages.append({"role": role, "content": msg.get("message", "")[:500]})

        messages.append({"role": "user", "content": message})
        logger.info(f"## Total messages in context: {len(messages)}")

        tools_used = []
        final_text = ""

        async with httpx.AsyncClient(timeout=120.0) as http_client:
            # Phase 1: Non-streaming tool-calling loop (up to 5 iterations for search + CRUD + response)
            for iteration in range(5):
                logger.info(f"")
                logger.info(f"{'─'*50}")
                logger.info(f"🔄 PHASE 1 — ITERATION {iteration + 1}/5")
                logger.info(f"🔄 Messages count: {len(messages)}")
                logger.info(f"🔄 Tools used so far: {[t['tool'] for t in tools_used]}")
                logger.info(f"{'─'*50}")

                payload = {
                    "model": self.model,
                    "messages": messages,
                    "tools": ALL_TOOL_DEFINITIONS,
                    "tool_choice": "auto",
                    "max_tokens": self.max_tokens,
                    "temperature": self.temperature,
                    "stream": False  # Don't stream during tool-calling phase
                }

                logger.info(f"🔄 Sending LLM request (model={self.model})...")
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
                logger.info(f"🔄 LLM response status: {response.status_code}")
                
                if response.status_code != 200:
                    error_body = response.text[:500]
                    logger.error(f"❌ LLM API error {response.status_code}: {error_body}")
                    if response.status_code == 402:
                        yield {"type": "error", "content": "LLM API credits exhausted (402 Payment Required). Please top up your OpenRouter account."}
                        return
                    else:
                        yield {"type": "error", "content": f"LLM API error ({response.status_code}): {error_body[:200]}"}
                        return
                
                data = response.json()

                choice = data["choices"][0]
                assistant_msg = choice["message"]
                finish_reason = choice.get("finish_reason", "stop")

                logger.info(f"🔄 finish_reason: {finish_reason}")
                logger.info(f"🔄 Has tool_calls: {bool(assistant_msg.get('tool_calls'))}")
                logger.info(f"🔄 Has content: {bool(assistant_msg.get('content'))}")
                if assistant_msg.get("content"):
                    logger.info(f"🔄 Content preview: {assistant_msg['content'][:200]}")

                if finish_reason == "tool_calls" or assistant_msg.get("tool_calls"):
                    messages.append(assistant_msg)
                    tool_calls = assistant_msg.get("tool_calls", [])
                    logger.info(f"🔄 LLM requested {len(tool_calls)} tool call(s)")

                    for tc_idx, tool_call in enumerate(tool_calls):
                        fn = tool_call["function"]
                        tool_name = fn["name"]
                        try:
                            tool_args = json.loads(fn["arguments"]) if isinstance(fn["arguments"], str) else fn["arguments"]
                        except json.JSONDecodeError:
                            tool_args = {}

                        logger.info(f"🔧 Tool call [{tc_idx+1}/{len(tool_calls)}]: {tool_name}")
                        logger.info(f"🔧 Tool args: {json.dumps(tool_args, default=str)}")

                        # Notify frontend about tool call
                        yield {"type": "tool_call", "tool": tool_name, "args": tool_args}

                        result = await self._execute_tool(tool_name, tool_args)
                        result_str = json.dumps(result, default=str)
                        logger.info(f"🔧 Tool result ({len(result_str)} chars): {result_str[:500]}")

                        # Check if the tool result indicates success or error
                        if isinstance(result, dict):
                            if result.get("success"):
                                logger.info(f"✅ Tool {tool_name} succeeded: {result.get('message', 'OK')}")
                            elif result.get("error"):
                                logger.error(f"❌ Tool {tool_name} returned error: {result['error']}")

                        tools_used.append({"tool": tool_name, "args": tool_args})

                        messages.append({
                            "role": "tool",
                            "tool_call_id": tool_call["id"],
                            "content": result_str
                        })
                        logger.info(f"🔧 Tool result added to messages (tool_call_id: {tool_call['id']})")

                    logger.info(f"🔄 Continuing to next iteration...")
                    continue
                else:
                    # LLM already has the final text response from Phase 1
                    final_text = (assistant_msg.get("content") or "").strip()
                    logger.info(f"📝 PHASE 1 COMPLETE — Got final text ({len(final_text)} chars)")
                    logger.info(f"📝 Final text preview: {final_text[:300]}")
                    break

            logger.info(f"")
            logger.info(f"{'─'*50}")
            logger.info(f"📤 PHASE 2 — EMITTING RESPONSE")
            logger.info(f"📤 Tools used: {[t['tool'] for t in tools_used]}")
            logger.info(f"📤 Final text length: {len(final_text)}")
            logger.info(f"📤 Has final_text: {bool(final_text)}")
            logger.info(f"{'─'*50}")

            # Phase 2: Emit the final response
            yield {"type": "tools_done", "tools_used": [t["tool"] for t in tools_used]}

            if final_text:
                # We already have the final text from Phase 1 — stream it in chunks
                # to simulate streaming UX (no extra LLM call needed)
                logger.info(f"📤 Streaming existing final_text in chunks...")
                chunk_size = 12  # ~12 chars per chunk for smooth typing effect
                for i in range(0, len(final_text), chunk_size):
                    yield {"type": "content", "content": final_text[i:i + chunk_size]}
                logger.info(f"📤 Done streaming final_text")
            else:
                # All iterations were tool calls — make one final LLM call WITH
                # the full message history (including tool results) so the LLM
                # can generate a real response based on actual data.
                logger.warning(f"⚠️ No final_text after Phase 1! All 5 iterations were tool calls.")
                logger.warning(f"⚠️ Making FINAL streaming LLM call with {len(messages)} messages (includes tool results)")
                logger.warning(f"⚠️ Last few message roles: {[m.get('role', '?') for m in messages[-5:]]}")
                payload = {
                    "model": self.model,
                    "messages": messages,  # includes all tool results
                    "max_tokens": self.max_tokens,
                    "temperature": self.temperature,
                    "stream": True
                    # NOTE: No "tools" key — force the LLM to give a text response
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

        logger.info(f"{'#'*60}")
        logger.info(f"## STREAM_CHAT END — tools_used: {[t['tool'] for t in tools_used]}")
        logger.info(f"{'#'*60}")
        yield {"type": "done", "tools_used": tools_used}


# Singleton
_agent: Optional[AgenticAI] = None


def get_agent(mcp_server: MCPServer = None) -> Optional[AgenticAI]:
    """Get or create the agentic AI singleton"""
    global _agent
    if _agent is None and mcp_server:
        _agent = AgenticAI(mcp_server)
    return _agent
