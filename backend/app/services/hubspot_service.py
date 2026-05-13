"""
HubSpot CRM Integration Service — Production Ready
Supports: Contacts, Companies, Deals, Products, Tickets, Pipelines, Owners
Multi-connection support with connection pool
"""

from typing import Dict, List, Any, Optional
import logging
import time
import threading

logger = logging.getLogger(__name__)

try:
    from hubspot import HubSpot
    from hubspot.crm.contacts import SimplePublicObjectInput as ContactInput
    from hubspot.crm.companies import SimplePublicObjectInput as CompanyInput
    from hubspot.crm.deals import SimplePublicObjectInput as DealInput
    from hubspot.crm.products import SimplePublicObjectInput as ProductInput
    from hubspot.crm.tickets import SimplePublicObjectInput as TicketInput
    try:
        from hubspot.crm.orders import SimplePublicObjectInput as OrderInput
        ORDERS_AVAILABLE = True
    except ImportError:
        OrderInput = None
        ORDERS_AVAILABLE = False
    HUBSPOT_AVAILABLE = True
except ImportError:
    HUBSPOT_AVAILABLE = False
    ORDERS_AVAILABLE = False
    logger.warning("hubspot package not installed. Run: pip install hubspot-api-client")


# ─── Connection Pool ──────────────────────────────────────────────────────────
_pool: Dict[str, HubSpot] = {}
_pool_lock = threading.Lock()
_last_refresh: float = 0
_REFRESH_INTERVAL = 300  # 5 minutes


def _get_pool() -> Dict[str, HubSpot]:
    """Get connection pool, refreshing if stale."""
    global _last_refresh
    now = time.time()
    if now - _last_refresh > _REFRESH_INTERVAL:
        try:
            from app.services.hubspot_connections import get_active_tokens, list_connections
            tokens = get_active_tokens()
            logger.info(f"HubSpot pool refresh: {len(tokens)} active tokens found")
            if not tokens:
                all_conns = list_connections()
                logger.info(f"HubSpot total connections in Supabase: {len(all_conns)}")
                for c in all_conns:
                    logger.info(f"  - {c.get('id')}: name={c.get('name')}, is_active={c.get('is_active')}, has_token={bool(c.get('access_token'))}")
            with _pool_lock:
                active_ids = set(tokens.keys())
                # Remove stale connections
                for conn_id in list(_pool.keys()):
                    if conn_id not in active_ids:
                        del _pool[conn_id]
                # Add new connections
                for conn_id, token in tokens.items():
                    if conn_id not in _pool and HUBSPOT_AVAILABLE:
                        try:
                            _pool[conn_id] = HubSpot(access_token=token)
                            logger.info(f"HubSpot client created for {conn_id[:8]}...")
                        except Exception as e:
                            logger.warning("Failed to connect HubSpot %s: %s", conn_id, e)
            _last_refresh = now
        except Exception as e:
            logger.error("Pool refresh failed: %s", e, exc_info=True)
    return dict(_pool)


def get_hubspot_clients() -> List[tuple]:
    """Return list of (client, label) for all active HubSpot connections."""
    pool = _get_pool()
    logger.info(f"get_hubspot_clients: pool size={len(pool)}")
    results = []
    try:
        from app.services.hubspot_connections import list_connections
        rows = list_connections()
        logger.info(f"get_hubspot_clients: {len(rows)} rows from Supabase")
        id_name = {r["id"]: r.get("name") or r.get("account_name") or f"HubSpot {i+1}"
                   for i, r in enumerate(rows) if r.get("is_active")}
        for conn_id, client in pool.items():
            label = id_name.get(conn_id) or f"HubSpot {conn_id[:8]}"
            results.append((client, label))
    except Exception as e:
        logger.error("Could not load HubSpot connections: %s", e, exc_info=True)

    if not results and HUBSPOT_AVAILABLE:
        # Fallback to env-configured single token
        import os
        token = os.getenv("HUBSPOT_ACCESS_TOKEN") or os.getenv("HUBSPOT_API_KEY")
        if token:
            try:
                client = HubSpot(access_token=token)
                results.append((client, "Default"))
                logger.info("Using fallback env-based HubSpot token")
            except Exception:
                pass

    if not results:
        logger.warning("No HubSpot clients available - all API calls will return 503")
    return results


