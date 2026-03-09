"""
Inventory MCP Tool Definitions & Executor
Covers: Stock levels, Warehouses, Stock moves, Products, Reordering
Odoo models: stock.quant, stock.picking, stock.move, product.product,
             stock.warehouse, stock.location, stock.rule

STATUS: 🚧 Not yet implemented — stubs only.
"""

import logging
import sys

logger = logging.getLogger("agent.tools.inventory")
if not logger.handlers:
    _h = logging.StreamHandler(sys.stderr)
    _h.setFormatter(logging.Formatter("[%(asctime)s] [INV-TOOL] %(levelname)s  %(message)s", datefmt="%H:%M:%S"))
    logger.addHandler(_h)
    logger.propagate = False

# ─── Tool Definitions ─────────────────────────────────────────────────────────

INVENTORY_TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "inventory_get_stock_levels",
            "description": (
                "Get current stock levels for products. "
                "Use when the user asks about inventory, stock on hand, product quantities, or warehouse stock."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Search by product name"
                    },
                    "warehouse": {
                        "type": "string",
                        "description": "Filter by warehouse name"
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
            "name": "inventory_get_transfers",
            "description": (
                "Get stock transfers/pickings (receipts, deliveries, internal moves). "
                "Use when the user asks about shipments, deliveries, receipts, or stock movements."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "type": {
                        "type": "string",
                        "description": "Transfer type: 'incoming' (receipt), 'outgoing' (delivery), 'internal'"
                    },
                    "state": {
                        "type": "string",
                        "description": "Filter by state: 'draft', 'waiting', 'confirmed', 'assigned', 'done', 'cancel'"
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
            "name": "inventory_get_warehouses",
            "description": (
                "Get list of warehouses and their details. "
                "Use when the user asks about warehouses, locations, or storage facilities."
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
            "name": "inventory_get_stats",
            "description": (
                "Get inventory statistics: total products, total stock value, low-stock items, "
                "pending deliveries, pending receipts."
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
            "name": "inventory_update_product_qty",
            "description": (
                "Update the quantity of a product in inventory (inventory adjustment). "
                "Use when the user wants to set or adjust stock quantity."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "product_id": {
                        "type": "integer",
                        "description": "The product ID to adjust"
                    },
                    "new_quantity": {
                        "type": "number",
                        "description": "The new stock quantity"
                    },
                    "location_id": {
                        "type": "integer",
                        "description": "Location ID (defaults to main warehouse)"
                    }
                },
                "required": ["product_id", "new_quantity"]
            }
        }
    },
]

# ─── Executor ─────────────────────────────────────────────────────────────────

async def execute_inventory_tool(tool_name: str, arguments: dict, client, **kwargs) -> dict:
    """
    Execute Inventory tools.
    🚧 NOT YET IMPLEMENTED — returns a clear message until this module is built.
    """
    logger.warning(f"⚠️ Inventory tool '{tool_name}' called but Inventory module is not yet implemented")
    return {
        "error": f"Inventory module ('{tool_name}') is not yet implemented. Coming soon!",
        "status": "not_implemented",
        "module": "Inventory"
    }

    # ── Future implementation placeholder ──────────────────────────────────────
    # if tool_name == "inventory_get_stock_levels":
    #     return await _inventory_get_stock_levels(arguments, client)
    # elif tool_name == "inventory_get_transfers":
    #     return await _inventory_get_transfers(arguments, client)
    # elif tool_name == "inventory_get_warehouses":
    #     return await _inventory_get_warehouses(client)
    # elif tool_name == "inventory_get_stats":
    #     return await _inventory_get_stats(client)
    # elif tool_name == "inventory_update_product_qty":
    #     return await _inventory_update_product_qty(arguments, client)
    # else:
    #     return {"error": f"Unknown inventory tool: {tool_name}"}
