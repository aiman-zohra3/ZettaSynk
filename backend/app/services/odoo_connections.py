"""
Multi-Odoo Connection Manager
Reads connection configs from Supabase and provides a pool of OdooClient instances.
"""
import logging
import threading
from typing import Dict, List, Optional, Any
import requests
from app.config import settings
from app.services.cache import get_cache, set_cache, delete_cache, clear_cache

logger = logging.getLogger(__name__)

_BASE = (settings.SUPABASE_URL or "").rstrip("/")
_KEY  = settings.SUPABASE_KEY or ""


def _sb_headers() -> Dict[str, str]:
    return {
        "apikey": _KEY,
        "Authorization": f"Bearer {_KEY}",
        "Content-Type": "application/json",
    }


# ──────────────────────────────────────────────
# Supabase CRUD helpers
# ──────────────────────────────────────────────

def list_connections() -> List[Dict]:
    """Fetch all rows from odoo_connections table."""
    # cache the list for a short TTL to avoid hitting Supabase repeatedly
    cached = get_cache("odoo_connections.list")
    if cached is not None:
        return cached
    try:
        r = requests.get(
            f"{_BASE}/rest/v1/odoo_connections?order=created_at.asc",
            headers={**_sb_headers(), "Prefer": "return=representation"},
            timeout=5,
        )
        rows = r.json() if r.ok else []
        try:
            set_cache("odoo_connections.list", rows, ttl=30)
        except Exception:
            pass
        return rows
    except Exception as e:
        logger.error("list_connections error: %s", e)
        return []


def get_connection(conn_id: str) -> Optional[Dict]:
    try:
        r = requests.get(
            f"{_BASE}/rest/v1/odoo_connections?id=eq.{conn_id}",
            headers={**_sb_headers(), "Prefer": "return=representation"},
            timeout=5,
        )
        rows = r.json() if r.ok else []
        return rows[0] if rows else None
    except Exception as e:
        logger.error("get_connection error: %s", e)
        return None


def create_connection(data: Dict) -> Optional[Dict]:
    try:
        r = requests.post(
            f"{_BASE}/rest/v1/odoo_connections",
            json=data,
            headers={**_sb_headers(), "Prefer": "return=representation"},
            timeout=5,
        )
        rows = r.json() if r.ok else []
        # Invalidate cached list so callers will refresh
        delete_cache("odoo_connections.list")
        # clear other caches to ensure new connection is picked up
        try:
            clear_cache()
        except Exception:
            pass
        return rows[0] if rows else None
    except Exception as e:
        logger.error("create_connection error: %s", e)
        return None


def update_connection(conn_id: str, patch: Dict) -> bool:
    try:
        r = requests.patch(
            f"{_BASE}/rest/v1/odoo_connections?id=eq.{conn_id}",
            json=patch,
            headers={**_sb_headers(), "Prefer": "return=minimal"},
            timeout=5,
        )
        # Invalidate cache so updated connection state is reloaded
        delete_cache("odoo_connections.list")
        try:
            clear_cache()
        except Exception:
            pass
        return r.ok
    except Exception as e:
        logger.error("update_connection error: %s", e)
        return False


def delete_connection(conn_id: str) -> bool:
    try:
        r = requests.delete(
            f"{_BASE}/rest/v1/odoo_connections?id=eq.{conn_id}",
            headers={**_sb_headers(), "Prefer": "return=minimal"},
            timeout=5,
        )
        # Invalidate cache when a connection is removed
        delete_cache("odoo_connections.list")
        try:
            clear_cache()
        except Exception:
            pass
        return r.ok
    except Exception as e:
        logger.error("delete_connection error: %s", e)
        return False


# ──────────────────────────────────────────────
# Connection Pool — caches live OdooClient instances
# ──────────────────────────────────────────────

_pool_lock = threading.Lock()
_pool: Dict[str, Any] = {}   # conn_id → OdooClient


def _build_client(row: Dict):
    """Create an OdooClient from a connection row. Returns None on failure."""
    try:
        from app.services.odoo_service import OdooClient
        # OdooClient authenticates automatically in __init__ via _connect()
        # short-circuit repeated failures: if this conn recently failed, skip attempting
        from app.services.cache import get_cache, set_cache, delete_cache
        fail_key = f"odoo_conn_fail:{row.get('id') or row.get('name') }"
        if get_cache(fail_key):
            logger.debug("Skipping build for %s due to recent failure", row.get("name"))
            return None

        client = OdooClient(
            url=row["url"],
            db=row["database"],
            username=row["username"],
            password=row["password"],
            timeout=15,
        )
        # If __init__ didn't raise, uid is set and we're connected
        # clear any previous failure marker
        try:
            delete_cache(fail_key)
        except Exception:
            pass
        return client
    except Exception as e:
        logger.warning("Failed to build client for %s: %s", row.get("name"), e)
        # set a short backoff so we don't hammer an unreachable host on startup
        try:
            from app.services.cache import set_cache
            set_cache(f"odoo_conn_fail:{row.get('id') or row.get('name')}", True, ttl=60)
        except Exception:
            pass
        return None


