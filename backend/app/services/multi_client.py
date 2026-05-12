"""
Multi-client helper — shared across all API routes and MCP tools.
Provides unified data retrieval from ALL active Odoo connections.
"""

import logging
from typing import List, Any

logger = logging.getLogger(__name__)


def get_all_clients() -> List[Any]:
    """Return list of all active OdooClient instances from the connection pool.
    Falls back to the env-configured service if pool is unavailable.
    Raises if no clients available."""
    from app.services.cache import get_cache, set_cache

    # cache the resolved clients (shallow) for a short TTL to avoid repeated pool probes
    cached = get_cache("multi_client.get_all_clients")
    if cached is not None:
        return cached

    results = []
    try:
        try:
            from app.services.odoo_connections import get_active_clients, _pool
            get_active_clients()  # refresh pool
            from app.services.odoo_connections import _pool as pool
            if pool:
                results = list(pool.values())
        except Exception as e:
            logger.warning("Could not load pool: %s", e)

        if not results:
            try:
                from app.services.odoo_service import get_odoo_service
                odoo = get_odoo_service()
                if odoo and odoo.client:
                    results = [odoo.client]
            except Exception:
                pass
    finally:
        try:
            set_cache("multi_client.get_all_clients", results, ttl=10)
        except Exception:
            pass

    return results


def get_all_clients_or_raise():
    """Same as get_all_clients but raises HTTPException if empty."""
    from fastapi import HTTPException
    clients = get_all_clients()
    if not clients:
        raise HTTPException(status_code=503, detail="No Odoo connection available. Add one via Admin → Connectors.")
    return clients
