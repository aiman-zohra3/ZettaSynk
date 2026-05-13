"""Inventory API Endpoints - Direct Odoo Inventory Access"""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, List, Any
import logging

from app.services.odoo_service import get_odoo_service
from app.services.cache import get_cache, set_cache, invalidate_module
from app.workflows.engine import get_workflow_engine
from app.workflows.storage import should_emit_low_stock_workflow, get_inventory_alerts

router = APIRouter()
logger = logging.getLogger(__name__)


def _forecast_shortfall_vs_on_hand(on_hand: float, forecasted: float, threshold_percent: float = 30.0) -> bool:
    """True when forecasted qty is at least threshold% below on hand (matches Low Stock workflow)."""
    if on_hand <= 0:
        return forecasted < 0
    return forecasted < on_hand * (1.0 - threshold_percent / 100.0)


def _run_low_stock_workflows_for_products(products: list) -> None:
    """Evaluate Low Stock Alert workflow for each product (rate-limited per product)."""
    engine = get_workflow_engine()
    for p in products:
        if p.get("type") == "service":
            continue
        pid = p.get("id")
        if not pid:
            continue
        oh = float(p.get("qty_available") or 0)
        vf = float(p.get("virtual_available") or 0)
        if not _forecast_shortfall_vs_on_hand(oh, vf, 30.0):
            continue
        if not should_emit_low_stock_workflow(pid):
            continue
        engine.trigger_event(
            "stock_updated",
            {
                "product_id": pid,
                "product_name": p.get("name") or "Product",
                "on_hand": oh,
                "qty_available": oh,
                "forecasted_demand": vf,
                "virtual_available": vf,
            },
        )

# ─── Field definitions ────────────────────────────────────────────────────────
PICKING_FIELDS = [
    'name', 'partner_id', 'picking_type_id', 'scheduled_date',
    'date_done', 'state', 'origin', 'move_ids', 'location_id',
    'location_dest_id', 'priority', 'user_id', 'note',
    'backorder_id', 'move_type',
]

MOVE_FIELDS = [
    'product_id', 'product_uom_qty', 'quantity', 'state',
    'picking_id', 'location_id', 'location_dest_id', 'date',
    'reference', 'description_picking', 'picking_type_id', 'origin',
]

PRODUCT_FIELDS = [
    'name', 'default_code', 'list_price', 'standard_price',
    'type', 'categ_id', 'barcode', 'uom_id', 'active',
    'sale_ok', 'purchase_ok',
    'qty_available', 'virtual_available', 'incoming_qty',
    'outgoing_qty', 'free_qty', 'weight', 'volume',
    'image_128',
]

QUANT_FIELDS = [
    'product_id', 'location_id', 'quantity', 'reserved_quantity',
    'inventory_quantity', 'in_date', 'lot_id', 'package_id',
]

WAREHOUSE_FIELDS = [
    'name', 'code', 'partner_id', 'lot_stock_id',
]

LOCATION_FIELDS = [
    'complete_name', 'usage', 'warehouse_id',
]


# ─── Request models ──────────────────────────────────────────────────────────

class MoveLineInput(BaseModel):
    product_id: int
    product_uom_qty: float = 1
    description_picking: Optional[str] = None


class PickingCreateRequest(BaseModel):
    picking_type_code: str  # 'incoming' or 'outgoing'
    partner_id: Optional[int] = None
    scheduled_date: Optional[str] = None
    origin: Optional[str] = None
    note: Optional[str] = None
    move_lines: Optional[List[MoveLineInput]] = []


class PickingUpdateRequest(BaseModel):
    partner_id: Optional[int] = None
    scheduled_date: Optional[str] = None
    origin: Optional[str] = None
    note: Optional[str] = None


class MoveAddRequest(BaseModel):
    product_id: int
    product_uom_qty: float = 1
    description_picking: Optional[str] = None


class ProductCreateRequest(BaseModel):
    name: str
    list_price: float = 0
    standard_price: Optional[float] = 0
    type: Optional[str] = 'consu'
    default_code: Optional[str] = None
    barcode: Optional[str] = None
    sale_ok: Optional[bool] = True
    purchase_ok: Optional[bool] = True
    categ_id: Optional[int] = None
    tracking: Optional[str] = 'none'
    weight: Optional[float] = None
    volume: Optional[float] = None
    image_1920: Optional[str] = None


