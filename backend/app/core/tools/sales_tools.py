"""
Sales MCP Tool Definitions & Executor
Covers: Sales Orders, Quotations, Products, Customers, Sales Stats
Odoo models: sale.order, sale.order.line, product.product, res.partner

IMPORTANT:  Odoo v19 saas-19.2 — product types: consu=Goods, service=Service, combo=Combo.
            Sale order states: draft (Quotation), sent, sale (Confirmed), done (Locked), cancel.
"""

import json
import logging
import sys

logger = logging.getLogger("agent.tools.sales")
if not logger.handlers:
    _h = logging.StreamHandler(sys.stderr)
    _h.setFormatter(logging.Formatter("[%(asctime)s] [SALES-TOOL] %(levelname)s  %(message)s", datefmt="%H:%M:%S"))
    logger.addHandler(_h)
    logger.propagate = False


# ─── Field Lists ──────────────────────────────────────────────────────────────

_ORDER_FIELDS = [
    'name', 'partner_id', 'user_id', 'date_order', 'validity_date',
    'amount_untaxed', 'amount_tax', 'amount_total', 'state',
    'pricelist_id', 'payment_term_id', 'note', 'create_date',
    'order_line', 'currency_id',
]

_ORDER_LINE_FIELDS = [
    'name', 'product_id', 'product_uom_qty', 'price_unit',
    'price_subtotal', 'price_total', 'tax_id', 'discount',
    'product_uom', 'order_id',
]

_PRODUCT_FIELDS = [
    'name', 'default_code', 'list_price', 'standard_price',
    'type', 'categ_id', 'barcode', 'description_sale',
    'uom_id', 'active', 'sale_ok', 'purchase_ok',
    'qty_available', 'virtual_available',
]

_STATE_LABELS = {
    'draft': 'Quotation', 'sent': 'Quotation Sent',
    'sale': 'Sales Order', 'done': 'Locked', 'cancel': 'Cancelled',
}

