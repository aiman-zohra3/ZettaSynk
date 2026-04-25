"""
MCP Tools Registry
Aggregates all platform tool definitions and executors into one place.
Each platform lives in its own module:
  - crm_tools.py        → Odoo CRM (leads, contacts, pipeline)        ✅ LIVE
  - sales_tools.py      → Odoo Sales (orders, quotations, products)    ✅ LIVE
  - inventory_tools.py  → Odoo Inventory (stock, warehouses, moves)    ✅ LIVE
  - hr_tools.py         → Odoo HR (employees, departments, skills)     ✅ LIVE
  - finance_tools.py    → Odoo Accounting (invoices, payments, COA,    ✅ LIVE
                           journals, taxes, assets, budgets, bank
                           reconciliation, analytic, currencies — 32 tools)
  - email_marketing_tools.py → Odoo Email Marketing                    🚧 STUB
  - shared_tools.py     → Cross-platform tools (odoo_search, odoo_count, rag_search)

Only LIVE modules get their tools sent to the LLM.
Stub modules still register an executor so if the LLM somehow calls them,
we return a clear "not implemented" message instead of crashing.
"""

from app.core.tools.crm_tools import CRM_TOOL_DEFINITIONS, execute_crm_tool
from app.core.tools.sales_tools import SALES_TOOL_DEFINITIONS, execute_sales_tool
from app.core.tools.inventory_tools import INVENTORY_TOOL_DEFINITIONS, execute_inventory_tool
from app.core.tools.hr_tools import HR_TOOL_DEFINITIONS, execute_hr_tool
from app.core.tools.finance_tools import FINANCE_TOOL_DEFINITIONS, execute_finance_tool
from app.core.tools.email_marketing_tools import EMAIL_MARKETING_TOOL_DEFINITIONS, execute_email_marketing_tool
from app.core.tools.shared_tools import SHARED_TOOL_DEFINITIONS, execute_shared_tool

# ─── Master list of tool definitions sent to the LLM ─────────────────────────
# ONLY include LIVE (implemented) tools — stub tools are excluded so the LLM
# never calls a tool that returns "not implemented" (reduces hallucination).
ALL_TOOL_DEFINITIONS = (
    CRM_TOOL_DEFINITIONS
    + SALES_TOOL_DEFINITIONS
    + INVENTORY_TOOL_DEFINITIONS
    + HR_TOOL_DEFINITIONS
    + FINANCE_TOOL_DEFINITIONS         # ✅ LIVE — full Accounting module (32 tools)
    # + EMAIL_MARKETING_TOOL_DEFINITIONS # 🚧 Stub — uncomment when implemented
    + SHARED_TOOL_DEFINITIONS
)

# ─── Tool name → executor mapping ────────────────────────────────────────────
# Each executor is an async function: async def executor(tool_name, arguments, client) -> dict

_TOOL_EXECUTORS = {}

def _register(definitions, executor):
    for tool_def in definitions:
        name = tool_def["function"]["name"]
        _TOOL_EXECUTORS[name] = executor

_register(CRM_TOOL_DEFINITIONS, execute_crm_tool)
_register(SALES_TOOL_DEFINITIONS, execute_sales_tool)
_register(INVENTORY_TOOL_DEFINITIONS, execute_inventory_tool)
_register(HR_TOOL_DEFINITIONS, execute_hr_tool)
_register(FINANCE_TOOL_DEFINITIONS, execute_finance_tool)           # ✅ LIVE Accounting (32 tools)
_register(EMAIL_MARKETING_TOOL_DEFINITIONS, execute_email_marketing_tool)
_register(SHARED_TOOL_DEFINITIONS, execute_shared_tool)


async def dispatch_tool(tool_name: str, arguments: dict, client=None, mcp_server=None) -> dict:
    """
    Route a tool call to the correct platform executor.
    Called by the agent's _execute_tool() method.
    """
    # Strip whitespace — LLMs sometimes add trailing spaces to tool names
    tool_name = tool_name.strip()

    executor = _TOOL_EXECUTORS.get(tool_name)
    if not executor:
        return {"error": f"Unknown tool: '{tool_name}'. Available tools: {list(_TOOL_EXECUTORS.keys())}"}

    # shared_tools need mcp_server for RAG
    return await executor(tool_name, arguments, client, mcp_server=mcp_server)


__all__ = [
    "ALL_TOOL_DEFINITIONS",
    "dispatch_tool",
    "CRM_TOOL_DEFINITIONS",
    "SALES_TOOL_DEFINITIONS",
    "INVENTORY_TOOL_DEFINITIONS",
    "HR_TOOL_DEFINITIONS",
    "FINANCE_TOOL_DEFINITIONS",
    "EMAIL_MARKETING_TOOL_DEFINITIONS",
    "SHARED_TOOL_DEFINITIONS",
]
