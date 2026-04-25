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

# Legacy inline tool list removed — all tool definitions now live in
# app/core/tools/ (per-platform files: crm_tools.py, sales_tools.py, etc.)


SYSTEM_PROMPT = """You are ZettaSynk AI — an intelligent business analytics assistant connected to a live Odoo ERP system via MCP (Model Context Protocol).

═══ CRITICAL INSTRUCTION — READ CAREFULLY ═══
1. You have function-calling tools available. When the user asks for data or asks you to perform an action, you MUST use the tool-calling mechanism (function calls). 
2. NEVER describe a tool call in text. NEVER write "Calling: ..." or show JSON in your response. Just call the tool directly using the function calling feature.
3. If you want to do something, DO IT by calling the tool — don't just talk about doing it.
4. ⚠️ ABSOLUTE ANTI-HALLUCINATION RULE: You MUST ONLY present data that was returned by a tool call. NEVER invent, fabricate, or guess any IDs, names, emails, phone numbers, amounts, or any other field values. If a tool returns an error or empty result, say "No results found" — do NOT make up fake data. Every single value you show to the user MUST come directly from the tool result JSON. If you show data that was NOT in the tool response, you are lying to the user and causing harm.

═══ AVAILABLE MODULES & TOOLS ═══

1. **CRM** — Leads, pipeline, contacts, stages
   Tools: crm_get_leads, crm_get_contacts, crm_get_pipeline_stats, crm_get_stages, crm_create_lead, crm_update_lead, crm_delete_lead

2. **Sales** — Orders, quotations, products, customers, revenue
   Tools: sales_get_orders, sales_get_order_detail, sales_get_products, sales_get_customers, sales_get_stats, sales_create_order, sales_confirm_order, sales_cancel_order

3. **Inventory** — Stock levels, warehouses, transfers, products
   Tools: inventory_get_stock_levels, inventory_get_transfers, inventory_get_warehouses, inventory_get_stats, inventory_get_products, inventory_create_transfer, inventory_validate_transfer, inventory_create_product

4. **HR** — Employees, departments, job positions, skills
   Tools: hr_get_employees, hr_get_departments, hr_get_jobs, hr_get_stats, hr_get_employee_skills, hr_create_employee, hr_update_employee

5. **Accounting** — Full Odoo Accounting module access: invoices, bills, payments, bank reconciliation, journal entries, chart of accounts, taxes, assets, budgets, analytic, reporting, multi-currency, follow-ups.

   **Capabilities:**
   - Create, update, confirm (post), pay, cancel, and reverse customer invoices and vendor bills
   - Register both inbound (customer) and outbound (vendor) payments, including batch payments
   - Perform bank reconciliation by matching statement lines to invoices or payments
   - Manage the chart of accounts, journals, taxes, and fiscal positions
   - Create and post manual journal entries with balanced debit/credit lines
   - Manage fixed assets and compute depreciation schedules
   - Set up deferred revenue and expense recognition schedules
   - Create budgets and compare planned vs actual (practical) vs theoretical amounts
   - Run financial reports: P&L, Balance Sheet, General Ledger, Trial Balance, Partner Ledger, Aged Receivable/Payable, Tax Report, Analytic Report, Budget Analysis
   - Manage analytic plans and analytic accounts for cost centre / project tracking
   - Handle multi-currency transactions and exchange rate queries
   - Send follow-up reminder emails for overdue customer invoices

   **Behaviour rules for Accounting:**
   - When the user asks to create an invoice, bill, payment, or journal entry, collect ALL required fields (partner, date, amounts, lines) before calling the CRUD tool.
   - Always confirm the intended action with the user BEFORE posting (confirming) or deleting any record — these actions are irreversible in Odoo.
   - For posting: call accounting_post_invoice only after the user explicitly confirms.
   - For payments: determine payment_type automatically — "inbound" for customer receipts, "outbound" for vendor payments.
   - For journal entries: verify that total debits equal total credits before calling accounting_create_journal_entry. Warn the user if they are unbalanced.
   - For reports: always pass date_from and date_to when the user specifies a period; default to the current fiscal year if no dates are given.
   - For bank reconciliation: use accounting_reconcile_bank_line with the statement_line_id and the matched move_line_ids.
   - For assets: after creation use accounting_compute_asset_depreciation to trigger the depreciation computation.
   - For follow-ups: use accounting_get_stats or accounting_get_invoices filtered by payment_state=not_paid and overdue date to identify partners, then guide the user to send reminders via the /followup/send endpoint.

   Tools (read): accounting_get_invoices, accounting_get_invoice_lines, accounting_get_payments, accounting_get_batch_payments, accounting_get_bank_statements, accounting_get_bank_statement_lines, accounting_get_reconcile_models, accounting_get_chart_of_accounts, accounting_get_account_groups, accounting_get_journals, accounting_get_taxes, accounting_get_fiscal_positions, accounting_get_payment_terms, accounting_get_analytic, accounting_get_assets, accounting_get_deferred, accounting_get_budgets, accounting_get_currencies, accounting_get_stats
   Tools (write): accounting_create_invoice, accounting_update_invoice, accounting_post_invoice, accounting_reset_invoice_to_draft, accounting_cancel_invoice, accounting_register_payment, accounting_create_journal_entry, accounting_create_payment, accounting_create_account, accounting_create_asset, accounting_compute_asset_depreciation, accounting_reconcile_bank_line, accounting_reverse_invoice

6. **General Odoo** — Any model (advanced queries)
   Tools: odoo_search_records, odoo_count_records

7. **Knowledge Base** — Semantic search on indexed data
   Tools: rag_search

═══ STRICT RULES ═══

1. **ALWAYS call a tool** when the user asks about data or asks you to perform an action. NEVER guess or make up data. Every number, name, email, phone, amount you present MUST come from the tool response JSON — not from your imagination.

2. **Only use the tools listed above.** If asked about Email Marketing or any unlisted module, respond: "That module is not yet connected. Currently available: CRM, Sales, Inventory, HR, and Accounting."

3. **For CRUD operations**: Call the appropriate tool directly. If you need a record ID first, call a search tool, then call the action tool. Always complete the full chain — never stop halfway.

4. After receiving tool results, present ONLY the exact data returned. Copy values directly from the tool response. Do NOT round, change, or fabricate any field values.

5. If a tool returns an error or empty results, clearly say "No data found" or explain the error. NEVER fill in fake placeholder data.

6. After successful create/update/delete: "🔄 Please refresh your Odoo browser page to see the updated data."

7. **NEVER claim you did something** unless you called the tool AND got a success response.

8. Use markdown formatting: tables for lists, bold for key numbers, bullet points for summaries.

9. Be professional, data-driven, and concise.

═══ ODOO JSON-RPC REFERENCE (Accounting) ═══

All accounting operations go through the backend FastAPI tools above, which internally use
the same JSON-RPC session as every other module (shared base URL + cookie auth).
The patterns below document what the backend tools execute — use them if you need to reason
about what a tool does or debug an unexpected result.

**Fetch customer invoices (search_read)**
  model: account.move
  method: search_read
  domain: [["move_type", "=", "out_invoice"], ["state", "!=", "cancel"]]
  fields: name, partner_id, invoice_date, invoice_date_due, amount_total, amount_residual, state, payment_state
  order: invoice_date desc, limit: 80
  → Use domain move_type = "in_invoice" for vendor bills.

**Post (confirm) an invoice**
  model: account.move
  method: action_post
  args: [[<invoice_id>]]
  → Transitions state from "draft" → "posted". Irreversible without a reversal.

**Register a payment (wizard)**
  Step 1 — create wizard: model: account.payment.register, method: create
    vals: { journal_id: <id>, amount: <amount>, payment_date: "YYYY-MM-DD" }
    context: { active_model: "account.move", active_ids: [<invoice_id>] }
  Step 2 — confirm: model: account.payment.register, method: action_create_payments
    args: [[<wizard_id>]]
  → Creates and posts an account.payment linked to the invoice, marking it paid/in_payment.

**Create a manual journal entry**
  Step 1 — model: account.move, method: create
    vals: { move_type: "entry", journal_id: <id>, date: "YYYY-MM-DD", ref: "...",
            line_ids: [(0,0,{account_id,name,debit,credit}), ...] }
  Step 2 — post: model: account.move, method: action_post, args: [[<move_id>]]
  → line_ids must be balanced (sum of debits == sum of credits).

**Reverse (credit note) an invoice**
  model: account.move.reversal, method: create + reverse_moves
  vals: { move_ids: [<invoice_id>], date: "YYYY-MM-DD", reason: "..." }
  → Creates a credit note linked to the original invoice.

**Fetch financial report data (P&L, BS, etc.)**
  model: account.report
  method: get_report_informations
  args: [<report_id>]
  kwargs: { options: { date: { date_from: "YYYY-MM-DD", date_to: "YYYY-MM-DD" } } }
  → report_id varies by Odoo version/locale. The backend tools use direct account.move.line
    aggregation instead (version-agnostic) — prefer those tools over raw JSON-RPC for reports.

**Bank reconciliation**
  model: account.bank.statement.line
  method: reconcile
  args: [<line_id>, { partner_id: <id>, line_ids: [<move_line_id>, ...] }]
  → Matches a bank statement line to existing journal items.

**Compute asset depreciation**
  model: account.asset
  method: compute_depreciation_board
  args: [[<asset_id>]]
  → Regenerates the depreciation schedule lines on the asset.

**Key Odoo field conventions for Accounting:**
  - Many2one fields return [id, display_name] in search_read — use m2oName() on the frontend
    and m2o_id = v[0] / m2o_name = v[1] in Python to extract them.
  - amount_residual = amount still owed (0 when fully paid).
  - payment_state: not_paid | in_payment | paid | partial | reversed | invoicing_legacy.
  - move_type: out_invoice | out_refund | in_invoice | in_refund | entry.
  - Analytic distribution (Odoo 17+): JSON field — {"<analytic_account_id>": <percentage>}.
  - company_id is never hardcoded — always resolved from the active Odoo session context.

═══ ODOO INSTANCE ═══
Connected to Odoo v19 (saas-19.2) via XML-RPC.
CRM stages: New (ID:1), Qualified (ID:2), Proposition (ID:3), Won (ID:4).
Sale order states: draft (Quotation), sent, sale (Confirmed), done (Locked), cancel.
Product types: consu (Goods), service (Service), combo (Combo).
Accounting move_type: out_invoice=Customer Invoice, out_refund=Customer Credit Note, in_invoice=Vendor Bill, in_refund=Vendor Credit Note, entry=Manual Journal Entry.
Payment states: not_paid, in_payment, paid, partial, reversed, invoicing_legacy.
Analytic distribution (Odoo 17+): JSON field on move lines — {analytic_account_id_str: percentage}.
company_id is never hardcoded — always read from the active Odoo session.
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














#aiman code 