_TYPE_LABELS = {'consu': 'Goods', 'service': 'Service', 'combo': 'Combo'}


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
                        "description": "Search term to filter by order name or customer name"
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
            "name": "sales_get_order_detail",
            "description": (
                "Get detailed info for a specific sales order including all order lines. "
                "Use when the user asks about a specific order's products/items."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "order_id": {
                        "type": "integer",
                        "description": "The ID of the sales order"
                    }
                },
                "required": ["order_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "sales_get_products",
            "description": (
                "Get products from the Odoo catalog. "
                "Use when the user asks about products, items, pricing, or the product catalog."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Search by product name or internal reference/SKU"
                    },
                    "sale_ok": {
                        "type": "boolean",
                        "description": "Filter to only products that can be sold (default true)",
                        "default": True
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
            "name": "sales_get_customers",
            "description": (
                "Get customers (partners) who have sales orders. "
                "Use when the user asks about sales customers, buyers, or client list."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "search": {
                        "type": "string",
                        "description": "Search by customer name or email"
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
                "Get sales statistics: total orders, total revenue, quotation count, "
                "confirmed order count, top customers, top products by revenue."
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
                "Use when the user wants to create a new sale or quotation. "
                "Requires at least a customer (partner_id) and products."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "partner_id": {
                        "type": "integer",
                        "description": "Customer ID (res.partner). Use sales_get_customers to find it."
                    },
                    "products": {
                        "type": "array",
                        "description": "List of products to add: [{product_id, quantity, price_unit (optional)}]",
                        "items": {
                            "type": "object",
                            "properties": {
                                "product_id": {"type": "integer", "description": "Product ID"},
                                "quantity": {"type": "number", "description": "Quantity (default 1)"},
                                "price_unit": {"type": "number", "description": "Unit price (optional, uses product default)"}
                            },
                            "required": ["product_id"]
                        }
                    },
                    "note": {
                        "type": "string",
                        "description": "Internal note / terms and conditions"
                    }
                },
                "required": ["partner_id", "products"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "sales_confirm_order",
            "description": (
                "Confirm a draft quotation, turning it into a confirmed sales order. "
                "Use when the user wants to confirm or approve a quotation."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "order_id": {
                        "type": "integer",
                        "description": "The ID of the sales order/quotation to confirm"
                    }
                },
                "required": ["order_id"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "sales_cancel_order",
            "description": (
                "Cancel a sales order or quotation. "
                "Use when the user wants to cancel an order."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "order_id": {
                        "type": "integer",
                        "description": "The ID of the sales order to cancel"
                    }
                },
                "required": ["order_id"]
            }
        }
    },
]


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _m2o(val):
    """Format many2one: [id, name] → 'name'"""
    if isinstance(val, (list, tuple)) and len(val) == 2:
        return val[1]
    return val if val else None


def _m2o_id(val):
    """Extract ID from many2one: [id, name] → id"""
    if isinstance(val, (list, tuple)) and len(val) >= 1:
        return val[0]
    return val if val else None


def _format_order(o):
    return {
        "id": o["id"],
        "name": o.get("name"),
        "customer": _m2o(o.get("partner_id")),
        "customer_id": _m2o_id(o.get("partner_id")),
        "salesperson": _m2o(o.get("user_id")),
        "date_order": str(o.get("date_order") or ""),
        "amount_untaxed": o.get("amount_untaxed", 0),
        "amount_tax": o.get("amount_tax", 0),
        "amount_total": o.get("amount_total", 0),
        "state": o.get("state"),
        "state_label": _STATE_LABELS.get(o.get("state"), o.get("state")),
        "currency": _m2o(o.get("currency_id")),
        "line_count": len(o.get("order_line") or []),
    }


def _format_product(p):
    return {
        "id": p["id"],
        "name": p.get("name"),
        "default_code": p.get("default_code") or "",
        "list_price": p.get("list_price", 0),
        "standard_price": p.get("standard_price", 0),
        "type": p.get("type"),
        "type_label": _TYPE_LABELS.get(p.get("type"), p.get("type")),
        "category": _m2o(p.get("categ_id")),
        "uom": _m2o(p.get("uom_id")),
        "qty_available": p.get("qty_available", 0),
    }


def _format_line(l):
    return {
        "id": l["id"],
        "product": _m2o(l.get("product_id")),
        "product_id": _m2o_id(l.get("product_id")),
        "description": l.get("name", ""),
        "quantity": l.get("product_uom_qty", 0),
        "unit_price": l.get("price_unit", 0),
        "discount": l.get("discount", 0),
        "subtotal": l.get("price_subtotal", 0),
        "total": l.get("price_total", 0),
        "uom": _m2o(l.get("product_uom")),
    }


# ─── Executor ─────────────────────────────────────────────────────────────────

def _get_all_clients_for_tools(primary_client):
    from app.services.multi_client import get_all_clients
    clients = get_all_clients()
    return clients if clients else ([primary_client] if primary_client else [])


async def execute_sales_tool(tool_name: str, arguments: dict, client, **kwargs) -> dict:
    """Execute any Sales tool. Called by the central dispatcher."""
    logger.info(f"▶ execute_sales_tool: {tool_name} | args={json.dumps(arguments, default=str)}")

    # Read tools aggregate from all clients
    read_tools = {"sales_get_orders", "sales_get_order_detail", "sales_get_products",
                  "sales_get_customers", "sales_get_stats"}
    if tool_name in read_tools:
        all_clients = _get_all_clients_for_tools(client)
        if not all_clients:
            return {"error": "Odoo not connected"}
        try:
            if tool_name == "sales_get_orders":
                return await _multi_sales_aggregate(tool_name, arguments, all_clients,
                    _sales_get_orders, "orders")
            elif tool_name == "sales_get_order_detail":
                # Order detail needs to try each client until found
                return await _multi_sales_find(arguments, all_clients, _sales_get_order_detail)
            elif tool_name == "sales_get_products":
                return await _multi_sales_aggregate(tool_name, arguments, all_clients,
                    _sales_get_products, "products")
            elif tool_name == "sales_get_customers":
                return await _multi_sales_aggregate(tool_name, arguments, all_clients,
                    _sales_get_customers, "customers")
            elif tool_name == "sales_get_stats":
                return await _multi_sales_get_stats(all_clients)
        except Exception as e:
            import traceback
            logger.error(f"❌ {tool_name} exception: {e}\n{traceback.format_exc()}")
            return {"error": str(e)}

    # Write tools use single client
    if not client:
        logger.error(f"❌ {tool_name}: Odoo client is None — not connected")
        return {"error": "Odoo not connected"}

    try:
        if tool_name == "sales_create_order":
            return await _sales_create_order(arguments, client)
        elif tool_name == "sales_confirm_order":
            return await _sales_confirm_order(arguments, client)
        elif tool_name == "sales_cancel_order":
            return await _sales_cancel_order(arguments, client)
        else:
            return {"error": f"Unknown sales tool: {tool_name}"}

    except Exception as e:
        import traceback
        logger.error(f"❌ {tool_name} exception: {e}\n{traceback.format_exc()}")
        return {"error": str(e)}


async def _multi_sales_aggregate(tool_name, args, clients, handler, key):
    """Aggregate list results from all clients."""
    all_items = []
    total = 0
    for client in clients:
        try:
            r = await handler(args, client)
            all_items.extend(r.get(key, []))
            total += r.get("total", 0)
        except Exception as e:
            logger.warning(f"{tool_name} skipping client: {e}")
    return {key: all_items, "total": total, "returned": len(all_items)}


async def _multi_sales_find(args, clients, handler):
    """Try each client until one returns a result (for single-record lookups)."""
    for client in clients:
        try:
            r = await handler(args, client)
            if not r.get("error"):
                return r
        except Exception:
            pass
    return {"error": "Order not found in any connected Odoo account"}


async def _multi_sales_get_stats(clients):
    """Aggregate sales stats across all clients."""
    merged = {"total_orders": 0, "quotations": 0, "confirmed_orders": 0, "done_orders": 0,
              "cancelled_orders": 0, "total_revenue": 0, "quotation_pipeline": 0,
              "conversion_rate": 0, "total_products": 0, "top_customers": [], "top_products": []}
    for client in clients:
        try:
            r = await _sales_get_stats(client)
            for k in ["total_orders", "quotations", "confirmed_orders", "done_orders",
                      "cancelled_orders", "total_revenue", "quotation_pipeline", "total_products"]:
                merged[k] += r.get(k, 0)
            merged["top_customers"].extend(r.get("top_customers", []))
            merged["top_products"].extend(r.get("top_products", []))
        except Exception as e:
            logger.warning("sales_get_stats skipping client: %s", e)
    # Recalculate conversion
    if merged["total_orders"] > 0:
        merged["conversion_rate"] = round(
            (merged["confirmed_orders"] + merged["done_orders"]) / merged["total_orders"] * 100, 1)
    # Sort and limit top lists
    merged["top_customers"] = sorted(merged["top_customers"], key=lambda x: x.get("revenue", 0), reverse=True)[:5]
    merged["top_products"] = sorted(merged["top_products"], key=lambda x: x.get("revenue", 0), reverse=True)[:5]
    return merged


# ─── Individual Handlers ──────────────────────────────────────────────────────

async def _sales_get_orders(args: dict, client) -> dict:
    """Get sales orders / quotations with optional filters."""
    domain = []
    limit = min(args.get("limit", 10), 50)

    if args.get("search"):
        domain = ['|',
                  ('name', 'ilike', args['search']),
                  ('partner_id.name', 'ilike', args['search'])]
    if args.get("state"):
        domain.append(('state', '=', args['state']))

    total = client.search_count('sale.order', domain)
    orders = client.search_read(
        'sale.order', domain,
        fields=_ORDER_FIELDS, limit=limit,
        order='create_date DESC'
    )

    result = [_format_order(o) for o in orders]
    logger.info(f"✅ sales_get_orders: {len(result)}/{total}")
    return {"orders": result, "total": total, "returned": len(result)}


async def _sales_get_order_detail(args: dict, client) -> dict:
    """Get a single order with its line items."""
    order_id = args.get("order_id")
    if not order_id:
        return {"error": "order_id is required"}

    orders = client.search_read(
        'sale.order', [('id', '=', order_id)],
        fields=_ORDER_FIELDS, limit=1
    )
    if not orders:
        return {"error": f"Order {order_id} not found"}

    order = _format_order(orders[0])

    # Fetch lines
    line_ids = orders[0].get('order_line', [])
    lines = []
    if line_ids:
        raw_lines = client.search_read(
            'sale.order.line', [('id', 'in', line_ids)],
            fields=_ORDER_LINE_FIELDS
        )
        lines = [_format_line(l) for l in raw_lines]

    order['lines'] = lines
    logger.info(f"✅ sales_get_order_detail: {order['name']} with {len(lines)} lines")
    return {"order": order}


async def _sales_get_products(args: dict, client) -> dict:
    """Get products from the catalog."""
    domain = [('active', '=', True)]
    limit = min(args.get("limit", 10), 50)

    if args.get("sale_ok", True):
        domain.append(('sale_ok', '=', True))

    if args.get("search"):
        domain = ['|',
                  ('name', 'ilike', args['search']),
                  ('default_code', 'ilike', args['search'])] + domain

    total = client.search_count('product.product', domain)
    products = client.search_read(
        'product.product', domain,
        fields=_PRODUCT_FIELDS, limit=limit,
        order='name ASC'
    )

    # Remove binary image fields for LLM context
    for p in products:
        p.pop('image_128', None)
        p.pop('image_256', None)

    result = [_format_product(p) for p in products]
    logger.info(f"✅ sales_get_products: {len(result)}/{total}")
    return {"products": result, "total": total, "returned": len(result)}


async def _sales_get_customers(args: dict, client) -> dict:
    """Get customers (partners with customer_rank > 0 or who have orders)."""
    domain = [('customer_rank', '>', 0)]
    limit = min(args.get("limit", 10), 50)

    if args.get("search"):
        domain = ['|',
                  ('name', 'ilike', args['search']),
                  ('email', 'ilike', args['search'])] + domain

    total = client.search_count('res.partner', domain)
    customers = client.search_read(
        'res.partner', domain,
        fields=['name', 'email', 'phone', 'city', 'country_id',
                'is_company', 'customer_rank'],
        limit=limit, order='name ASC'
    )

    result = []
    for c in customers:
        result.append({
            "id": c["id"],
            "name": c.get("name"),
            "email": c.get("email") or "",
            "phone": c.get("phone") or "",
            "city": c.get("city") or "",
            "country": _m2o(c.get("country_id")),
            "is_company": c.get("is_company", False),
        })

    logger.info(f"✅ sales_get_customers: {len(result)}/{total}")
    return {"customers": result, "total": total, "returned": len(result)}


async def _sales_get_stats(client) -> dict:
    """Get sales statistics overview."""
    # Order counts by state
    total_orders = client.search_count('sale.order', [])
    quotations = client.search_count('sale.order', [('state', '=', 'draft')])
    confirmed = client.search_count('sale.order', [('state', '=', 'sale')])
    done = client.search_count('sale.order', [('state', '=', 'done')])
    cancelled = client.search_count('sale.order', [('state', '=', 'cancel')])

    # Revenue from confirmed + done orders
    confirmed_orders = client.search_read(
        'sale.order', [('state', 'in', ['sale', 'done'])],
        fields=['amount_total', 'partner_id'], limit=500
    )
    total_revenue = sum(o.get('amount_total', 0) for o in confirmed_orders)

    # Revenue from quotations (potential)
    draft_orders = client.search_read(
        'sale.order', [('state', '=', 'draft')],
        fields=['amount_total'], limit=500
    )
    quotation_revenue = sum(o.get('amount_total', 0) for o in draft_orders)

    # Top customers by revenue
    customer_revenue = {}
    for o in confirmed_orders:
        cust = _m2o(o.get('partner_id')) or 'Unknown'
        customer_revenue[cust] = customer_revenue.get(cust, 0) + o.get('amount_total', 0)
    top_customers = sorted(
        [{"name": k, "revenue": round(v, 2)} for k, v in customer_revenue.items()],
        key=lambda x: x["revenue"], reverse=True
    )[:5]

    # Top products by quantity sold (from confirmed order lines)
    confirmed_ids = [o['id'] for o in confirmed_orders if o.get('id')]
    top_products = []
    if confirmed_ids:
        lines = client.search_read(
            'sale.order.line',
            [('order_id', 'in', confirmed_ids)],
            fields=['product_id', 'product_uom_qty', 'price_subtotal'],
            limit=500
        )
        product_stats = {}
        for l in lines:
            prod_name = _m2o(l.get('product_id')) or 'Unknown'
            if prod_name not in product_stats:
                product_stats[prod_name] = {"qty": 0, "revenue": 0}
            product_stats[prod_name]["qty"] += l.get('product_uom_qty', 0)
            product_stats[prod_name]["revenue"] += l.get('price_subtotal', 0)
        top_products = sorted(
            [{"name": k, "qty_sold": v["qty"], "revenue": round(v["revenue"], 2)}
             for k, v in product_stats.items()],
            key=lambda x: x["revenue"], reverse=True
        )[:5]

    # Total products
    total_products = client.search_count('product.product', [('active', '=', True), ('sale_ok', '=', True)])

    # Conversion rate: quotation → confirmed
    conversion = round((confirmed + done) / total_orders * 100, 1) if total_orders > 0 else 0

    stats = {
        "total_orders": total_orders,
        "quotations": quotations,
        "confirmed_orders": confirmed,
        "done_orders": done,
        "cancelled_orders": cancelled,
        "total_revenue": round(total_revenue, 2),
        "quotation_pipeline": round(quotation_revenue, 2),
        "conversion_rate": conversion,
        "total_products": total_products,
        "top_customers": top_customers,
        "top_products": top_products,
    }
    logger.info(f"✅ sales_get_stats: {json.dumps(stats, default=str)[:300]}")
    return stats


async def _sales_create_order(args: dict, client) -> dict:
    """Create a new sales order/quotation."""
    partner_id = args.get("partner_id")
    products = args.get("products", [])

    if not partner_id:
        return {"error": "partner_id (customer ID) is required. Use sales_get_customers to find it."}
    if not products:
        return {"error": "At least one product is required. Use sales_get_products to find product IDs."}

    # Create the order header
    order_vals = {"partner_id": partner_id}
    if args.get("note"):
        order_vals["note"] = args["note"]

    order_id = client.execute_method("sale.order", "create", [order_vals])
    if isinstance(order_id, list):
        order_id = order_id[0]

    logger.info(f"➕ Created sale.order id={order_id}")

    # Add order lines
    for prod in products:
        line_vals = {
            "order_id": order_id,
            "product_id": prod["product_id"],
            "product_uom_qty": prod.get("quantity", 1),
        }
        if prod.get("price_unit") is not None:
            line_vals["price_unit"] = prod["price_unit"]

        client.execute_method("sale.order.line", "create", [line_vals])

    # Read back the created order
    created = client.search_read(
        'sale.order', [('id', '=', order_id)],
        fields=_ORDER_FIELDS, limit=1
    )
    result = _format_order(created[0]) if created else {"id": order_id}

    # Read lines
    if created and created[0].get('order_line'):
        raw_lines = client.search_read(
            'sale.order.line', [('id', 'in', created[0]['order_line'])],
            fields=_ORDER_LINE_FIELDS
        )
        result['lines'] = [_format_line(l) for l in raw_lines]

    logger.info(f"✅ Created quotation: {result.get('name', order_id)}")
    return {
        "success": True,
        "message": f"Quotation {result.get('name', '')} created successfully",
        "order": result,
    }


async def _sales_confirm_order(args: dict, client) -> dict:
    """Confirm a draft quotation → Sales Order."""
    order_id = args.get("order_id")
    if not order_id:
        return {"error": "order_id is required"}

    # Read current state
    orders = client.search_read(
        'sale.order', [('id', '=', order_id)],
        fields=['name', 'state'], limit=1
    )
    if not orders:
        return {"error": f"Order {order_id} not found"}

    order = orders[0]
    if order['state'] == 'sale':
        return {"message": f"{order['name']} is already confirmed"}
    if order['state'] == 'done':
        return {"message": f"{order['name']} is already locked/done"}
    if order['state'] == 'cancel':
        return {"error": f"{order['name']} is cancelled and cannot be confirmed"}

    # Confirm
    client.execute_method("sale.order", "action_confirm", [order_id])

    # Read back
    updated = client.search_read(
        'sale.order', [('id', '=', order_id)],
        fields=_ORDER_FIELDS, limit=1
    )
    result = _format_order(updated[0]) if updated else {"id": order_id}

    logger.info(f"✅ Confirmed order: {order['name']}")
    return {
        "success": True,
        "message": f"{order['name']} confirmed successfully — now a Sales Order",
        "order": result,
    }


async def _sales_cancel_order(args: dict, client) -> dict:
    """Cancel a sales order."""
    order_id = args.get("order_id")
    if not order_id:
        return {"error": "order_id is required"}

    orders = client.search_read(
        'sale.order', [('id', '=', order_id)],
        fields=['name', 'state'], limit=1
    )
    if not orders:
        return {"error": f"Order {order_id} not found"}

    order = orders[0]
    if order['state'] == 'cancel':
        return {"message": f"{order['name']} is already cancelled"}
    if order['state'] == 'done':
        return {"error": f"{order['name']} is locked/done and cannot be cancelled"}

    # Cancel
    client.execute_method("sale.order", "action_cancel", [order_id])

    # Read back
    updated = client.search_read(
        'sale.order', [('id', '=', order_id)],
        fields=_ORDER_FIELDS, limit=1
    )
    result = _format_order(updated[0]) if updated else {"id": order_id}

    logger.info(f"✅ Cancelled order: {order['name']}")
    return {
        "success": True,
        "message": f"{order['name']} has been cancelled",
        "order": result,
    }
