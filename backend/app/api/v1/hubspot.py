"""HubSpot CRM API Endpoints — Production Ready"""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
import logging

from app.services.hubspot_service import (
    get_hubspot_clients, get_hubspot_client, force_refresh_pool,
    search_contacts, get_contact, create_contact, update_contact, delete_contact,
    search_companies, get_company, create_company, update_company, delete_company,
    search_deals, get_deal, create_deal, update_deal, delete_deal,
    search_products, get_product, create_product, update_product, delete_product,
    search_tickets, get_ticket, create_ticket, update_ticket, delete_ticket,
    search_orders, get_order, create_order, update_order, delete_order,
    get_deal_pipelines, get_ticket_pipelines, get_order_pipelines, get_owners, get_stats,
)
from app.services.hubspot_connections import (
    list_connections, get_connection, create_connection, update_connection,
    delete_connection, toggle_connection, test_connection,
)
from app.services.cache import get_cache, set_cache, invalidate_module

router = APIRouter()
logger = logging.getLogger(__name__)


def _get_client_or_raise() -> tuple:
    """Get first active HubSpot client or raise 503."""
    clients = get_hubspot_clients()
    if not clients:
        raise HTTPException(status_code=503, detail="No HubSpot connection available. Add one via Admin → Connectors.")
    return clients[0]


# ═══════════════════════════════════════════════════════════════════════════════
# CONNECTIONS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/connections")
def list_hubspot_connections():
    """List all HubSpot connections."""
    return {"success": True, "data": list_connections()}


@router.get("/connections/debug")
def debug_hubspot_connections():
    """Debug endpoint to diagnose connection issues."""
    from app.services.hubspot_service import get_hubspot_clients, _pool, _last_refresh
    from app.services.hubspot_connections import _BASE, _KEY
    import time
    
    clients = get_hubspot_clients()
    all_conns = list_connections()
    
    return {
        "supabase_configured": bool(_BASE and _KEY),
        "total_connections": len(all_conns),
        "active_connections": len([c for c in all_conns if c.get("is_active")]),
        "pool_size": len(_pool),
        "clients_available": len(clients),
        "last_refresh_seconds_ago": round(time.time() - _last_refresh, 1) if _last_refresh > 0 else "never",
        "connections": [
            {
                "id": c.get("id"),
                "name": c.get("name"),
                "is_active": c.get("is_active"),
                "has_token": bool(c.get("access_token")),
                "portal_id": c.get("portal_id"),
            }
            for c in all_conns
        ],
        "pool_ids": list(_pool.keys()),
    }


class HubSpotConnectionCreate(BaseModel):
    name: str = "HubSpot Account"
    access_token: str
    account_name: str = ""
    portal_id: str = ""
    is_active: bool = True


@router.post("/connections")
def create_hubspot_connection(req: HubSpotConnectionCreate):
    """Add a HubSpot connection."""
    # Test first
    test = test_connection(req.access_token)
    if not test["success"]:
        raise HTTPException(status_code=400, detail=f"Invalid token: {test.get('error')}")

    data = req.model_dump()
    data["account_name"] = data.get("account_name") or test.get("portal_id", "")
    data["portal_id"] = test.get("portal_id", "")
    result = create_connection(data)
    if not result["success"]:
        raise HTTPException(status_code=500, detail=result.get("error"))
    invalidate_module("hubspot")
    force_refresh_pool()
    return result


@router.put("/connections/{conn_id}")
def update_hubspot_connection(conn_id: str, req: HubSpotConnectionCreate):
    """Update a HubSpot connection."""
    result = update_connection(conn_id, req.model_dump())
    if not result["success"]:
        raise HTTPException(status_code=500, detail=result.get("error"))
    invalidate_module("hubspot")
    force_refresh_pool()
    return result


@router.delete("/connections/{conn_id}")
def delete_hubspot_connection(conn_id: str):
    """Delete a HubSpot connection."""
    result = delete_connection(conn_id)
    if not result["success"]:
        raise HTTPException(status_code=500, detail=result.get("error"))
    invalidate_module("hubspot")
    force_refresh_pool()
    return result


@router.post("/connections/{conn_id}/toggle")
def toggle_hubspot_connection(conn_id: str):
    """Toggle a HubSpot connection active/inactive."""
    result = toggle_connection(conn_id)
    if not result["success"]:
        raise HTTPException(status_code=500, detail=result.get("error"))
    invalidate_module("hubspot")
    force_refresh_pool()
    return result


@router.post("/connections/test")
def test_hubspot_connection(req: HubSpotConnectionCreate):
    """Test a HubSpot access token."""
    return test_connection(req.access_token)


