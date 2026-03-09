"""
Finance / Accounting MCP Tool Definitions & Executor
Covers: Invoices, Payments, Journal Entries, Account Stats
Odoo models: account.move, account.move.line, account.payment,
             account.journal, account.account

STATUS: 🚧 Not yet implemented — stubs only.
"""

import logging
import sys

logger = logging.getLogger("agent.tools.finance")
if not logger.handlers:
    _h = logging.StreamHandler(sys.stderr)
    _h.setFormatter(logging.Formatter("[%(asctime)s] [FINANCE-TOOL] %(levelname)s  %(message)s", datefmt="%H:%M:%S"))
    logger.addHandler(_h)
    logger.propagate = False

# ─── Tool Definitions ─────────────────────────────────────────────────────────

FINANCE_TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "finance_get_invoices",
            "description": (
                "Get invoices or bills from Odoo Accounting. "
                "Use when the user asks about invoices, bills, receivables, or payables."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "type": {
                        "type": "string",
                        "description": "Invoice type: 'out_invoice' (customer), 'in_invoice' (vendor)"
                    },
                    "state": {
                        "type": "string",
                        "description": "Filter by state: 'draft', 'posted', 'cancel'"
                    },
                    "search": {
                        "type": "string",
                        "description": "Search by customer/vendor name"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max records to return (default 10)",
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
            "name": "finance_get_payments",
            "description": (
                "Get payments from Odoo Accounting. "
                "Use when the user asks about payments, receipts, or transfers."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "payment_type": {
                        "type": "string",
                        "description": "Filter: 'inbound' (received) or 'outbound' (sent)"
                    },
                    "state": {
                        "type": "string",
                        "description": "Filter by state: 'draft', 'posted', 'reconciled'"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max records to return (default 10)",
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
            "name": "finance_get_stats",
            "description": (
                "Get Finance / Accounting KPI summary: "
                "total revenue, outstanding receivables, outstanding payables, overdue invoices."
            ),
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
            "name": "finance_get_journal_entries",
            "description": (
                "Get journal entries from Odoo. "
                "Use when the user asks about accounting entries, ledger, or journals."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "journal": {
                        "type": "string",
                        "description": "Filter by journal name (e.g. 'Bank', 'Cash', 'Sales')"
                    },
                    "limit": {
                        "type": "integer",
                        "description": "Max records to return (default 10)",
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
            "name": "finance_create_invoice",
            "description": (
                "Create a new customer invoice or vendor bill in Odoo. "
                "Use when the user wants to create/raise an invoice."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "partner_name": {
                        "type": "string",
                        "description": "Customer or vendor name"
                    },
                    "invoice_type": {
                        "type": "string",
                        "description": "'out_invoice' for customer invoice, 'in_invoice' for vendor bill"
                    },
                    "amount": {
                        "type": "number",
                        "description": "Invoice total amount"
                    },
                    "description": {
                        "type": "string",
                        "description": "Line item description"
                    }
                },
                "required": ["partner_name", "invoice_type", "amount"]
            }
        }
    },
]

# ─── Executor ─────────────────────────────────────────────────────────────────

async def execute_finance_tool(tool_name: str, arguments: dict, client, **kwargs) -> dict:
    """
    Execute Finance tools.
    🚧 NOT YET IMPLEMENTED — returns a clear message until this module is built.
    """
    logger.warning(f"⚠️ Finance tool '{tool_name}' called but Finance module is not yet implemented")
    return {
        "error": f"Finance module ('{tool_name}') is not yet implemented. Coming soon!",
        "status": "not_implemented",
        "module": "Finance"
    }

    # ── Future implementation placeholder ──────────────────────────────────────
    # if tool_name == "finance_get_invoices":
    #     return await _finance_get_invoices(arguments, client)
    # elif tool_name == "finance_get_payments":
    #     return await _finance_get_payments(arguments, client)
    # elif tool_name == "finance_get_stats":
    #     return await _finance_get_stats(client)
    # elif tool_name == "finance_get_journal_entries":
    #     return await _finance_get_journal_entries(arguments, client)
    # elif tool_name == "finance_create_invoice":
    #     return await _finance_create_invoice(arguments, client)
    # else:
    #     return {"error": f"Unknown Finance tool: {tool_name}"}
