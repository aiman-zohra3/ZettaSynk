"""Sales API Endpoints - Direct Odoo Sales Access"""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, List, Any
import logging

from app.services.odoo_service import get_odoo_service
from app.services.cache import get_cache, set_cache, invalidate_module

router = APIRouter()
logger = logging.getLogger(__name__)

# ─── Field definitions ────────────────────────────────────────────────────────
ORDER_FIELDS = [
    'name', 'partner_id', 'user_id', 'date_order', 'validity_date',
    'amount_untaxed', 'amount_tax', 'amount_total', 'state',
    'pricelist_id', 'payment_term_id', 'note', 'create_date', 'write_date',
    'order_line', 'currency_id',
]

ORDER_LINE_FIELDS = [
    'name', 'product_id', 'product_uom_qty', 'price_unit',
    'price_subtotal', 'price_total', 'tax_id', 'discount',
    'product_uom', 'order_id',
]

PRODUCT_FIELDS = [
    'name', 'default_code', 'list_price', 'standard_price',
    'type', 'categ_id', 'barcode', 'description_sale',
    'uom_id', 'active', 'sale_ok', 'purchase_ok',
    'qty_available', 'virtual_available', 'image_128', 'image_256',
]

PRICELIST_FIELDS = [
    'name', 'currency_id', 'active', 'item_ids',
]

PRICELIST_ITEM_FIELDS = [
    'pricelist_id', 'product_tmpl_id', 'product_id',
    'min_quantity', 'fixed_price', 'percent_price',
    'compute_price', 'applied_on', 'date_start', 'date_end',
]


# ─── Request models ──────────────────────────────────────────────────────────

class OrderLineInput(BaseModel):
    product_id: int
    product_uom_qty: float = 1
    price_unit: Optional[float] = None
    discount: Optional[float] = 0
    name: Optional[str] = None


class OrderCreateRequest(BaseModel):
    partner_id: int
    order_lines: List[OrderLineInput]
    pricelist_id: Optional[int] = None
    payment_term_id: Optional[int] = None
    validity_date: Optional[str] = None
    note: Optional[str] = None


class OrderUpdateRequest(BaseModel):
    partner_id: Optional[int] = None
    pricelist_id: Optional[int] = None
    payment_term_id: Optional[int] = None
    validity_date: Optional[str] = None
    note: Optional[str] = None


class OrderLineAddRequest(BaseModel):
    product_id: int
    product_uom_qty: float = 1
    price_unit: Optional[float] = None
    discount: Optional[float] = 0


class ProductCreateRequest(BaseModel):
    name: str
    list_price: float = 0
    standard_price: Optional[float] = 0
    type: Optional[str] = 'consu'          # consu, service, combo
    default_code: Optional[str] = None
    barcode: Optional[str] = None
    description_sale: Optional[str] = None
    sale_ok: Optional[bool] = True
    purchase_ok: Optional[bool] = True
    categ_id: Optional[int] = None
    image_1920: Optional[str] = None       # base64-encoded image


class ProductUpdateRequest(BaseModel):
    name: Optional[str] = None
    list_price: Optional[float] = None
    standard_price: Optional[float] = None
    default_code: Optional[str] = None
    barcode: Optional[str] = None
    description_sale: Optional[str] = None
    sale_ok: Optional[bool] = None
    purchase_ok: Optional[bool] = None
    categ_id: Optional[int] = None
    image_1920: Optional[str] = None       # base64-encoded image


class PricelistCreateRequest(BaseModel):
    name: str
    currency_id: Optional[int] = None


class PricelistUpdateRequest(BaseModel):
    name: Optional[str] = None
    currency_id: Optional[int] = None


