"""
Inventory MCP Tool Definitions & Executor
Covers: Stock levels, Warehouses, Transfers (Receipts/Deliveries), Products, Stock moves
Odoo models: stock.quant, stock.picking, stock.move, product.product,
             stock.warehouse, stock.location, stock.picking.type

IMPORTANT:  Odoo v19 saas-19.2 — stock.move has NO 'name' field. Use 'reference'.
            Product types: consu=Goods, service=Service, combo=Combo (NOT 'product'/'storable').
"""

import json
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
                    "search": {
                        "type": "string",
                        "description": "Search by reference or source document"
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
                "pending deliveries, pending receipts, total warehouses."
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
            "name": "inventory_get_products",
            "description": (
                "Get products with stock information. "
                "Use when the user asks about products, their quantities, prices, or inventory details."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Search by product name or internal reference"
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
            "name": "inventory_create_transfer",
            "description": (
                "Create a new stock transfer (receipt or delivery order) in Odoo. "
                "Use ONLY for actual receipts from vendors or deliveries to customers. "
                "Do NOT use this to adjust stock quantities — use inventory_update_quantity instead."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "type": {
                        "type": "string",
                        "description": "Transfer type: 'incoming' (receipt from vendor) or 'outgoing' (delivery to customer). Do NOT use 'internal'."
                    },
                    "partner_id": {
                        "type": "integer",
                        "description": "Contact/partner ID for vendor (receipt) or customer (delivery)"
                    },
                    "origin": {
                        "type": "string",
                        "description": "Source document reference (e.g. PO number)"
                    },
                    "products": {
                        "type": "array",
                        "description": "List of products with quantities",
                        "items": {
                            "type": "object",
                            "properties": {
                                "product_id": {"type": "integer", "description": "Product ID"},
                                "quantity": {"type": "number", "description": "Quantity to transfer"}
                            },
                            "required": ["product_id", "quantity"]
                        }
                    }
                },
                "required": ["type", "products"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "inventory_validate_transfer",
            "description": (
                "Validate (complete) a stock transfer. Sets done quantities to demand and marks as done. "
                "Use when the user wants to confirm/validate a receipt or delivery."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "picking_id": {
                        "type": "integer",
                        "description": "The ID of the picking/transfer to validate"
                    }
                },
                "required": ["picking_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "inventory_create_product",
            "description": (
                "Create a new product in inventory. "
                "Use when the user asks to add or create a new product."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "name": {
                        "type": "string",
                        "description": "Product name"
                    },
                    "type": {
                        "type": "string",
                        "description": "Product type: 'consu' (Goods) or 'service' (Service). Default: 'consu'"
                    },
                    "list_price": {
                        "type": "number",
                        "description": "Sales price"
                    },
                    "standard_price": {
                        "type": "number",
                        "description": "Cost price"
                    },
                    "default_code": {
                        "type": "string",
                        "description": "Internal reference / SKU"
                    },
                    "barcode": {
                        "type": "string",
                        "description": "Barcode"
                    }
                },
                "required": ["name"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "inventory_update_quantity",
            "description": (
                "Directly set or adjust a product's on-hand stock quantity. "
                "Use this when the user asks to change, set, update, or adjust stock/quantity levels. "
                "This is the PREFERRED way to change stock quantities — do NOT use create_transfer for this."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "product_id": {
                        "type": "integer",
                        "description": "Product ID. Use inventory_get_products to find it first."
                    },
                    "new_quantity": {
                        "type": "number",
                        "description": "The new on-hand quantity to set (absolute value, not a delta)"
                    }
                },
                "required": ["product_id", "new_quantity"]
            }
        }
    },
]

# ─── Read field sets ───────────────────────────────────────────────────────────

_PICKING_FIELDS = [
    'name', 'partner_id', 'picking_type_id', 'scheduled_date', 'date_done',
    'state', 'origin', 'move_ids', 'location_id', 'location_dest_id',
    'priority', 'user_id', 'note', 'move_type',
]

_MOVE_FIELDS = [
    'product_id', 'product_uom_qty', 'quantity', 'state',
    'picking_id', 'location_id', 'location_dest_id', 'date',
    'reference', 'description_picking', 'picking_type_id', 'origin',
]

_PRODUCT_FIELDS = [
    'name', 'type', 'default_code', 'barcode', 'list_price', 'standard_price',
    'qty_available', 'virtual_available', 'incoming_qty', 'outgoing_qty',
    'free_qty', 'uom_id', 'categ_id', 'tracking', 'weight', 'volume',
    'active', 'sale_ok', 'purchase_ok', 'image_128',
]

_QUANT_FIELDS = [
    'product_id', 'location_id', 'quantity', 'reserved_quantity',
    'inventory_quantity', 'lot_id', 'in_date',
]

_STATE_LABELS = {
    'draft': 'Draft', 'waiting': 'Waiting', 'confirmed': 'Waiting',
    'assigned': 'Ready', 'done': 'Done', 'cancel': 'Cancelled',
    'partially_available': 'Partially Available',
}

_TYPE_LABELS = {'consu': 'Goods', 'service': 'Service', 'combo': 'Combo'}


# ─── Executor ─────────────────────────────────────────────────────────────────

def _get_all_clients_for_tools(primary_client):
    """Return list of all active OdooClient instances."""
    from app.services.multi_client import get_all_clients
    clients = get_all_clients()
    if clients:
        return clients
    if primary_client:
        return [primary_client]
    return []


async def execute_inventory_tool(tool_name: str, arguments: dict, client, **kwargs) -> dict:
    """
    Execute any Inventory tool. Called by the central dispatcher.
    `client` is the OdooClient instance (may be None if Odoo is disconnected).
    """
    logger.info(f"▶ execute_inventory_tool: {tool_name} | args={json.dumps(arguments, default=str)}")

    # Read tools use ALL clients for unified data
    read_tools = {"inventory_get_stock_levels", "inventory_get_transfers", "inventory_get_warehouses",
                  "inventory_get_stats", "inventory_get_products"}
    if tool_name in read_tools:
        all_clients = _get_all_clients_for_tools(client)
        if not all_clients:
            return {"error": "Odoo not connected"}
        try:
            if tool_name == "inventory_get_stock_levels":
                return await _multi_inventory_get_stock_levels(arguments, all_clients)
            elif tool_name == "inventory_get_transfers":
                return await _multi_inventory_get_transfers(arguments, all_clients)
            elif tool_name == "inventory_get_warehouses":
                return await _multi_inventory_get_warehouses(all_clients)
            elif tool_name == "inventory_get_stats":
                return await _multi_inventory_get_stats(all_clients)
            elif tool_name == "inventory_get_products":
                return await _multi_inventory_get_products(arguments, all_clients)
        except Exception as e:
            import traceback
            logger.error(f"❌ {tool_name} exception: {e}\n{traceback.format_exc()}")
            return {"error": str(e)}

    # Write tools use single client
    if not client:
        logger.error(f"❌ {tool_name}: Odoo client is None — not connected")
        return {"error": "Odoo not connected"}

    try:
        if tool_name == "inventory_create_transfer":
            return await _inventory_create_transfer(arguments, client)

        elif tool_name == "inventory_validate_transfer":
            return await _inventory_validate_transfer(arguments, client)

        elif tool_name == "inventory_create_product":
            return await _inventory_create_product(arguments, client)

        elif tool_name == "inventory_update_quantity":
            return await _inventory_update_quantity(arguments, client)

        else:
            return {"error": f"Unknown inventory tool: {tool_name}"}

    except Exception as e:
        import traceback
        logger.error(f"❌ {tool_name} exception: {e}\n{traceback.format_exc()}")
        return {"error": str(e)}


# ─── Helper ────────────────────────────────────────────────────────────────────

def _m2o(val):
    """Format many2one: [id, name] → 'name'  |  False → None"""
    if isinstance(val, (list, tuple)) and len(val) == 2:
        return val[1]
    return val if val else None


def _m2o_id(val):
    """Extract ID from many2one: [id, name] → id  |  False → None"""
    if isinstance(val, (list, tuple)) and len(val) >= 1:
        return val[0]
    return val if val else None


def _format_picking(p):
    return {
        "id": p["id"],
        "name": p.get("name"),
        "partner": _m2o(p.get("partner_id")),
        "picking_type": _m2o(p.get("picking_type_id")),
        "scheduled_date": str(p.get("scheduled_date") or ""),
        "date_done": str(p.get("date_done") or ""),
        "state": p.get("state"),
        "state_label": _STATE_LABELS.get(p.get("state"), p.get("state")),
        "origin": p.get("origin") or "",
        "move_count": len(p.get("move_ids") or []),
    }


def _format_product(p):
    return {
        "id": p["id"],
        "name": p.get("name"),
        "type": p.get("type"),
        "type_label": _TYPE_LABELS.get(p.get("type"), p.get("type")),
        "default_code": p.get("default_code") or "",
        "barcode": p.get("barcode") or "",
        "list_price": p.get("list_price", 0),
        "standard_price": p.get("standard_price", 0),
        "qty_available": p.get("qty_available", 0),
        "virtual_available": p.get("virtual_available", 0),
        "incoming_qty": p.get("incoming_qty", 0),
        "outgoing_qty": p.get("outgoing_qty", 0),
        "free_qty": p.get("free_qty", 0),
        "uom": _m2o(p.get("uom_id")),
        "tracking": p.get("tracking"),
    }


# ─── Individual Handlers ──────────────────────────────────────────────────────

async def _inventory_get_stock_levels(args: dict, client) -> dict:
    """Get stock quants (on-hand stock per product per location)."""
    domain = []
    limit = min(args.get("limit", 10), 50)

    if args.get("search"):
        # Search products first, then filter quants
        prods = client.search_read(
            "product.product",
            [("name", "ilike", args["search"])],
            fields=["id"],
            limit=100,
        )
        prod_ids = [p["id"] for p in prods]
        if not prod_ids:
            return {"quants": [], "total": 0, "message": f"No products matching '{args['search']}'"}
        domain.append(("product_id", "in", prod_ids))

    # Only internal locations
    domain.append(("location_id.usage", "=", "internal"))

    total = client.search_count("stock.quant", domain)
    quants = client.search_read(
        "stock.quant", domain, fields=_QUANT_FIELDS, limit=limit, order="quantity desc"
    )

    result = []
    for q in quants:
        result.append({
            "id": q["id"],
            "product": _m2o(q.get("product_id")),
            "location": _m2o(q.get("location_id")),
            "on_hand": q.get("quantity", 0),
            "reserved": q.get("reserved_quantity", 0),
            "available": q.get("quantity", 0) - q.get("reserved_quantity", 0),
            "lot": _m2o(q.get("lot_id")),
            "incoming_date": str(q.get("in_date") or ""),
        })

    logger.info(f"✅ stock_levels: {len(result)} quants of {total} total")
    return {"quants": result, "total": total}


async def _inventory_get_transfers(args: dict, client) -> dict:
    """Get stock pickings filtered by type and state."""
    domain = []
    limit = min(args.get("limit", 10), 50)

    # Filter by type code (incoming/outgoing/internal)
    type_code = args.get("type")
    if type_code:
        pick_types = client.search_read(
            "stock.picking.type",
            [("code", "=", type_code)],
            fields=["id"],
        )
        type_ids = [t["id"] for t in pick_types]
        if type_ids:
            domain.append(("picking_type_id", "in", type_ids))

    if args.get("state"):
        domain.append(("state", "=", args["state"]))

    if args.get("search"):
        domain = ['|', ('name', 'ilike', args['search']), ('origin', 'ilike', args['search'])] + domain

    total = client.search_count("stock.picking", domain)
    picks = client.search_read(
        "stock.picking", domain, fields=_PICKING_FIELDS,
        limit=limit, order="scheduled_date desc, id desc"
    )

    result = [_format_picking(p) for p in picks]

    type_label = {
        'incoming': 'receipts', 'outgoing': 'deliveries', 'internal': 'internal transfers'
    }.get(type_code, 'transfers')
    logger.info(f"✅ transfers: {len(result)} {type_label} of {total} total")
    return {"transfers": result, "total": total, "type": type_code or "all"}


async def _inventory_get_warehouses(client) -> dict:
    """Get all warehouses."""
    warehouses = client.search_read(
        "stock.warehouse", [],
        fields=["name", "code", "partner_id"],
        order="name asc",
    )

    result = []
    for w in warehouses:
        result.append({
            "id": w["id"],
            "name": w.get("name"),
            "code": w.get("code"),
            "address": _m2o(w.get("partner_id")),
        })

    # Also get locations
    locations = client.search_read(
        "stock.location", [("usage", "in", ["internal", "transit"])],
        fields=["name", "complete_name", "usage"],
        order="complete_name asc",
    )
    loc_list = [
        {"id": l["id"], "name": l.get("complete_name") or l.get("name"), "usage": l.get("usage")}
        for l in locations
    ]

    logger.info(f"✅ warehouses: {len(result)} warehouses, {len(loc_list)} locations")
    return {"warehouses": result, "locations": loc_list}


async def _inventory_get_stats(client) -> dict:
    """Get inventory overview statistics."""
    # Total products
    total_products = client.search_count("product.product", [("active", "=", True)])

    # Receipts
    total_receipts = 0
    pending_receipts = 0
    pick_types_in = client.search_read("stock.picking.type", [("code", "=", "incoming")], fields=["id"])
    if pick_types_in:
        in_ids = [t["id"] for t in pick_types_in]
        total_receipts = client.search_count("stock.picking", [("picking_type_id", "in", in_ids)])
        pending_receipts = client.search_count("stock.picking", [
            ("picking_type_id", "in", in_ids),
            ("state", "not in", ["done", "cancel"]),
        ])

    # Deliveries
    total_deliveries = 0
    pending_deliveries = 0
    pick_types_out = client.search_read("stock.picking.type", [("code", "=", "outgoing")], fields=["id"])
    if pick_types_out:
        out_ids = [t["id"] for t in pick_types_out]
        total_deliveries = client.search_count("stock.picking", [("picking_type_id", "in", out_ids)])
        pending_deliveries = client.search_count("stock.picking", [
            ("picking_type_id", "in", out_ids),
            ("state", "not in", ["done", "cancel"]),
        ])

    # Warehouses
    total_warehouses = client.search_count("stock.warehouse", [])

    # Stock value
    products = client.search_read(
        "product.product",
        [("active", "=", True), ("qty_available", ">", 0)],
        fields=["qty_available", "standard_price"],
        limit=500,
    )
    total_stock_value = sum(
        (p.get("qty_available", 0) * p.get("standard_price", 0)) for p in products
    )

    stats = {
        "total_products": total_products,
        "total_receipts": total_receipts,
        "pending_receipts": pending_receipts,
        "total_deliveries": total_deliveries,
        "pending_deliveries": pending_deliveries,
        "total_warehouses": total_warehouses,
        "total_stock_value": round(total_stock_value, 2),
    }
    logger.info(f"✅ stats: {json.dumps(stats)}")
    return stats


async def _inventory_get_products(args: dict, client) -> dict:
    """Get products with inventory info."""
    domain = [("active", "=", True)]
    limit = min(args.get("limit", 10), 50)

    if args.get("search"):
        domain = [
            '|', ('name', 'ilike', args['search']), ('default_code', 'ilike', args['search'])
        ] + domain

    total = client.search_count("product.product", domain)
    prods = client.search_read(
        "product.product", domain, fields=_PRODUCT_FIELDS,
        limit=limit, order="name asc",
    )

    result = [_format_product(p) for p in prods]
    logger.info(f"✅ products: {len(result)} of {total} total")
    return {"products": result, "total": total}


# ─── Multi-client wrappers (aggregate across all Odoo connections) ────────────

async def _multi_inventory_get_stock_levels(args, clients):
    all_quants = []
    total = 0
    for client in clients:
        try:
            r = await _inventory_get_stock_levels(args, client)
            all_quants.extend(r.get("quants", []))
            total += r.get("total", 0)
        except Exception as e:
            logger.warning("stock_levels skipping client: %s", e)
    return {"quants": all_quants, "total": total}


async def _multi_inventory_get_transfers(args, clients):
    all_transfers = []
    total = 0
    for client in clients:
        try:
            r = await _inventory_get_transfers(args, client)
            all_transfers.extend(r.get("transfers", []))
            total += r.get("total", 0)
        except Exception as e:
            logger.warning("transfers skipping client: %s", e)
    return {"transfers": all_transfers, "total": total, "type": args.get("type", "all")}


async def _multi_inventory_get_warehouses(clients):
    all_warehouses = []
    all_locations = []
    for client in clients:
        try:
            r = await _inventory_get_warehouses(client)
            all_warehouses.extend(r.get("warehouses", []))
            all_locations.extend(r.get("locations", []))
        except Exception as e:
            logger.warning("warehouses skipping client: %s", e)
    return {"warehouses": all_warehouses, "locations": all_locations}


async def _multi_inventory_get_stats(clients):
    merged = {"total_products": 0, "total_receipts": 0, "pending_receipts": 0,
              "total_deliveries": 0, "pending_deliveries": 0, "total_warehouses": 0,
              "total_stock_value": 0}
    for client in clients:
        try:
            r = await _inventory_get_stats(client)
            for k in merged:
                merged[k] += r.get(k, 0)
        except Exception as e:
            logger.warning("stats skipping client: %s", e)
    merged["total_stock_value"] = round(merged["total_stock_value"], 2)
    return merged


async def _multi_inventory_get_products(args, clients):
    all_products = []
    total = 0
    for client in clients:
        try:
            r = await _inventory_get_products(args, client)
            all_products.extend(r.get("products", []))
            total += r.get("total", 0)
        except Exception as e:
            logger.warning("products skipping client: %s", e)
    return {"products": all_products, "total": total}


async def _inventory_create_transfer(args: dict, client) -> dict:
    """Create a new receipt or delivery order."""
    transfer_type = args.get("type", "incoming")
    products = args.get("products", [])

    if not products:
        return {"error": "At least one product is required"}

    # Find picking type
    pick_types = client.search_read(
        "stock.picking.type",
        [("code", "=", transfer_type)],
        fields=["id", "name", "default_location_src_id", "default_location_dest_id"],
    )
    if not pick_types:
        return {"error": f"No picking type found for code '{transfer_type}'"}

    pick_type = pick_types[0]

    vals = {
        "picking_type_id": pick_type["id"],
        "location_id": _m2o_id(pick_type.get("default_location_src_id")) or False,
        "location_dest_id": _m2o_id(pick_type.get("default_location_dest_id")) or False,
    }

    if args.get("partner_id"):
        vals["partner_id"] = args["partner_id"]
    if args.get("origin"):
        vals["origin"] = args["origin"]

    # Create the picking
    picking_id = client.execute_method("stock.picking", "create", [vals])
    if isinstance(picking_id, list):
        picking_id = picking_id[0]

    # Add move lines
    for prod in products:
        move_vals = {
            "picking_id": picking_id,
            "product_id": prod["product_id"],
            "product_uom_qty": prod.get("quantity", 1),
            "location_id": vals["location_id"],
            "location_dest_id": vals["location_dest_id"],
        }
        client.execute_method("stock.move", "create", [move_vals])

    # Re-read the created picking
    created = client.search_read(
        "stock.picking", [("id", "=", picking_id)], fields=_PICKING_FIELDS
    )
    result = _format_picking(created[0]) if created else {"id": picking_id}

    type_label = "Receipt" if transfer_type == "incoming" else "Delivery Order"
    logger.info(f"✅ Created {type_label}: id={picking_id}")
    return {
        "message": f"{type_label} created successfully",
        "transfer": result,
    }


async def _inventory_validate_transfer(args: dict, client) -> dict:
    """Validate (complete) a stock transfer."""
    picking_id = args.get("picking_id")
    if not picking_id:
        return {"error": "picking_id is required"}

    # Read current state
    picks = client.search_read(
        "stock.picking", [("id", "=", picking_id)],
        fields=["state", "name", "move_ids"],
    )
    if not picks:
        return {"error": f"Transfer {picking_id} not found"}

    pick = picks[0]
    if pick["state"] == "done":
        return {"message": f"{pick['name']} is already done"}
    if pick["state"] == "cancel":
        return {"error": f"{pick['name']} is cancelled and cannot be validated"}

    # Confirm if still draft
    if pick["state"] == "draft":
        client.execute_method("stock.picking", "action_confirm", [picking_id])

    # Set done quantities = demand for all moves
    if pick.get("move_ids"):
        moves = client.search_read(
            "stock.move", [("id", "in", pick["move_ids"])],
            fields=["id", "product_uom_qty"],
        )
        for m in moves:
            client.write_record(
                "stock.move", [m["id"]], {"quantity": m["product_uom_qty"]}
            )

    # Validate — button_validate may return a wizard action in Odoo v19
    try:
        result = client.execute_method("stock.picking", "button_validate", [picking_id])

        # If button_validate returns a wizard (dict with res_model), process it
        if isinstance(result, dict) and result.get("res_model"):
            wizard_model = result["res_model"]
            wizard_id = result.get("res_id")
            context = result.get("context", {})
            logger.info(f"🧙 Wizard returned: {wizard_model} id={wizard_id}, context keys={list(context.keys()) if context else []}")

            if wizard_id:
                # Execute the wizard's process method (e.g. stock.immediate.transfer → process)
                client.execute_method(wizard_model, "process", [wizard_id])
            else:
                # Create and process the wizard with the provided context
                new_wizard_id = client._execute(wizard_model, "create", [{}], context=context)
                if isinstance(new_wizard_id, list):
                    new_wizard_id = new_wizard_id[0]
                client._execute(wizard_model, "process", [new_wizard_id], context=context)
    except Exception as e:
        logger.warning(f"⚠️ button_validate exception (may be OK): {e}")
        # Sometimes the validation still works despite an exception
        pass

    # Re-read to check actual state
    updated = client.search_read(
        "stock.picking", [("id", "=", picking_id)], fields=_PICKING_FIELDS,
    )
    result = _format_picking(updated[0]) if updated else {"id": picking_id}

    # Check if it actually got validated
    actual_state = updated[0].get("state") if updated else "unknown"
    if actual_state == "done":
        logger.info(f"✅ Validated transfer: {pick['name']}")
        return {"message": f"{pick['name']} validated successfully", "transfer": result}
    else:
        logger.warning(f"⚠️ Transfer {pick['name']} state is '{actual_state}' after validation attempt")
        return {
            "message": f"{pick['name']} validation attempted but state is '{actual_state}'. You may need to validate it manually in Odoo.",
            "transfer": result,
        }


async def _inventory_create_product(args: dict, client) -> dict:
    """Create a new product."""
    name = args.get("name")
    if not name:
        return {"error": "Product name is required"}

    vals = {"name": name}
    if args.get("type"):
        vals["type"] = args["type"]
    if args.get("list_price") is not None:
        vals["list_price"] = args["list_price"]
    if args.get("standard_price") is not None:
        vals["standard_price"] = args["standard_price"]
    if args.get("default_code"):
        vals["default_code"] = args["default_code"]
    if args.get("barcode"):
        vals["barcode"] = args["barcode"]

    product_id = client.execute_method("product.product", "create", [vals])
    if isinstance(product_id, list):
        product_id = product_id[0]

    # Read back
    created = client.search_read(
        "product.product", [("id", "=", product_id)], fields=_PRODUCT_FIELDS,
    )
    result = _format_product(created[0]) if created else {"id": product_id}

    logger.info(f"✅ Created product: {name} (id={product_id})")
    return {"message": f"Product '{name}' created successfully", "product": result}


async def _inventory_update_quantity(args: dict, client) -> dict:
    """Directly set a product's on-hand quantity using stock.quant."""
    product_id = args.get("product_id")
    new_quantity = args.get("new_quantity")

    if not product_id:
        return {"error": "product_id is required. Use inventory_get_products to find it."}
    if new_quantity is None:
        return {"error": "new_quantity is required"}

    # Verify product exists
    products = client.search_read(
        "product.product", [("id", "=", product_id)],
        fields=["name", "qty_available"], limit=1,
    )
    if not products:
        return {"error": f"Product {product_id} not found"}

    product = products[0]
    old_qty = product.get("qty_available", 0)

    # Find the main stock location (WH/Stock)
    warehouses = client.search_read(
        "stock.warehouse", [], fields=["lot_stock_id"], limit=1,
    )
    if not warehouses:
        return {"error": "No warehouse found"}

    stock_location_id = _m2o_id(warehouses[0].get("lot_stock_id"))
    if not stock_location_id:
        return {"error": "Could not determine stock location"}

    # Find or create the quant
    quants = client.search_read(
        "stock.quant",
        [("product_id", "=", product_id), ("location_id", "=", stock_location_id)],
        fields=["id", "quantity", "inventory_quantity"],
        limit=1,
    )

    try:
        if quants:
            # Update existing quant: set inventory_quantity then apply
            quant_id = quants[0]["id"]
            client.write_record("stock.quant", [quant_id], {
                "inventory_quantity": new_quantity,
            })
            # Apply the inventory adjustment
            client.execute_method("stock.quant", "action_apply_inventory", [quant_id])
            logger.info(f"✅ Updated quant {quant_id}: {old_qty} → {new_quantity}")
        else:
            # Create a new quant with the desired quantity
            quant_id = client.create_record("stock.quant", {
                "product_id": product_id,
                "location_id": stock_location_id,
                "inventory_quantity": new_quantity,
            })
            client.execute_method("stock.quant", "action_apply_inventory", [quant_id])
            logger.info(f"✅ Created quant {quant_id} with qty={new_quantity}")
    except Exception as e:
        logger.warning(f"⚠️ stock.quant approach failed: {e}, trying alternative...")
        # Fallback: create an incoming transfer and validate it
        diff = new_quantity - old_qty
        if diff <= 0:
            return {"error": f"Cannot reduce stock via transfer. Current: {old_qty}, requested: {new_quantity}. Please adjust manually in Odoo."}

        # Create receipt for the difference
        pick_types = client.search_read(
            "stock.picking.type", [("code", "=", "incoming")],
            fields=["id", "default_location_src_id", "default_location_dest_id"],
        )
        if not pick_types:
            return {"error": "No incoming picking type found"}

        pt = pick_types[0]
        picking_id = client.execute_method("stock.picking", "create", [{
            "picking_type_id": pt["id"],
            "location_id": _m2o_id(pt.get("default_location_src_id")) or False,
            "location_dest_id": _m2o_id(pt.get("default_location_dest_id")) or False,
            "origin": "AI Stock Adjustment",
        }])
        if isinstance(picking_id, list):
            picking_id = picking_id[0]

        client.execute_method("stock.move", "create", [{
            "picking_id": picking_id,
            "product_id": product_id,
            "product_uom_qty": diff,
            "location_id": _m2o_id(pt.get("default_location_src_id")) or False,
            "location_dest_id": _m2o_id(pt.get("default_location_dest_id")) or False,
        }])

        # Confirm
        client.execute_method("stock.picking", "action_confirm", [picking_id])

        # Set done quantities
        pick = client.search_read("stock.picking", [("id", "=", picking_id)], fields=["move_ids"])[0]
        if pick.get("move_ids"):
            moves = client.search_read("stock.move", [("id", "in", pick["move_ids"])], fields=["id", "product_uom_qty"])
            for m in moves:
                client.write_record("stock.move", [m["id"]], {"quantity": m["product_uom_qty"]})

        # Validate
        client.execute_method("stock.picking", "button_validate", [picking_id])
        logger.info(f"✅ Fallback: Created + validated receipt {picking_id} for +{diff} units")

    # Re-check the actual stock level
    updated_products = client.search_read(
        "product.product", [("id", "=", product_id)],
        fields=["name", "qty_available"], limit=1,
    )
    final_qty = updated_products[0].get("qty_available", 0) if updated_products else "unknown"

    return {
        "success": True,
        "message": f"Stock for '{product['name']}' updated: {old_qty} → {final_qty}",
        "product_id": product_id,
        "product_name": product["name"],
        "previous_quantity": old_qty,
        "new_quantity": final_qty,
    }