# ═══════════════════════════════════════════════════════════════════════════════
# CONTACTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/contacts")
def get_hubspot_contacts(
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List/search HubSpot contacts."""
    cache_key = f"zettasynk:hubspot:contacts:{search}:{offset}:{limit}"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    client, _ = _get_client_or_raise()
    result = search_contacts(client, query=search or "", limit=limit, offset=offset)
    if result.get("success"):
        set_cache(cache_key, result, ttl=300)
    return result


@router.get("/contacts/{contact_id}")
def get_hubspot_contact(contact_id: str):
    """Get a single HubSpot contact."""
    client, _ = _get_client_or_raise()
    return get_contact(client, contact_id)


class ContactCreateRequest(BaseModel):
    email: str
    firstname: Optional[str] = None
    lastname: Optional[str] = None
    company: Optional[str] = None
    phone: Optional[str] = None
    jobtitle: Optional[str] = None
    website: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip: Optional[str] = None
    country: Optional[str] = None
    lifecyclestage: Optional[str] = None
    hs_lead_status: Optional[str] = None


@router.post("/contacts")
def create_hubspot_contact(req: ContactCreateRequest):
    """Create a HubSpot contact."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = create_contact(client, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.put("/contacts/{contact_id}")
def update_hubspot_contact(contact_id: str, req: ContactCreateRequest):
    """Update a HubSpot contact."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = update_contact(client, contact_id, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.delete("/contacts/{contact_id}")
def delete_hubspot_contact(contact_id: str):
    """Archive a HubSpot contact."""
    client, _ = _get_client_or_raise()
    result = delete_contact(client, contact_id)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


# ═══════════════════════════════════════════════════════════════════════════════
# COMPANIES
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/companies")
def get_hubspot_companies(
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List/search HubSpot companies."""
    cache_key = f"zettasynk:hubspot:companies:{search}:{offset}:{limit}"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    client, _ = _get_client_or_raise()
    result = search_companies(client, query=search or "", limit=limit, offset=offset)
    if result.get("success"):
        set_cache(cache_key, result, ttl=300)
    return result


@router.get("/companies/{company_id}")
def get_hubspot_company(company_id: str):
    """Get a single HubSpot company."""
    client, _ = _get_client_or_raise()
    return get_company(client, company_id)


class CompanyCreateRequest(BaseModel):
    name: str
    domain: Optional[str] = None
    industry: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip: Optional[str] = None
    country: Optional[str] = None
    numberofemployees: Optional[int] = None
    annualrevenue: Optional[float] = None


@router.post("/companies")
def create_hubspot_company(req: CompanyCreateRequest):
    """Create a HubSpot company."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = create_company(client, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.put("/companies/{company_id}")
def update_hubspot_company(company_id: str, req: CompanyCreateRequest):
    """Update a HubSpot company."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = update_company(client, company_id, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.delete("/companies/{company_id}")
def delete_hubspot_company(company_id: str):
    """Archive a HubSpot company."""
    client, _ = _get_client_or_raise()
    result = delete_company(client, company_id)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


# ═══════════════════════════════════════════════════════════════════════════════
# DEALS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/deals")
def get_hubspot_deals(
    search: Optional[str] = Query(None),
    stage_id: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List/search HubSpot deals."""
    cache_key = f"zettasynk:hubspot:deals:{search}:{stage_id}:{offset}:{limit}"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    client, _ = _get_client_or_raise()
    result = search_deals(client, query=search or "", stage_id=stage_id or "", limit=limit, offset=offset)
    if result.get("success"):
        set_cache(cache_key, result, ttl=300)
    return result


@router.get("/deals/{deal_id}")
def get_hubspot_deal(deal_id: str):
    """Get a single HubSpot deal."""
    client, _ = _get_client_or_raise()
    return get_deal(client, deal_id)


class DealCreateRequest(BaseModel):
    dealname: str
    amount: Optional[float] = None
    dealstage: Optional[str] = None
    pipeline: Optional[str] = None
    closedate: Optional[str] = None
    dealtype: Optional[str] = None
    description: Optional[str] = None


@router.post("/deals")
def create_hubspot_deal(req: DealCreateRequest):
    """Create a HubSpot deal."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = create_deal(client, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.put("/deals/{deal_id}")
def update_hubspot_deal(deal_id: str, req: DealCreateRequest):
    """Update a HubSpot deal."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = update_deal(client, deal_id, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.delete("/deals/{deal_id}")
def delete_hubspot_deal(deal_id: str):
    """Archive a HubSpot deal."""
    client, _ = _get_client_or_raise()
    result = delete_deal(client, deal_id)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


# ═══════════════════════════════════════════════════════════════════════════════
# PRODUCTS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/products")
def get_hubspot_products(
    search: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List/search HubSpot products."""
    cache_key = f"zettasynk:hubspot:products:{search}:{offset}:{limit}"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    client, _ = _get_client_or_raise()
    result = search_products(client, query=search or "", limit=limit, offset=offset)
    if result.get("success"):
        set_cache(cache_key, result, ttl=300)
    return result


@router.get("/products/{product_id}")
def get_hubspot_product(product_id: str):
    """Get a single HubSpot product."""
    client, _ = _get_client_or_raise()
    return get_product(client, product_id)


class ProductCreateRequest(BaseModel):
    name: str
    description: Optional[str] = None
    price: Optional[float] = None
    hs_sku: Optional[str] = None


@router.post("/products")
def create_hubspot_product(req: ProductCreateRequest):
    """Create a HubSpot product."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = create_product(client, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.put("/products/{product_id}")
def update_hubspot_product(product_id: str, req: ProductCreateRequest):
    """Update a HubSpot product."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = update_product(client, product_id, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.delete("/products/{product_id}")
def delete_hubspot_product(product_id: str):
    """Archive a HubSpot product."""
    client, _ = _get_client_or_raise()
    result = delete_product(client, product_id)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


# ═══════════════════════════════════════════════════════════════════════════════
# TICKETS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/tickets")
def get_hubspot_tickets(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List/search HubSpot tickets."""
    cache_key = f"zettasynk:hubspot:tickets:{search}:{status}:{offset}:{limit}"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    client, _ = _get_client_or_raise()
    result = search_tickets(client, query=search or "", status=status or "", limit=limit, offset=offset)
    if result.get("success"):
        set_cache(cache_key, result, ttl=300)
    return result


@router.get("/tickets/{ticket_id}")
def get_hubspot_ticket(ticket_id: str):
    """Get a single HubSpot ticket."""
    client, _ = _get_client_or_raise()
    return get_ticket(client, ticket_id)


class TicketCreateRequest(BaseModel):
    subject: str
    content: Optional[str] = None
    hs_ticket_status: Optional[str] = None
    hs_ticket_priority: Optional[str] = None


@router.post("/tickets")
def create_hubspot_ticket(req: TicketCreateRequest):
    """Create a HubSpot ticket."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = create_ticket(client, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.put("/tickets/{ticket_id}")
def update_hubspot_ticket(ticket_id: str, req: TicketCreateRequest):
    """Update a HubSpot ticket."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = update_ticket(client, ticket_id, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.delete("/tickets/{ticket_id}")
def delete_hubspot_ticket(ticket_id: str):
    """Archive a HubSpot ticket."""
    client, _ = _get_client_or_raise()
    result = delete_ticket(client, ticket_id)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


# ═══════════════════════════════════════════════════════════════════════════════
# ORDERS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/orders")
def get_hubspot_orders(
    search: Optional[str] = Query(None),
    stage_id: Optional[str] = Query(None),
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    """List/search HubSpot orders."""
    cache_key = f"zettasynk:hubspot:orders:{search}:{stage_id}:{offset}:{limit}"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    client, _ = _get_client_or_raise()
    result = search_orders(client, query=search or "", stage_id=stage_id or "", limit=limit, offset=offset)
    if result.get("success"):
        set_cache(cache_key, result, ttl=300)
    return result


@router.get("/orders/{order_id}")
def get_hubspot_order(order_id: str):
    """Get a single HubSpot order."""
    client, _ = _get_client_or_raise()
    return get_order(client, order_id)


class OrderCreateRequest(BaseModel):
    hs_order_name: str
    hs_order_stage: Optional[str] = None
    hs_order_total_price: Optional[float] = None
    hs_order_source_store: Optional[str] = None
    hs_order_status: Optional[str] = None
    hs_order_description: Optional[str] = None


@router.post("/orders")
def create_hubspot_order(req: OrderCreateRequest):
    """Create a HubSpot order."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = create_order(client, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.put("/orders/{order_id}")
def update_hubspot_order(order_id: str, req: OrderCreateRequest):
    """Update a HubSpot order."""
    client, _ = _get_client_or_raise()
    props = {k: v for k, v in req.model_dump(exclude_none=True).items()}
    result = update_order(client, order_id, props)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


@router.delete("/orders/{order_id}")
def delete_hubspot_order(order_id: str):
    """Archive a HubSpot order."""
    client, _ = _get_client_or_raise()
    result = delete_order(client, order_id)
    if result.get("success"):
        invalidate_module("hubspot")
    return result


# ═══════════════════════════════════════════════════════════════════════════════
# PIPELINES, OWNERS, STATS
# ═══════════════════════════════════════════════════════════════════════════════

@router.get("/pipelines/deals")
def get_hubspot_deal_pipelines():
    """Get deal pipelines and stages."""
    client, _ = _get_client_or_raise()
    return get_deal_pipelines(client)


@router.get("/pipelines/tickets")
def get_hubspot_ticket_pipelines():
    """Get ticket pipelines and stages."""
    client, _ = _get_client_or_raise()
    return get_ticket_pipelines(client)


@router.get("/pipelines/orders")
def get_hubspot_order_pipelines():
    """Get order pipelines and stages."""
    client, _ = _get_client_or_raise()
    return get_order_pipelines(client)


@router.get("/owners")
def get_hubspot_owners():
    """Get all HubSpot owners (users)."""
    client, _ = _get_client_or_raise()
    return get_owners(client)


@router.get("/stats")
def get_hubspot_stats():
    """Get HubSpot aggregate statistics."""
    cache_key = "zettasynk:hubspot:stats"
    cached_val = get_cache(cache_key)
    if cached_val is not None:
        return cached_val

    client, _ = _get_client_or_raise()
    result = get_stats(client)
    if result.get("success"):
        set_cache(cache_key, result, ttl=600)
    return result