class ProductUpdateRequest(BaseModel):
    name: Optional[str] = None
    list_price: Optional[float] = None
    standard_price: Optional[float] = None
    default_code: Optional[str] = None
    barcode: Optional[str] = None
    sale_ok: Optional[bool] = None
    purchase_ok: Optional[bool] = None
    categ_id: Optional[int] = None
    tracking: Optional[str] = None
    weight: Optional[float] = None
    volume: Optional[float] = None
    image_1920: Optional[str] = None


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _get_client():
    # Try to find a client that has stock.picking (inventory module)
    try:
        from app.services.odoo_connections import get_client_for_model
        client = get_client_for_model('stock.picking')
        if client:
            return client
    except Exception:
        pass

    # Fallback to original behavior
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
    raise HTTPException(status_code=503, detail="No Odoo connection with Inventory module available. Add one via Admin → Connectors.")


def _get_all_clients():
    from app.services.multi_client import get_all_clients_or_raise
    return get_all_clients_or_raise()


def _get_picking_type_id(client, code: str) -> int:
    """Resolve picking type code ('incoming'/'outgoing') to picking_type_id"""
    pts = client.search_read(
        'stock.picking.type', [('code', '=', code)],
        fields=['id', 'name', 'default_location_src_id', 'default_location_dest_id'],
        limit=1
    )
    if not pts:
        raise HTTPException(status_code=400, detail=f"No picking type found for code '{code}'")
    return pts[0]


