"""
MCP Tools Registry
Aggregates all platform tool definitions and executors into one place.
Each platform lives in its own module:
  - crm_tools.py        → Odoo CRM (leads, contacts, pipeline)
  - sales_tools.py      → Odoo Sales (orders, quotations, products)
  - inventory_tools.py  → Odoo Inventory (stock, warehouses, moves)
  - hr_tools.py         → Odoo HR (employees, leaves, departments)
  - finance_tools.py    → Odoo Finance (invoices, payments, accounting)
  - email_marketing_tools.py → Odoo Email Marketing (campaigns, mailing lists)
  - shared_tools.py     → Cross-platform tools (odoo_search, odoo_count, rag_search)
"""

from app.core.tools.crm_tools import CRM_TOOL_DEFINITIONS, execute_crm_tool
from app.core.tools.sales_tools import SALES_TOOL_DEFINITIONS, execute_sales_tool
from app.core.tools.inventory_tools import INVENTORY_TOOL_DEFINITIONS, execute_inventory_tool
from app.core.tools.hr_tools import HR_TOOL_DEFINITIONS, execute_hr_tool
from app.core.tools.finance_tools import FINANCE_TOOL_DEFINITIONS, execute_finance_tool
from app.core.tools.email_marketing_tools import EMAIL_MARKETING_TOOL_DEFINITIONS, execute_email_marketing_tool
from app.core.tools.shared_tools import SHARED_TOOL_DEFINITIONS, execute_shared_tool

# ─── Master list of ALL tool definitions sent to the LLM ─────────────────────
ALL_TOOL_DEFINITIONS = (
    CRM_TOOL_DEFINITIONS
    + SALES_TOOL_DEFINITIONS
    + INVENTORY_TOOL_DEFINITIONS
    + HR_TOOL_DEFINITIONS
    + FINANCE_TOOL_DEFINITIONS
    + EMAIL_MARKETING_TOOL_DEFINITIONS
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
_register(FINANCE_TOOL_DEFINITIONS, execute_finance_tool)
_register(EMAIL_MARKETING_TOOL_DEFINITIONS, execute_email_marketing_tool)
_register(SHARED_TOOL_DEFINITIONS, execute_shared_tool)


async def dispatch_tool(tool_name: str, arguments: dict, client=None, mcp_server=None) -> dict:
    """
    Route a tool call to the correct platform executor.
    Called by the agent's _execute_tool() method.
    """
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