def get_active_clients() -> List[Any]:
    """
    Return a list of live OdooClient instances for all active+connected connections.
    Refreshes the pool from Supabase each call (lightweight — Supabase rows are small).
    """
    with _pool_lock:
        rows = [r for r in list_connections() if r.get("is_active")]
        active_ids = {r["id"] for r in rows}

        # Evict removed connections
        for cid in list(_pool.keys()):
            if cid not in active_ids:
                del _pool[cid]

        # Build new clients for rows not yet in pool
        for row in rows:
            if row["id"] not in _pool:
                client = _build_client(row)
                if client:
                    _pool[row["id"]] = client

        return list(_pool.values())


def get_client_for_model(model_name: str) -> Optional[Any]:
    """
    Return the first active OdooClient that has the given model available.
    Useful for module-specific APIs like inventory (stock.picking).
    """
    clients = get_active_clients()
    for client in clients:
        try:
            # Check if model exists by searching ir.model
            model_ids = client._execute('ir.model', 'search', [('model', '=', model_name)], {})
            if model_ids:
                return client
        except Exception:
            continue
    return None


def test_connection(conn_id: str) -> Dict:
    """
    Try to authenticate an Odoo connection and update its status in Supabase.
    Returns {"success": bool, "message": str}.
    """
    from datetime import datetime, timezone
    row = get_connection(conn_id)
    if not row:
        return {"success": False, "message": "Connection not found"}
    try:
        from app.services.odoo_service import OdooClient
        # OdooClient calls _connect() in __init__ — raises on failure
        client = OdooClient(
            url=row["url"],
            db=row["database"],
            username=row["username"],
            password=row["password"],
            timeout=10,
        )
        uid = client.uid  # set by _connect() after successful authentication
        if uid:
            # Success — invalidate pool entry so it refreshes
            with _pool_lock:
                _pool.pop(conn_id, None)
            update_connection(conn_id, {
                "status": "connected",
                "error_message": None,
                "last_tested_at": datetime.now(timezone.utc).isoformat(),
            })
            return {"success": True, "message": f"Connected successfully (uid={uid})"}
        else:
            update_connection(conn_id, {
                "status": "error",
                "error_message": "Authentication returned no UID — check credentials",
                "last_tested_at": datetime.now(timezone.utc).isoformat(),
            })
            return {"success": False, "message": "Authentication failed — check credentials"}
    except Exception as e:
        msg = str(e)[:300]
        update_connection(conn_id, {
            "status": "error",
            "error_message": msg,
            "last_tested_at": datetime.now(timezone.utc).isoformat(),
        })
        with _pool_lock:
            _pool.pop(conn_id, None)
        return {"success": False, "message": msg}


# ──────────────────────────────────────────────
# Unified data helpers — merge results from all active connections
# ──────────────────────────────────────────────

def fetch_unified(method_name: str, *args, **kwargs) -> List[Any]:
    """
    Call `method_name(*args, **kwargs)` on every active OdooClient,
    concatenate and return all results. Failures per-client are swallowed.
    """
    # try cached result first (cache key built from method + args)
    try:
        key = f"fetch_unified:{method_name}:{repr(args)}:{repr(sorted(kwargs.items()))}"
    except Exception:
        key = f"fetch_unified:{method_name}"

    cached = get_cache(key)
    if cached is not None:
        return cached

    results = []
    for client in get_active_clients():
        try:
            fn = getattr(client, method_name, None)
            if fn:
                data = fn(*args, **kwargs)
                if isinstance(data, list):
                    results.extend(data)
                elif data is not None:
                    results.append(data)
        except Exception as e:
            logger.warning("fetch_unified %s error: %s", method_name, e)

    try:
        set_cache(key, results, ttl=15)
    except Exception:
        pass
    return results


def aggregate_stats(method_name: str, *args, **kwargs) -> Dict:
    """
    Call `method_name(*args, **kwargs)` on every active OdooClient,
    merge dicts by summing numeric values.
    """
    try:
        key = f"aggregate_stats:{method_name}:{repr(args)}:{repr(sorted(kwargs.items()))}"
    except Exception:
        key = f"aggregate_stats:{method_name}"

    cached = get_cache(key)
    if cached is not None:
        return cached

    merged: Dict = {}
    for client in get_active_clients():
        try:
            fn = getattr(client, method_name, None)
            if fn:
                data = fn(*args, **kwargs)
                if isinstance(data, dict):
                    for k, v in data.items():
                        if isinstance(v, (int, float)):
                            merged[k] = merged.get(k, 0) + v
                        else:
                            merged.setdefault(k, v)
        except Exception as e:
            logger.warning("aggregate_stats %s error: %s", method_name, e)

    try:
        set_cache(key, merged, ttl=15)
    except Exception:
        pass
    return merged