# ═══════════════════════════════════════════════════════════════════════════════
#  RECEIPTS & DELIVERY ORDERS  (stock.picking)
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/receipts")
def get_receipts(
    search: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List receipts (incoming pickings)"""
    try:
        client = _get_client()
        domain = [('picking_type_id.code', '=', 'incoming')]
        if search:
            domain += ['|', ('name', 'ilike', search), ('origin', 'ilike', search)]
        if state:
            domain.append(('state', '=', state))

        picks = client.search_read(
            'stock.picking', domain,
            fields=PICKING_FIELDS, limit=limit, offset=offset,
            order='scheduled_date DESC'
        )
        total = client.search_count('stock.picking', domain)
        return {"receipts": picks, "total": total, "returned": len(picks)}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching receipts: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/deliveries")
def get_deliveries(
    search: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List delivery orders (outgoing pickings)"""
    try:
        client = _get_client()
        domain = [('picking_type_id.code', '=', 'outgoing')]
        if search:
            domain += ['|', ('name', 'ilike', search), ('origin', 'ilike', search)]
        if state:
            domain.append(('state', '=', state))

        picks = client.search_read(
            'stock.picking', domain,
            fields=PICKING_FIELDS, limit=limit, offset=offset,
            order='scheduled_date DESC'
        )
        total = client.search_count('stock.picking', domain)
        return {"deliveries": picks, "total": total, "returned": len(picks)}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching deliveries: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/pickings/{picking_id}")
def get_picking(picking_id: int):
    """Get a single picking with its moves"""
    try:
        client = _get_client()
        pick = client.search_read(
            'stock.picking', [('id', '=', picking_id)],
            fields=PICKING_FIELDS, limit=1
        )
        if not pick:
            raise HTTPException(status_code=404, detail=f"Picking {picking_id} not found")
        pick = pick[0]

        move_ids = pick.get('move_ids', [])
        moves = []
        if move_ids:
            moves = client.search_read(
                'stock.move', [('id', 'in', move_ids)],
                fields=MOVE_FIELDS
            )
        pick['moves'] = moves
        return pick
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching picking {picking_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/pickings")
def create_picking(req: PickingCreateRequest):
    """Create a new receipt or delivery order"""
    try:
        client = _get_client()

        # Resolve picking type
        pt = _get_picking_type_id(client, req.picking_type_code)

        vals = {
            'picking_type_id': pt['id'],
            'location_id': pt.get('default_location_src_id', [False])[0] if isinstance(pt.get('default_location_src_id'), list) else pt.get('default_location_src_id', False),
            'location_dest_id': pt.get('default_location_dest_id', [False])[0] if isinstance(pt.get('default_location_dest_id'), list) else pt.get('default_location_dest_id', False),
        }
        if req.partner_id:
            vals['partner_id'] = req.partner_id
        if req.scheduled_date:
            vals['scheduled_date'] = req.scheduled_date
        if req.origin:
            vals['origin'] = req.origin
        if req.note:
            vals['note'] = req.note

        # Create picking first
        new_id = client.create_record('stock.picking', vals)

        # Add move lines
        for ml in (req.move_lines or []):
            move_vals = {
                'picking_id': new_id,
                'product_id': ml.product_id,
                'product_uom_qty': ml.product_uom_qty,
                'location_id': vals['location_id'],
                'location_dest_id': vals['location_dest_id'],
            }
            if ml.description_picking:
                move_vals['description_picking'] = ml.description_picking
            client.create_record('stock.move', move_vals)

        # Read back
        created = client.search_read(
            'stock.picking', [('id', '=', new_id)],
            fields=PICKING_FIELDS, limit=1
        )
        return {"success": True, "picking_id": new_id, "picking": created[0] if created else {"id": new_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating picking: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/pickings/{picking_id}")
def update_picking(picking_id: int, req: PickingUpdateRequest):
    """Update a picking header"""
    try:
        client = _get_client()
        vals = {k: v for k, v in req.model_dump().items() if v is not None}
        if not vals:
            raise HTTPException(status_code=400, detail="No fields to update")

        client.write_record('stock.picking', [picking_id], vals)
        updated = client.search_read(
            'stock.picking', [('id', '=', picking_id)],
            fields=PICKING_FIELDS, limit=1
        )
        return {"success": True, "picking": updated[0] if updated else {"id": picking_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating picking {picking_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/pickings/{picking_id}")
def delete_picking(picking_id: int):
    """Delete a draft picking"""
    try:
        client = _get_client()
        existing = client.search_read(
            'stock.picking', [('id', '=', picking_id)],
            fields=['name', 'state'], limit=1
        )
        if not existing:
            raise HTTPException(status_code=404, detail=f"Picking {picking_id} not found")
        if existing[0].get('state') not in ('draft', 'cancel'):
            raise HTTPException(status_code=400, detail="Only draft or cancelled pickings can be deleted")

        client.unlink_record('stock.picking', [picking_id])
        return {"success": True, "message": f"Picking {existing[0]['name']} deleted"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting picking {picking_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/pickings/{picking_id}/confirm")
def confirm_picking(picking_id: int):
    """Confirm a picking (Mark as To Do)"""
    try:
        client = _get_client()
        client.execute_method('stock.picking', 'action_confirm', [picking_id])
        updated = client.search_read(
            'stock.picking', [('id', '=', picking_id)],
            fields=PICKING_FIELDS, limit=1
        )
        return {"success": True, "picking": updated[0] if updated else {"id": picking_id}}
    except Exception as e:
        logger.error(f"Error confirming picking {picking_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/pickings/{picking_id}/validate")
def validate_picking(picking_id: int):
    """Validate a picking (process the transfer)"""
    try:
        client = _get_client()
        # Set done quantities = demand for all moves
        moves = client.search_read(
            'stock.move', [('picking_id', '=', picking_id)],
            fields=['id', 'product_uom_qty', 'quantity']
        )
        for m in moves:
            if m['quantity'] == 0:
                client.write_record('stock.move', [m['id']], {'quantity': m['product_uom_qty']})

        result = client.execute_method('stock.picking', 'button_validate', [picking_id])
        updated = client.search_read(
            'stock.picking', [('id', '=', picking_id)],
            fields=PICKING_FIELDS, limit=1
        )
        return {"success": True, "picking": updated[0] if updated else {"id": picking_id}, "result": str(result) if result else None}
    except Exception as e:
        logger.error(f"Error validating picking {picking_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/pickings/{picking_id}/cancel")
def cancel_picking(picking_id: int):
    """Cancel a picking"""
    try:
        client = _get_client()
        client.execute_method('stock.picking', 'action_cancel', [picking_id])
        updated = client.search_read(
            'stock.picking', [('id', '=', picking_id)],
            fields=PICKING_FIELDS, limit=1
        )
        return {"success": True, "picking": updated[0] if updated else {"id": picking_id}}
    except Exception as e:
        logger.error(f"Error cancelling picking {picking_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ─── Picking Moves (lines) ───────────────────────────────────────────────────

@router.get("/pickings/{picking_id}/moves")
def get_picking_moves(picking_id: int):
    """Get moves for a picking"""
    try:
        client = _get_client()
        moves = client.search_read(
            'stock.move', [('picking_id', '=', picking_id)],
            fields=MOVE_FIELDS
        )
        return {"moves": moves, "total": len(moves)}
    except Exception as e:
        logger.error(f"Error fetching moves for picking {picking_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/pickings/{picking_id}/moves")
def add_move(picking_id: int, req: MoveAddRequest):
    """Add a move line to a picking"""
    try:
        client = _get_client()
        # Get picking locations
        pick = client.search_read(
            'stock.picking', [('id', '=', picking_id)],
            fields=['location_id', 'location_dest_id'], limit=1
        )
        if not pick:
            raise HTTPException(status_code=404, detail="Picking not found")

        loc_id = pick[0]['location_id'][0] if isinstance(pick[0]['location_id'], list) else pick[0]['location_id']
        loc_dest_id = pick[0]['location_dest_id'][0] if isinstance(pick[0]['location_dest_id'], list) else pick[0]['location_dest_id']

        vals = {
            'picking_id': picking_id,
            'product_id': req.product_id,
            'product_uom_qty': req.product_uom_qty,
            'location_id': loc_id,
            'location_dest_id': loc_dest_id,
        }
        if req.description_picking:
            vals['description_picking'] = req.description_picking

        move_id = client.create_record('stock.move', vals)
        created = client.search_read(
            'stock.move', [('id', '=', move_id)],
            fields=MOVE_FIELDS, limit=1
        )
        return {"success": True, "move_id": move_id, "move": created[0] if created else {"id": move_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error adding move to picking {picking_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/pickings/{picking_id}/moves/{move_id}")
def delete_move(picking_id: int, move_id: int):
    """Delete a move line from a picking"""
    try:
        client = _get_client()
        # Only cancel then unlink if in draft
        move = client.search_read('stock.move', [('id', '=', move_id)], fields=['state'], limit=1)
        if move and move[0]['state'] != 'draft':
            client.write_record('stock.move', [move_id], {'state': 'draft'})
        client.unlink_record('stock.move', [move_id])
        return {"success": True, "message": f"Move {move_id} deleted"}
    except Exception as e:
        logger.error(f"Error deleting move {move_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  PRODUCTS (inventory context)
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/products")
def get_products(
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List products with stock info — aggregated across all connections."""
    try:
        all_clients = _get_all_clients()
        domain = [('active', '=', True)]
        if search:
            domain += ['|', ('name', 'ilike', search), ('default_code', 'ilike', search)]

        all_products = []
        total = 0
        for client in all_clients:
            try:
                products = client.search_read(
                    'product.product', domain,
                    fields=PRODUCT_FIELDS, limit=limit, offset=offset,
                    order='name ASC'
                )
                count = client.search_count('product.product', domain)
                all_products.extend(products)
                total += count
            except Exception as e:
                logger.warning("Products fetch skipping client: %s", e)
        try:
            _run_low_stock_workflows_for_products(all_products)
        except Exception as wf_e:
            logger.warning("Low-stock workflow evaluation failed: %s", wf_e)
        return {"products": all_products, "total": total, "returned": len(all_products)}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching products: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/products/{product_id}")
def get_product(product_id: int):
    """Get a single product with stock details"""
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

        if updated:
            try:
                _run_low_stock_workflows_for_products(updated)
            except Exception as wf_e:
                logger.warning("Low-stock workflow evaluation failed: %s", wf_e)

        return {"success": True, "product": updated[0] if updated else {"id": product_id}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating product {product_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/products/{product_id}")
def delete_product(product_id: int):
    """Archive a product"""
    try:
        client = _get_client()
        client.write_record('product.product', [product_id], {'active': False})
        return {"success": True, "message": f"Product {product_id} archived"}
    except Exception as e:
        logger.error(f"Error archiving product {product_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  STOCK QUANTS & REPORTING
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/stock")
def get_stock_levels(
    search: Optional[str] = Query(None),
    location_id: Optional[int] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """Get stock levels (quants) — for reporting"""
    try:
        client = _get_client()
        domain = [('location_id.usage', '=', 'internal')]
        if search:
            domain.append(('product_id.name', 'ilike', search))
        if location_id:
            domain.append(('location_id', '=', location_id))

        quants = client.search_read(
            'stock.quant', domain,
            fields=QUANT_FIELDS, limit=limit, offset=offset,
            order='quantity DESC'
        )
        total = client.search_count('stock.quant', domain)
        return {"quants": quants, "total": total, "returned": len(quants)}
    except Exception as e:
        logger.error(f"Error fetching stock levels: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/moves-history")
def get_moves_history(
    search: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """Get stock move history for reporting"""
    try:
        client = _get_client()
        domain = []
        if search:
            domain.append(('product_id.name', 'ilike', search))
        if state:
            domain.append(('state', '=', state))

        moves = client.search_read(
            'stock.move', domain,
            fields=MOVE_FIELDS, limit=limit, offset=offset,
            order='date DESC'
        )
        total = client.search_count('stock.move', domain)
        return {"moves": moves, "total": total, "returned": len(moves)}
    except Exception as e:
        logger.error(f"Error fetching moves history: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/warehouses")
def get_warehouses():
    """List warehouses"""
    try:
        client = _get_client()
        warehouses = client.search_read(
            'stock.warehouse', [],
            fields=WAREHOUSE_FIELDS, order='name ASC'
        )
        return {"warehouses": warehouses, "total": len(warehouses)}
    except Exception as e:
        logger.error(f"Error fetching warehouses: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/locations")
def get_locations(usage: Optional[str] = Query(None)):
    """List stock locations"""
    try:
        client = _get_client()
        domain = []
        if usage:
            domain.append(('usage', '=', usage))
        locations = client.search_read(
            'stock.location', domain,
            fields=LOCATION_FIELDS, order='complete_name ASC'
        )
        return {"locations": locations, "total": len(locations)}
    except Exception as e:
        logger.error(f"Error fetching locations: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/contacts")
def search_contacts(
    search: Optional[str] = Query(None),
    limit: int = Query(20, ge=1, le=100),
):
    """Search contacts/partners for dropdowns"""
    try:
        client = _get_client()
        domain = []
        if search:
            domain = ['|', ('name', 'ilike', search), ('email', 'ilike', search)]

        contacts = client.search_read(
            'res.partner', domain,
            fields=['name', 'email', 'phone', 'city', 'is_company'],
            limit=limit, order='name ASC'
        )
        return {"contacts": contacts, "total": len(contacts)}
    except Exception as e:
        logger.error(f"Error searching contacts: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════════
#  STATS / DASHBOARD
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/stats")
def get_inventory_stats():
    """Get inventory dashboard statistics — aggregated across all connections."""
    cache_key = "zettasynk:inventory:stats"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    try:
        all_clients = _get_all_clients()
        total_products = 0
        total_receipts = 0
        pending_receipts = 0
        total_deliveries = 0
        pending_deliveries = 0
        total_moves = 0
        total_warehouses = 0
        stock_value = 0

        for client in all_clients:
            try:
                total_products += client.search_count('product.product', [('active', '=', True)])
                total_receipts += client.search_count('stock.picking', [('picking_type_id.code', '=', 'incoming')])
                pending_receipts += client.search_count('stock.picking', [
                    ('picking_type_id.code', '=', 'incoming'),
                    ('state', 'not in', ['done', 'cancel'])
                ])
                total_deliveries += client.search_count('stock.picking', [('picking_type_id.code', '=', 'outgoing')])
                pending_deliveries += client.search_count('stock.picking', [
                    ('picking_type_id.code', '=', 'outgoing'),
                    ('state', 'not in', ['done', 'cancel'])
                ])
                total_moves += client.search_count('stock.move', [])
                total_warehouses += client.search_count('stock.warehouse', [])

                products = client.search_read(
                    'product.product', [('active', '=', True), ('qty_available', '>', 0)],
                    fields=['qty_available', 'standard_price'], limit=500
                )
                stock_value += sum((p.get('qty_available', 0) or 0) * (p.get('standard_price', 0) or 0) for p in products)
            except Exception as e:
                logger.warning("Inventory stats skipping client: %s", e)

        result = {
            "total_products": total_products,
            "total_receipts": total_receipts,
            "pending_receipts": pending_receipts,
            "total_deliveries": total_deliveries,
            "pending_deliveries": pending_deliveries,
            "total_moves": total_moves,
            "total_warehouses": total_warehouses,
            "stock_value": stock_value,
            "open_inventory_alerts": len(get_inventory_alerts(limit=500)),
        }
        set_cache(cache_key, result, ttl=600)
        return result
    except Exception as e:
        logger.error(f"Error fetching inventory stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))
