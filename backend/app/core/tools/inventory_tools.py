"""
Inventory MCP Tool Definitions & Executor
Covers: Stock levels, Warehouses, Transfers, Products
Odoo models: stock.quant, stock.picking, stock.move, product.product,
             stock.warehouse, stock.location, stock.picking.type

IMPORTANT:  Odoo v19 saas-19.2 - stock.move has NO 'name' field. Use 'reference'.
            Product types: consu=Goods, service=Service, combo=Combo.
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
                        "description": "Filter by state: draft, waiting, confirmed, assigned, done, cancel"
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
                "Get inventory statistics: total products, total stock value, "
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
                "Use when the user wants to create a new receipt or delivery."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "type": {
                        "type": "string",
                        "description": "Transfer type: 'incoming' (receipt) or 'outgoing' (delivery)"
                    },
                    "partner_id": {
                        "type": "integer",
                        "description": "Contact/partner ID"
                    },
                    "origin": {
                        "type": "string",
                        "description": "Source document reference"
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
]


_PICKING_FIELDS = [
    'name', 'partner_id', 'picking_type_id', 'scheduled_date', 'date_done',
    'state', 'origin', 'move_ids', 'location_id', 'location_dest_id',
    'priority', 'user_id', 'note', 'move_type',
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


def _m2o(val):
    if isinstance(val, (list, tuple)) and len(val) == 2:
        return val[1]
    return val if val else None


def _m2o_id(val):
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


async def execute_inventory_tool(tool_name, arguments, client, **kwargs):
    """Execute any Inventory tool. Called by the central dispatcher."""
    logger.info("execute_inventory_tool: %s | args=%s", tool_name, json.dumps(arguments, default=str))

    if not client:
        logger.error("%s: Odoo client is None", tool_name)
        return {"error": "Odoo not connected"}

    try:
        if tool_name == "inventory_get_stock_levels":
            return await _get_stock_levels(arguments, client)
        elif tool_name == "inventory_get_transfers":
            return await _get_transfers(arguments, client)
        elif tool_name == "inventory_get_warehouses":
            return await _get_warehouses(client)
        elif tool_name == "inventory_get_stats":
            return await _get_stats(client)
        elif tool_name == "inventory_get_products":
            return await _get_products(arguments, client)
        elif tool_name == "inventory_create_transfer":
            return await _create_transfer(arguments, client)
        elif tool_name == "inventory_validate_transfer":
            return await _validate_transfer(arguments, client)
        elif tool_name == "inventory_create_product":
            return await _create_product(arguments, client)
        else:
            return {"error": "Unknown inventory tool: " + tool_name}
    except Exception as exc:
        import traceback
        logger.error("%s exception: %s\n%s", tool_name, exc, traceback.format_exc())
        return {"error": str(exc)}


async def _get_stock_levels(args, client):
    domain = []
    limit = min(args.get("limit", 10), 50)

    if args.get("search"):
        prods = client.search_read(
            "product.product",
            [("name", "ilike", args["search"])],
            fields=["id"],
            limit=100,
        )
        prod_ids = [p["id"] for p in prods]
        if not prod_ids:
            return {"quants": [], "total": 0, "message": "No products matching '%s'" % args["search"]}
        domain.append(("product_id", "in", prod_ids))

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

    logger.info("stock_levels: %d quants of %d total", len(result), total)
    return {"quants": result, "total": total}


async def _get_transfers(args, client):
    domain = []
    limit = min(args.get("limit", 10), 50)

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
    type_label = {'incoming': 'receipts', 'outgoing': 'deliveries', 'internal': 'internal transfers'}.get(type_code, 'transfers')
    logger.info("transfers: %d %s of %d total", len(result), type_label, total)
    return {"transfers": result, "total": total, "type": type_code or "all"}


async def _get_warehouses(client):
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

    locations = client.search_read(
        "stock.location", [("usage", "in", ["internal", "transit"])],
        fields=["name", "complete_name", "usage"],
        order="complete_name asc",
    )
    loc_list = [
        {"id": loc["id"], "name": loc.get("complete_name") or loc.get("name"), "usage": loc.get("usage")}
        for loc in locations
    ]

    logger.info("warehouses: %d warehouses, %d locations", len(result), len(loc_list))
    return {"warehouses": result, "locations": loc_list}


async def _get_stats(client):
    total_products = client.search_count("product.product", [("active", "=", True)])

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

    total_warehouses = client.search_count("stock.warehouse", [])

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
    logger.info("stats: %s", json.dumps(stats))
    return stats


async def _get_products(args, client):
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
    logger.info("products: %d of %d total", len(result), total)
    return {"products": result, "total": total}


async def _create_transfer(args, client):
    transfer_type = args.get("type", "incoming")
    products = args.get("products", [])

    if not products:
        return {"error": "At least one product is required"}

    pick_types = client.search_read(
        "stock.picking.type",
        [("code", "=", transfer_type)],
        fields=["id", "name", "default_location_src_id", "default_location_dest_id"],
    )
    if not pick_types:
        return {"error": "No picking type found for code '%s'" % transfer_type}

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

    picking_id = client.execute_method("stock.picking", "create", [vals])
    if isinstance(picking_id, list):
        picking_id = picking_id[0]

    for prod in products:
        move_vals = {
            "picking_id": picking_id,
            "product_id": prod["product_id"],
            "product_uom_qty": prod.get("quantity", 1),
            "location_id": vals["location_id"],
            "location_dest_id": vals["location_dest_id"],
        }
        client.execute_method("stock.move", "create", [move_vals])

    created = client.search_read(
        "stock.picking", [("id", "=", picking_id)], fields=_PICKING_FIELDS
    )
    result = _format_picking(created[0]) if created else {"id": picking_id}

    type_label = "Receipt" if transfer_type == "incoming" else "Delivery Order"
    logger.info("Created %s: id=%d", type_label, picking_id)
    return {"message": "%s created successfully" % type_label, "transfer": result}


async def _validate_transfer(args, client):
    picking_id = args.get("picking_id")
    if not picking_id:
        return {"error": "picking_id is required"}

    picks = client.search_read(
        "stock.picking", [("id", "=", picking_id)],
        fields=["state", "name", "move_ids"],
    )
    if not picks:
        return {"error": "Transfer %d not found" % picking_id}

    pick = picks[0]
    if pick["state"] == "done":
        return {"message": "%s is already done" % pick["name"]}
    if pick["state"] == "cancel":
        return {"error": "%s is cancelled and cannot be validated" % pick["name"]}

    if pick["state"] == "draft":
        client.execute_method("stock.picking", "action_confirm", [picking_id])

    if pick.get("move_ids"):
        moves = client.search_read(
            "stock.move", [("id", "in", pick["move_ids"])],
            fields=["id", "product_uom_qty"],
        )
        for m in moves:
            client.execute_method(
                "stock.move", "write", [m["id"]], {"quantity": m["product_uom_qty"]}
            )

    client.execute_method("stock.picking", "button_validate", [picking_id])

    updated = client.search_read(
        "stock.picking", [("id", "=", picking_id)], fields=_PICKING_FIELDS,
    )
    result = _format_picking(updated[0]) if updated else {"id": picking_id}

    logger.info("Validated transfer: %s", pick["name"])
    return {"message": "%s validated successfully" % pick["name"], "transfer": result}


async def _create_product(args, client):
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

    created = client.search_read(
        "product.product", [("id", "=", product_id)], fields=_PRODUCT_FIELDS,
    )
    result = _format_product(created[0]) if created else {"id": product_id}

    logger.info("Created product: %s (id=%d)", name, product_id)
    return {"message": "Product '%s' created successfully" % name, "product": result}
