"""
Sales MCP Tool Definitions & Executor
Covers: Sales Orders, Quotations, Products, Pricelists
Odoo models: sale.order, sale.order.line, product.product, product.template

STATUS: 🚧 Not yet implemented — stubs only.
        Tool definitions are registered but executor returns "not implemented" until
        this module is fully developed.
"""

import logging
import sys

logger = logging.getLogger("agent.tools.sales")
if not logger.handlers:
    _h = logging.StreamHandler(sys.stderr)
    _h.setFormatter(logging.Formatter("[%(asctime)s] [SALES-TOOL] %(levelname)s  %(message)s", datefmt="%H:%M:%S"))
    logger.addHandler(_h)
    logger.propagate = False

# ─── Tool Definitions ─────────────────────────────────────────────────────────

SALES_TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "sales_get_orders",
            "description": (
                "Get sales orders or quotations from Odoo. "
                "Use when the user asks about sales orders, quotations, confirmed sales, or order status."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Search term to filter by order name or customer"
                    },
                    "state": {
                        "type": "string",
                        "description": "Filter by status: 'draft' (quotation), 'sale' (confirmed), 'done' (locked), 'cancel'"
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
            "name": "sales_get_products",
            "description": (
                "Get products from Odoo. "
                "Use when the user asks about products, items, catalog, or pricing."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Search term to filter by product name"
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
            "name": "sales_get_stats",
            "description": (
                "Get sales statistics: total orders, revenue, top products, conversion from quotation to sale."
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
            "name": "sales_create_order",
            "description": (
                "Create a new sales order/quotation in Odoo. "
                "Use when the user wants to add a new sale or quotation."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "partner_id": {
                        "type": "integer",
                        "description": "Customer ID (res.partner)"
                    },
                    "order_line": {
                        "type": "array",
                        "description": "List of order lines [{product_id, product_uom_qty, price_unit}]",
                        "items": {}
                    },
                    "note": {
                        "type": "string",
                        "description": "Internal note / terms and conditions"
                    }
                },
                "required": ["partner_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "sales_update_order",
            "description": (
                "Update an existing sales order in Odoo. "
                "Use when the user wants to edit an order's details."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "order_id": {
                        "type": "integer",
                        "description": "The ID of the sales order to update"
                    },
                    "note": {
                        "type": "string",
                        "description": "Updated note/terms"
                    }
                },
                "required": ["order_id"]
            }
        }
    },
]

# ─── Executor ─────────────────────────────────────────────────────────────────

async def execute_sales_tool(tool_name: str, arguments: dict, client, **kwargs) -> dict:
    """
    Execute Sales tools.
    🚧 NOT YET IMPLEMENTED — returns a clear message until this module is built.
    """
    logger.warning(f"⚠️ Sales tool '{tool_name}' called but Sales module is not yet implemented")
    return {
        "error": f"Sales module ('{tool_name}') is not yet implemented. Coming soon!",
        "status": "not_implemented",
        "module": "Sales"
    }

    # ── Future implementation placeholder ──────────────────────────────────────
    # if tool_name == "sales_get_orders":
    #     return await _sales_get_orders(arguments, client)
    # elif tool_name == "sales_get_products":
    #     return await _sales_get_products(arguments, client)
    # elif tool_name == "sales_get_stats":
    #     return await _sales_get_stats(client)
    # elif tool_name == "sales_create_order":
    #     return await _sales_create_order(arguments, client)
    # elif tool_name == "sales_update_order":
    #     return await _sales_update_order(arguments, client)
    # else:
    #     return {"error": f"Unknown sales tool: {tool_name}"}