def get_hubspot_client(conn_id: str = None) -> Optional[HubSpot]:
    """Get a single HubSpot client by connection ID, or first active."""
    pool = _get_pool()
    if conn_id and conn_id in pool:
        return pool[conn_id]
    if pool:
        return list(pool.values())[0]
    return None


def force_refresh_pool():
    """Force immediate pool refresh (e.g., after connection CRUD)."""
    global _last_refresh
    _last_refresh = 0
    _get_pool()


# ─── Helper: normalize HubSpot object ─────────────────────────────────────────
def _normalize(obj) -> Dict[str, Any]:
    """Convert HubSpot SimplePublicObject to flat dict."""
    result = {"id": obj.id}
    if hasattr(obj, "properties") and obj.properties:
        result.update(dict(obj.properties))
    if hasattr(obj, "created_at") and obj.created_at:
        result["created_at"] = str(obj.created_at)
    if hasattr(obj, "updated_at") and obj.updated_at:
        result["updated_at"] = str(obj.updated_at)
    if hasattr(obj, "archived") and obj.archived is not None:
        result["archived"] = obj.archived
    return result


def _normalize_with_associations(obj) -> Dict[str, Any]:
    """Normalize object including associations."""
    result = _normalize(obj)
    if hasattr(obj, "associations") and obj.associations:
        result["associations"] = {}
        for assoc_type, assoc_data in obj.associations.items():
            if hasattr(assoc_data, "results"):
                result["associations"][assoc_type] = [
                    {"id": a.id, "type": a.type} for a in assoc_data.results
                ]
    return result


# ─── Contacts ─────────────────────────────────────────────────────────────────

def search_contacts(client: HubSpot, query: str = "", limit: int = 50, offset: int = 0) -> Dict[str, Any]:
    """Search HubSpot contacts."""
    try:
        if query:
            search_req = {
                "filter_groups": [{
                    "filters": [{
                        "propertyName": "email",
                        "operator": "CONTAINS_TOKEN",
                        "value": query
                    }]
                }],
                "limit": limit,
                "after": str(offset) if offset else None
            }
            resp = client.crm.contacts.search_api.do_search(public_object_search_request=search_req)
        else:
            resp = client.crm.contacts.basic_api.get_page(
                limit=min(limit, 100),
                after=str(offset) if offset else None,
                properties=["email", "firstname", "lastname", "company", "phone", "lifecyclestage", "hs_lead_status"]
            )

        contacts = [_normalize(c) for c in resp.results]
        return {
            "success": True,
            "data": contacts,
            "total": getattr(resp, "total", len(contacts)),
            "has_more": len(contacts) >= limit,
        }
    except Exception as e:
        logger.error("HubSpot contacts search error: %s", e)
        return {"success": False, "error": str(e), "data": []}