class PricelistItemCreateRequest(BaseModel):
    pricelist_id: int
    applied_on: str = '3_global'   # '3_global','2_product_category','1_product','0_product_variant'
    product_tmpl_id: Optional[int] = None
    product_id: Optional[int] = None
    min_quantity: float = 0
    compute_price: str = 'fixed'   # 'fixed','percentage','formula'
    fixed_price: Optional[float] = 0
    percent_price: Optional[float] = 0
    date_start: Optional[str] = None
    date_end: Optional[str] = None


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _get_client():
    odoo = get_odoo_service()
    if odoo and odoo.client:
        return odoo.client
    try:
        from app.services.odoo_connections import get_active_clients
        clients = get_active_clients()
        if clients:
            if odoo: odoo.client = clients[0]
            return clients[0]
    except Exception:
        pass
    raise HTTPException(status_code=503, detail="No Odoo connection available. Add one via Admin → Connectors.")


def _get_all_clients():
    from app.services.multi_client import get_all_clients_or_raise
    return get_all_clients_or_raise()


# ═══════════════════════════════════════════════════════════════════════════════
#  ORDERS / QUOTATIONS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/orders")
def get_orders(
    search: Optional[str] = Query(None),
    state: Optional[str] = Query(None, description="draft,sent,sale,done,cancel"),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List sale orders / quotations — aggregated across all connections."""
    cache_key = f"zettasynk:sales:orders:{search}:{state}:{offset}:{limit}"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    try:
        all_clients = _get_all_clients()
        domain = []
        if search:
            domain = ['|', ('name', 'ilike', search), ('partner_id.name', 'ilike', search)]
        if state:
            domain.append(('state', '=', state))

        all_orders = []
        total = 0
        for client in all_clients:
            try:
                orders = client.search_read(
                    'sale.order', domain,
                    fields=ORDER_FIELDS, limit=limit, offset=offset,
                    order='create_date DESC'
                )
                count = client.search_count('sale.order', domain)
                all_orders.extend(orders)
                total += count
            except Exception as e:
                logger.warning("Orders fetch skipping client: %s", e)
        result = {"orders": all_orders, "total": total, "returned": len(all_orders)}
        set_cache(cache_key, result, ttl=300)
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching orders: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/orders/{order_id}")
def get_order(order_id: int):
    """Get a single sale order with its lines"""
    try:
        client = _get_client()
        order = client.search_read(
            'sale.order', [('id', '=', order_id)],
            fields=ORDER_FIELDS, limit=1
        )
        if not order:
            raise HTTPException(status_code=404, detail=f"Order {order_id} not found")
        order = order[0]

        # Fetch order lines
        line_ids = order.get('order_line', [])
        lines = []
        if line_ids:
            lines = client.search_read(
                'sale.order.line', [('id', 'in', line_ids)],
                fields=ORDER_LINE_FIELDS
            )
        order['lines'] = lines
        return order
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching order {order_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/orders")
def create_order(req: OrderCreateRequest):
    """Create a new quotation / sale order"""
    try:
        client = _get_client()

        # Build order lines as Odoo one2many commands: [(0, 0, vals), ...]
        line_commands = []
        for line in req.order_lines:
            vals = {
                'product_id': line.product_id,
                'product_uom_qty': line.product_uom_qty,
                'discount': line.discount or 0,
            }
            if line.price_unit is not None:
                vals['price_unit'] = line.price_unit
            if line.name:
                vals['name'] = line.name
            line_commands.append((0, 0, vals))

        order_vals = {
            'partner_id': req.partner_id,
            'order_line': line_commands,
        }
        if req.pricelist_id:
            order_vals['pricelist_id'] = req.pricelist_id
        if req.payment_term_id:
            order_vals['payment_term_id'] = req.payment_term_id
        if req.validity_date:
            order_vals['validity_date'] = req.validity_date
        if req.note:
            order_vals['note'] = req.note

        new_id = client.create_record('sale.order', order_vals)

        # Read back
        created = client.search_read(
            'sale.order', [('id', '=', new_id)],
            fields=ORDER_FIELDS, limit=1
        )
        invalidate_module("sales")
        return {"success": True, "order_id": new_id, "order": created[0] if created else {"id": new_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating order: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/orders/{order_id}")
def update_order(order_id: int, req: OrderUpdateRequest):
    """Update an existing quotation header"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")

        client.write_record('sale.order', [order_id], vals)
        updated = client.search_read(
            'sale.order', [('id', '=', order_id)], fields=ORDER_FIELDS, limit=1
        )
        invalidate_module("sales")
        return {"success": True, "order": updated[0] if updated else {"id": order_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating order {order_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/orders/{order_id}")
def delete_order(order_id: int):
    """Delete a quotation (must be in draft state)"""
    try:
        client = _get_client()
        existing = client.search_read(
            'sale.order', [('id', '=', order_id)],
            fields=['name', 'state'], limit=1
        )
        if not existing:
            raise HTTPException(status_code=404, detail=f"Order {order_id} not found")
        if existing[0].get('state') not in ('draft', 'cancel'):
            raise HTTPException(status_code=400, detail="Only draft or cancelled orders can be deleted")

        client.unlink_record('sale.order', [order_id])
        invalidate_module("sales")
        return {"success": True, "message": f"Order {existing[0]['name']} deleted"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting order {order_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/orders/{order_id}/lines")
def get_order_lines(order_id: int):
    """Get order lines for a sale order"""
    try:
        client = _get_client()
        lines = client.search_read(
            'sale.order.line', [('order_id', '=', order_id)],
            fields=ORDER_LINE_FIELDS
        )
        return {"lines": lines, "total": len(lines)}
    except Exception as e:
        logger.error(f"Error fetching lines for order {order_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/orders/{order_id}/lines")
def add_order_line(order_id: int, req: OrderLineAddRequest):
    """Add a line to an existing order"""
    try:
        client = _get_client()
        vals = {
            'order_id': order_id,
            'product_id': req.product_id,
            'product_uom_qty': req.product_uom_qty,
            'discount': req.discount or 0,
        }
        if req.price_unit is not None:
            vals['price_unit'] = req.price_unit

        line_id = client.create_record('sale.order.line', vals)
        created = client.search_read(
            'sale.order.line', [('id', '=', line_id)],
            fields=ORDER_LINE_FIELDS, limit=1
        )
        return {"success": True, "line_id": line_id, "line": created[0] if created else {"id": line_id}}
    except Exception as e:
        logger.error(f"Error adding line to order {order_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/orders/{order_id}/lines/{line_id}")
def delete_order_line(order_id: int, line_id: int):
    """Delete a line from a sale order"""
    try:
        client = _get_client()
        client.unlink_record('sale.order.line', [line_id])
        return {"success": True, "message": f"Line {line_id} deleted from order {order_id}"}
    except Exception as e:
        logger.error(f"Error deleting line {line_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  PRODUCTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/products")
def get_products(
    search: Optional[str] = Query(None),
    sale_ok: Optional[bool] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List products"""
    cache_key = f"zettasynk:sales:products:{search}:{sale_ok}:{offset}:{limit}"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    try:
        client = _get_client()
        domain = []
        if search:
            domain = ['|', ('name', 'ilike', search), ('default_code', 'ilike', search)]
        if sale_ok is not None:
            domain.append(('sale_ok', '=', sale_ok))

        products = client.search_read(
            'product.product', domain,
            fields=PRODUCT_FIELDS, limit=limit, offset=offset,
            order='name ASC'
        )
        total = client.search_count('product.product', domain)
        result = {"products": products, "total": total, "returned": len(products)}
        set_cache(cache_key, result, ttl=600)
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching products: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/products/{product_id}")
def get_product(product_id: int):
    """Get a single product"""
    try:
        client = _get_client()
        product = client.search_read(
            'product.product', [('id', '=', product_id)],
            fields=PRODUCT_FIELDS, limit=1
        )
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {product_id} not found")
        return product[0]
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching product {product_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/products")
def create_product(req: ProductCreateRequest):
    """Create a new product"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        new_id = client.create_record('product.product', vals)
        created = client.search_read(
            'product.product', [('id', '=', new_id)],
            fields=PRODUCT_FIELDS, limit=1
        )
        invalidate_module("sales")
        return {"success": True, "product_id": new_id, "product": created[0] if created else {"id": new_id}}
    except Exception as e:
        logger.error(f"Error creating product: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/products/{product_id}")
def update_product(product_id: int, req: ProductUpdateRequest):
    """Update a product"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")

        client.write_record('product.product', [product_id], vals)
        updated = client.search_read(
            'product.product', [('id', '=', product_id)],
            fields=PRODUCT_FIELDS, limit=1
        )
        invalidate_module("sales")
        return {"success": True, "product": updated[0] if updated else {"id": product_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating product {product_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/products/{product_id}")
def delete_product(product_id: int):
    """Delete / archive a product"""
    try:
        client = _get_client()
        client.write_record('product.product', [product_id], {'active': False})
        invalidate_module("sales")
        return {"success": True, "message": f"Product {product_id} archived"}
    except Exception as e:
        logger.error(f"Error archiving product {product_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  PRICELISTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/pricelists")
def get_pricelists():
    """List all pricelists"""
    try:
        client = _get_client()
        pricelists = client.search_read(
            'product.pricelist', [],
            fields=PRICELIST_FIELDS, order='name ASC'
        )
        # Enrich with item count
        for pl in pricelists:
            item_ids = pl.get('item_ids', [])
            pl['item_count'] = len(item_ids) if isinstance(item_ids, list) else 0
        return {"pricelists": pricelists, "total": len(pricelists)}
    except Exception as e:
        logger.error(f"Error fetching pricelists: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pricelists/{pricelist_id}/items")
def get_pricelist_items(pricelist_id: int):
    """Get items/rules for a pricelist"""
    try:
        client = _get_client()
        items = client.search_read(
            'product.pricelist.item', [('pricelist_id', '=', pricelist_id)],
            fields=PRICELIST_ITEM_FIELDS
        )
        return {"items": items, "total": len(items)}
    except Exception as e:
        logger.error(f"Error fetching pricelist items: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/pricelists")
def create_pricelist(req: PricelistCreateRequest):
    """Create a new pricelist"""
    try:
        client = _get_client()
        vals = {'name': req.name}
        if req.currency_id:
            vals['currency_id'] = req.currency_id
        new_id = client.create_record('product.pricelist', vals)
        created = client.search_read(
            'product.pricelist', [('id', '=', new_id)],
            fields=PRICELIST_FIELDS, limit=1
        )
        return {"success": True, "pricelist_id": new_id,
                "pricelist": created[0] if created else {"id": new_id}}
    except Exception as e:
        logger.error(f"Error creating pricelist: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/pricelists/{pricelist_id}")
def update_pricelist(pricelist_id: int, req: PricelistUpdateRequest):
    """Rename or update a pricelist"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")
        client.write_record('product.pricelist', [pricelist_id], vals)
        updated = client.search_read(
            'product.pricelist', [('id', '=', pricelist_id)],
            fields=PRICELIST_FIELDS, limit=1
        )
        return {"success": True, "pricelist": updated[0] if updated else {"id": pricelist_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating pricelist {pricelist_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/pricelists/{pricelist_id}")
def delete_pricelist(pricelist_id: int):
    """Delete a pricelist (cannot delete the default one)"""
    try:
        client = _get_client()
        client.unlink_record('product.pricelist', [pricelist_id])
        return {"success": True, "message": f"Pricelist {pricelist_id} deleted"}
    except Exception as e:
        logger.error(f"Error deleting pricelist {pricelist_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/pricelists/{pricelist_id}/items")
def add_pricelist_item(pricelist_id: int, req: PricelistItemCreateRequest):
    """Add a pricing rule to a pricelist"""
    try:
        client = _get_client()
        vals = {
            'pricelist_id': pricelist_id,
            'applied_on': req.applied_on,
            'min_quantity': req.min_quantity,
            'compute_price': req.compute_price,
            'fixed_price': req.fixed_price or 0,
            'percent_price': req.percent_price or 0,
        }
        if req.product_tmpl_id:
            vals['product_tmpl_id'] = req.product_tmpl_id
        if req.product_id:
            vals['product_id'] = req.product_id
        if req.date_start:
            vals['date_start'] = req.date_start
        if req.date_end:
            vals['date_end'] = req.date_end

        new_id = client.create_record('product.pricelist.item', vals)
        created = client.search_read(
            'product.pricelist.item', [('id', '=', new_id)],
            fields=PRICELIST_ITEM_FIELDS, limit=1
        )
        return {"success": True, "item_id": new_id,
                "item": created[0] if created else {"id": new_id}}
    except Exception as e:
        logger.error(f"Error adding pricelist item: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/pricelists/{pricelist_id}/items/{item_id}")
def delete_pricelist_item(pricelist_id: int, item_id: int):
    """Delete a pricing rule from a pricelist"""
    try:
        client = _get_client()
        client.unlink_record('product.pricelist.item', [item_id])
        return {"success": True, "message": f"Pricelist rule {item_id} deleted"}
    except Exception as e:
        logger.error(f"Error deleting pricelist item {item_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  STATS / DASHBOARD
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/stats")
def get_sales_stats():
    """Get sales dashboard statistics — aggregated across all connections."""
    cache_key = "zettasynk:sales:stats"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    try:
        all_clients = _get_all_clients()
        total_quotations = 0
        total_orders = 0
        total_products = 0
        total_customers = 0
        total_revenue = 0
        to_invoice = 0

        for client in all_clients:
            try:
                total_quotations += client.search_count('sale.order', [('state', '=', 'draft')])
                total_orders += client.search_count('sale.order', [('state', 'in', ['sale', 'done'])])
                total_products += client.search_count('product.product', [('sale_ok', '=', True), ('active', '=', True)])
                total_customers += client.search_count('res.partner', [])

                confirmed = client.search_read(
                    'sale.order', [('state', 'in', ['sale', 'done'])],
                    fields=['amount_total'], limit=500
                )
                total_revenue += sum(o.get('amount_total', 0) or 0 for o in confirmed)
                to_invoice += client.search_count('sale.order', [('invoice_status', '=', 'to invoice')])
            except Exception as e:
                logger.warning("Sales stats skipping client: %s", e)

        result = {
            "total_quotations": total_quotations,
            "total_orders": total_orders,
            "total_products": total_products,
            "total_customers": total_customers,
            "total_revenue": total_revenue,
            "to_invoice": to_invoice,
        }
        set_cache(cache_key, result, ttl=600)
        return result
    except Exception as e:
        logger.error(f"Error fetching sales stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  CUSTOMERS (quick lookup for dropdowns)
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/customers")
def search_customers(
    search: Optional[str] = Query(None),
    limit: int = Query(20, ge=1, le=100),
):
    """Search customers for dropdown selection"""
    try:
        client = _get_client()
        domain = []
        if search:
            domain = ['|',
                       ('name', 'ilike', search), ('email', 'ilike', search)]

        customers = client.search_read(
            'res.partner', domain,
            fields=['name', 'email', 'phone', 'city', 'is_company'],
            limit=limit, order='name ASC'
        )
        return {"customers": customers, "total": len(customers)}
    except Exception as e:
        logger.error(f"Error searching customers: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  PAYMENT TERMS (for dropdown)
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/payment-terms")
def get_payment_terms():
    """Get available payment terms"""
    try:
        client = _get_client()
        terms = client.search_read(
            'account.payment.term', [],
            fields=['name', 'note'], order='name ASC'
        )
        return {"payment_terms": terms}
    except Exception as e:
        logger.error(f"Error fetching payment terms: {e}")
        raise HTTPException(status_code=500, detail=str(e))