def get_contact(client: HubSpot, contact_id: str) -> Dict[str, Any]:
    """Get a single HubSpot contact."""
    try:
        contact = client.crm.contacts.basic_api.get_by_id(
            contact_id=contact_id,
            properties=["email", "firstname", "lastname", "company", "phone", "lifecyclestage",
                        "hs_lead_status", "address", "city", "state", "zip", "country",
                        "website", "jobtitle", "hs_createdate", "lastmodifieddate"]
        )
        return {"success": True, "data": _normalize_with_associations(contact)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def create_contact(client: HubSpot, props: Dict[str, Any]) -> Dict[str, Any]:
    """Create a HubSpot contact."""
    try:
        inp = ContactInput(properties=props)
        contact = client.crm.contacts.basic_api.create(simple_public_object_input=inp)
        return {"success": True, "data": _normalize(contact)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def update_contact(client: HubSpot, contact_id: str, props: Dict[str, Any]) -> Dict[str, Any]:
    """Update a HubSpot contact."""
    try:
        inp = ContactInput(properties=props)
        contact = client.crm.contacts.basic_api.update(contact_id=contact_id, simple_public_object_input=inp)
        return {"success": True, "data": _normalize(contact)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def delete_contact(client: HubSpot, contact_id: str) -> Dict[str, Any]:
    """Archive a HubSpot contact."""
    try:
        client.crm.contacts.basic_api.archive(contact_id=contact_id)
        return {"success": True, "message": f"Contact {contact_id} archived"}
    except Exception as e:
        return {"success": False, "error": str(e)}


# ─── Companies ───────────────────────────────────────────────────────────────

def search_companies(client: HubSpot, query: str = "", limit: int = 50, offset: int = 0) -> Dict[str, Any]:
    """Search HubSpot companies."""
    try:
        if query:
            search_req = {
                "filter_groups": [{
                    "filters": [{
                        "propertyName": "name",
                        "operator": "CONTAINS_TOKEN",
                        "value": query
                    }]
                }],
                "limit": limit,
                "after": str(offset) if offset else None
            }
            resp = client.crm.companies.search_api.do_search(public_object_search_request=search_req)
        else:
            resp = client.crm.companies.basic_api.get_page(
                limit=min(limit, 100),
                after=str(offset) if offset else None,
                properties=["name", "domain", "industry", "phone", "address", "city", "state", "zip",
                            "country", "numberofemployees", "annualrevenue", "lifecyclestage",
                            "hs_lead_status", "createdate"]
            )
        companies = [_normalize(c) for c in resp.results]
        return {"success": True, "data": companies, "total": getattr(resp, "total", len(companies)), "has_more": len(companies) >= limit}
    except Exception as e:
        return {"success": False, "error": str(e), "data": []}


def get_company(client: HubSpot, company_id: str) -> Dict[str, Any]:
    """Get a single HubSpot company."""
    try:
        company = client.crm.companies.basic_api.get_by_id(
            company_id=company_id,
            properties=["name", "domain", "industry", "phone", "address", "city", "state", "zip",
                        "country", "numberofemployees", "annualrevenue", "lifecyclestage",
                        "hs_lead_status", "createdate", "lastmodifieddate"]
        )
        return {"success": True, "data": _normalize_with_associations(company)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def create_company(client: HubSpot, props: Dict[str, Any]) -> Dict[str, Any]:
    """Create a HubSpot company."""
    try:
        inp = CompanyInput(properties=props)
        company = client.crm.companies.basic_api.create(simple_public_object_input=inp)
        return {"success": True, "data": _normalize(company)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def update_company(client: HubSpot, company_id: str, props: Dict[str, Any]) -> Dict[str, Any]:
    """Update a HubSpot company."""
    try:
        inp = CompanyInput(properties=props)
        company = client.crm.companies.basic_api.update(company_id=company_id, simple_public_object_input=inp)
        return {"success": True, "data": _normalize(company)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def delete_company(client: HubSpot, company_id: str) -> Dict[str, Any]:
    """Archive a HubSpot company."""
    try:
        client.crm.companies.basic_api.archive(company_id=company_id)
        return {"success": True, "message": f"Company {company_id} archived"}
    except Exception as e:
        return {"success": False, "error": str(e)}


# ─── Deals ────────────────────────────────────────────────────────────────────

def search_deals(client: HubSpot, query: str = "", stage_id: str = "", limit: int = 50, offset: int = 0) -> Dict[str, Any]:
    """Search HubSpot deals."""
    try:
        filters = []
        if query:
            filters.append({"propertyName": "dealname", "operator": "CONTAINS_TOKEN", "value": query})
        if stage_id:
            filters.append({"propertyName": "dealstage", "operator": "EQ", "value": stage_id})

        if filters:
            search_req = {
                "filter_groups": [{"filters": filters}],
                "limit": limit,
                "after": str(offset) if offset else None,
                "sorts": [{"propertyName": "createdate", "direction": "DESCENDING"}]
            }
            resp = client.crm.deals.search_api.do_search(public_object_search_request=search_req)
        else:
            resp = client.crm.deals.basic_api.get_page(
                limit=min(limit, 100),
                after=str(offset) if offset else None,
                properties=["dealname", "amount", "dealstage", "pipeline", "closedate",
                            "createdate", "hs_lastmodifieddate", "dealtype", "hubspot_owner_id"]
            )
        deals = [_normalize(d) for d in resp.results]
        return {"success": True, "data": deals, "total": getattr(resp, "total", len(deals)), "has_more": len(deals) >= limit}
    except Exception as e:
        return {"success": False, "error": str(e), "data": []}


def get_deal(client: HubSpot, deal_id: str) -> Dict[str, Any]:
    """Get a single HubSpot deal."""
    try:
        deal = client.crm.deals.basic_api.get_by_id(
            deal_id=deal_id,
            properties=["dealname", "amount", "dealstage", "pipeline", "closedate",
                        "createdate", "hs_lastmodifieddate", "dealtype", "hubspot_owner_id",
                        "description"]
        )
        return {"success": True, "data": _normalize_with_associations(deal)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def create_deal(client: HubSpot, props: Dict[str, Any]) -> Dict[str, Any]:
    """Create a HubSpot deal."""
    try:
        inp = DealInput(properties=props)
        deal = client.crm.deals.basic_api.create(simple_public_object_input=inp)
        return {"success": True, "data": _normalize(deal)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def update_deal(client: HubSpot, deal_id: str, props: Dict[str, Any]) -> Dict[str, Any]:
    """Update a HubSpot deal."""
    try:
        inp = DealInput(properties=props)
        deal = client.crm.deals.basic_api.update(deal_id=deal_id, simple_public_object_input=inp)
        return {"success": True, "data": _normalize(deal)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def delete_deal(client: HubSpot, deal_id: str) -> Dict[str, Any]:
    """Archive a HubSpot deal."""
    try:
        client.crm.deals.basic_api.archive(deal_id=deal_id)
        return {"success": True, "message": f"Deal {deal_id} archived"}
    except Exception as e:
        return {"success": False, "error": str(e)}


# ─── Products ─────────────────────────────────────────────────────────────────

def search_products(client: HubSpot, query: str = "", limit: int = 50, offset: int = 0) -> Dict[str, Any]:
    """Search HubSpot products."""
    try:
        if query:
            search_req = {
                "filter_groups": [{"filters": [{"propertyName": "name", "operator": "CONTAINS_TOKEN", "value": query}]}],
                "limit": limit, "after": str(offset) if offset else None
            }
            resp = client.crm.products.search_api.do_search(public_object_search_request=search_req)
        else:
            resp = client.crm.products.basic_api.get_page(
                limit=min(limit, 100), after=str(offset) if offset else None,
                properties=["name", "description", "price", "hs_sku"]
            )
        products = [_normalize(p) for p in resp.results]
        return {"success": True, "data": products, "total": getattr(resp, "total", len(products)), "has_more": len(products) >= limit}
    except Exception as e:
        return {"success": False, "error": str(e), "data": []}


def get_product(client: HubSpot, product_id: str) -> Dict[str, Any]:
    """Get a single HubSpot product."""
    try:
        product = client.crm.products.basic_api.get_by_id(product_id=product_id)
        return {"success": True, "data": _normalize(product)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def create_product(client: HubSpot, props: Dict[str, Any]) -> Dict[str, Any]:
    """Create a HubSpot product."""
    try:
        inp = ProductInput(properties=props)
        product = client.crm.products.basic_api.create(simple_public_object_input=inp)
        return {"success": True, "data": _normalize(product)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def update_product(client: HubSpot, product_id: str, props: Dict[str, Any]) -> Dict[str, Any]:
    """Update a HubSpot product."""
    try:
        inp = ProductInput(properties=props)
        product = client.crm.products.basic_api.update(product_id=product_id, simple_public_object_input=inp)
        return {"success": True, "data": _normalize(product)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def delete_product(client: HubSpot, product_id: str) -> Dict[str, Any]:
    """Archive a HubSpot product."""
    try:
        client.crm.products.basic_api.archive(product_id=product_id)
        return {"success": True, "message": f"Product {product_id} archived"}
    except Exception as e:
        return {"success": False, "error": str(e)}


# ─── Tickets ──────────────────────────────────────────────────────────────────

def search_tickets(client: HubSpot, query: str = "", status: str = "", limit: int = 50, offset: int = 0) -> Dict[str, Any]:
    """Search HubSpot tickets."""
    try:
        filters = []
        if query:
            filters.append({"propertyName": "subject", "operator": "CONTAINS_TOKEN", "value": query})
        if status:
            filters.append({"propertyName": "hs_ticket_status", "operator": "EQ", "value": status})

        if filters:
            search_req = {
                "filter_groups": [{"filters": filters}],
                "limit": limit, "after": str(offset) if offset else None,
                "sorts": [{"propertyName": "createdate", "direction": "DESCENDING"}]
            }
            resp = client.crm.tickets.search_api.do_search(public_object_search_request=search_req)
        else:
            resp = client.crm.tickets.basic_api.get_page(
                limit=min(limit, 100), after=str(offset) if offset else None,
                properties=["subject", "content", "hs_ticket_status", "hs_pipeline",
                            "hs_ticket_priority", "hubspot_owner_id", "createdate"]
            )
        tickets = [_normalize(t) for t in resp.results]
        return {"success": True, "data": tickets, "total": getattr(resp, "total", len(tickets)), "has_more": len(tickets) >= limit}
    except Exception as e:
        return {"success": False, "error": str(e), "data": []}


def get_ticket(client: HubSpot, ticket_id: str) -> Dict[str, Any]:
    """Get a single HubSpot ticket."""
    try:
        ticket = client.crm.tickets.basic_api.get_by_id(ticket_id=ticket_id)
        return {"success": True, "data": _normalize_with_associations(ticket)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def create_ticket(client: HubSpot, props: Dict[str, Any]) -> Dict[str, Any]:
    """Create a HubSpot ticket."""
    try:
        inp = TicketInput(properties=props)
        ticket = client.crm.tickets.basic_api.create(simple_public_object_input=inp)
        return {"success": True, "data": _normalize(ticket)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def update_ticket(client: HubSpot, ticket_id: str, props: Dict[str, Any]) -> Dict[str, Any]:
    """Update a HubSpot ticket."""
    try:
        inp = TicketInput(properties=props)
        ticket = client.crm.tickets.basic_api.update(ticket_id=ticket_id, simple_public_object_input=inp)
        return {"success": True, "data": _normalize(ticket)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def delete_ticket(client: HubSpot, ticket_id: str) -> Dict[str, Any]:
    """Archive a HubSpot ticket."""
    try:
        client.crm.tickets.basic_api.archive(ticket_id=ticket_id)
        return {"success": True, "message": f"Ticket {ticket_id} archived"}
    except Exception as e:
        return {"success": False, "error": str(e)}


# ─── Orders ───────────────────────────────────────────────────────────────────

def search_orders(client: HubSpot, query: str = "", stage_id: str = "", limit: int = 50, offset: int = 0) -> Dict[str, Any]:
    """Search HubSpot orders (custom CRM object)."""
    try:
        if query or stage_id:
            filters = []
            if query:
                filters.append({"propertyName": "hs_order_name", "operator": "CONTAINS_TOKEN", "value": query})
            if stage_id:
                filters.append({"propertyName": "hs_order_stage", "operator": "EQ", "value": stage_id})

            search_req = {
                "filter_groups": [{"filters": filters}],
                "limit": limit,
                "after": str(offset) if offset else None,
                "sorts": [{"propertyName": "createdate", "direction": "DESCENDING"}]
            }
            resp = client.crm.objects.search_api.do_search("orders", public_object_search_request=search_req)
        else:
            resp = client.crm.objects.basic_api.get_page(
                "orders",
                limit=min(limit, 100),
                after=str(offset) if offset else None,
                properties=["hs_order_name", "hs_order_stage", "hs_order_total_price",
                            "hs_order_source_store", "hs_order_status", "createdate",
                            "hs_lastmodifieddate", "hubspot_owner_id"]
            )
        orders = [_normalize(o) for o in resp.results]
        return {"success": True, "data": orders, "total": getattr(resp, "total", len(orders)), "has_more": len(orders) >= limit}
    except Exception as e:
        return {"success": False, "error": str(e), "data": []}


def get_order(client: HubSpot, order_id: str) -> Dict[str, Any]:
    """Get a single HubSpot order."""
    try:
        order = client.crm.objects.basic_api.get_by_id(
            "orders",
            order_id=order_id,
            properties=["hs_order_name", "hs_order_stage", "hs_order_total_price",
                        "hs_order_source_store", "hs_order_status", "createdate",
                        "hs_lastmodifieddate", "hubspot_owner_id", "hs_order_description"]
        )
        return {"success": True, "data": _normalize_with_associations(order)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def create_order(client: HubSpot, props: Dict[str, Any]) -> Dict[str, Any]:
    """Create a HubSpot order."""
    try:
        from hubspot.crm.objects import SimplePublicObjectInput as ObjectInput
        inp = ObjectInput(properties=props)
        order = client.crm.objects.basic_api.create("orders", simple_public_object_input_for_create=inp)
        return {"success": True, "data": _normalize(order)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def update_order(client: HubSpot, order_id: str, props: Dict[str, Any]) -> Dict[str, Any]:
    """Update a HubSpot order."""
    try:
        from hubspot.crm.objects import SimplePublicObjectInput as ObjectInput
        inp = ObjectInput(properties=props)
        order = client.crm.objects.basic_api.update("orders", order_id, simple_public_object_input=inp)
        return {"success": True, "data": _normalize(order)}
    except Exception as e:
        return {"success": False, "error": str(e)}


def delete_order(client: HubSpot, order_id: str) -> Dict[str, Any]:
    """Archive a HubSpot order."""
    try:
        client.crm.objects.basic_api.archive("orders", order_id)
        return {"success": True, "message": f"Order {order_id} archived"}
    except Exception as e:
        return {"success": False, "error": str(e)}


# ─── Pipelines & Stages ───────────────────────────────────────────────────────

def get_deal_pipelines(client: HubSpot) -> Dict[str, Any]:
    """Get all deal pipelines and stages."""
    try:
        pipelines = client.crm.pipelines.pipelines_api.get_all("deals")
        result = []
        for p in pipelines.results:
            stages = [{"id": s.id, "label": s.label, "display_order": s.display_order,
                       "probability": getattr(s, "probability", None),
                       "closed_won": getattr(s, "closed_won", False)}
                      for s in p.stages]
            result.append({"id": p.id, "label": p.label, "stages": stages})
        return {"success": True, "data": result}
    except Exception as e:
        return {"success": False, "error": str(e)}


def get_ticket_pipelines(client: HubSpot) -> Dict[str, Any]:
    """Get all ticket pipelines and stages."""
    try:
        pipelines = client.crm.pipelines.pipelines_api.get_all("tickets")
        result = []
        for p in pipelines.results:
            stages = [{"id": s.id, "label": s.label, "display_order": s.display_order}
                      for s in p.stages]
            result.append({"id": p.id, "label": p.label, "stages": stages})
        return {"success": True, "data": result}
    except Exception as e:
        return {"success": False, "error": str(e)}


def get_order_pipelines(client: HubSpot) -> Dict[str, Any]:
    """Get all order pipelines and stages."""
    try:
        pipelines = client.crm.pipelines.pipelines_api.get_all("orders")
        result = []
        for p in pipelines.results:
            stages = [{"id": s.id, "label": s.label, "display_order": s.display_order}
                      for s in p.stages]
            result.append({"id": p.id, "label": p.label, "stages": stages})
        return {"success": True, "data": result}
    except Exception as e:
        return {"success": False, "error": str(e)}


# ─── Owners ───────────────────────────────────────────────────────────────────

def get_owners(client: HubSpot) -> Dict[str, Any]:
    """Get all HubSpot owners (users)."""
    try:
        owners = client.crm.owners.owners_api.get_page()
        result = [{"id": o.id, "email": o.email, "first_name": o.first_name,
                   "last_name": o.last_name, "user_id": getattr(o, "user_id", None)}
                  for o in owners.results]
        return {"success": True, "data": result}
    except Exception as e:
        return {"success": False, "error": str(e)}


# ─── Stats ────────────────────────────────────────────────────────────────────

def get_stats(client: HubSpot) -> Dict[str, Any]:
    """Get aggregate HubSpot statistics."""
    try:
        contacts_resp = client.crm.contacts.search_api.do_search(public_object_search_request={"limit": 1})
        companies_resp = client.crm.companies.search_api.do_search(public_object_search_request={"limit": 1})
        deals_resp = client.crm.deals.search_api.do_search(public_object_search_request={"limit": 1})
        products_resp = client.crm.products.search_api.do_search(public_object_search_request={"limit": 1})
        tickets_resp = client.crm.tickets.search_api.do_search(public_object_search_request={"limit": 1})
        orders_resp = client.crm.objects.search_api.do_search("orders", public_object_search_request={"limit": 1})

        # Get deal pipeline value
        deals_page = client.crm.deals.basic_api.get_page(limit=100, properties=["amount", "dealstage"])
        total_deal_value = sum(float(d.properties.get("amount", 0) or 0) for d in deals_page.results)

        return {
            "success": True,
            "data": {
                "total_contacts": getattr(contacts_resp, "total", 0),
                "total_companies": getattr(companies_resp, "total", 0),
                "total_deals": getattr(deals_resp, "total", 0),
                "total_products": getattr(products_resp, "total", 0),
                "total_tickets": getattr(tickets_resp, "total", 0),
                "total_orders": getattr(orders_resp, "total", 0),
                "total_deal_value": round(total_deal_value, 2),
            }
        }
    except Exception as e:
        return {"success": False, "error": str(e)}
