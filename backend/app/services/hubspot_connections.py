"""
HubSpot Connection Management
Stores and manages HubSpot account connections (OAuth tokens / Private App tokens).
Uses Supabase REST API for persistence (matching Odoo pattern), with caching.
"""

import uuid
import logging
import requests
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone

from app.config import settings
from app.services.cache import get_cache, set_cache, delete_cache

logger = logging.getLogger(__name__)

# ─── Supabase REST API setup (matching Odoo pattern) ─────────────────────────
_BASE = (settings.SUPABASE_URL or "").rstrip("/")
_KEY = settings.SUPABASE_KEY or ""
TABLE = "hubspot_connections"


def _sb_headers() -> Dict[str, str]:
    return {
        "apikey": _KEY,
        "Authorization": f"Bearer {_KEY}",
        "Content-Type": "application/json",
    }


# ─── CRUD ─────────────────────────────────────────────────────────────────────

def list_connections() -> List[Dict[str, Any]]:
    """List all HubSpot connections from Supabase (cached for 30s)."""
    cached = get_cache("hubspot_connections.list")
    if cached is not None:
        logger.info(f"list_connections: returning {len(cached)} cached connections")
        return cached

    if not _BASE or not _KEY:
        logger.warning("Supabase credentials not configured for HubSpot connections")
        return []

    try:
        r = requests.get(
            f"{_BASE}/rest/v1/{TABLE}?order=created_at.desc",
            headers=_sb_headers(),
            timeout=5,
        )
        if r.ok:
            rows = r.json()
            logger.info(f"list_connections: fetched {len(rows)} connections from Supabase")
            for row in rows:
                logger.info(f"  - id={row.get('id')}, name={row.get('name')}, is_active={row.get('is_active')}, has_token={bool(row.get('access_token'))}")
        else:
            rows = []
            logger.warning(f"list_connections: Supabase returned {r.status_code}: {r.text[:200]}")
        try:
            set_cache("hubspot_connections.list", rows, ttl=30)
        except Exception:
            pass
        return rows
    except Exception as e:
        logger.error("list_connections error: %s", e, exc_info=True)
        return []


def get_connection(conn_id: str) -> Optional[Dict[str, Any]]:
    """Get a single connection by ID from Supabase."""
    if not _BASE or not _KEY:
        return None

    try:
        r = requests.get(
            f"{_BASE}/rest/v1/{TABLE}?id=eq.{conn_id}",
            headers={**_sb_headers(), "Prefer": "return=representation"},
            timeout=5,
        )
        rows = r.json() if r.ok else []
        return rows[0] if rows else None
    except Exception as e:
        logger.error("get_connection error: %s", e)
        return None


def create_connection(data: Dict[str, Any]) -> Dict[str, Any]:
    """Create a new HubSpot connection in Supabase."""
    if not _BASE or not _KEY:
        return {"success": False, "error": "Supabase not configured"}

    row = {
        "name": data.get("name", "HubSpot Account"),
        "access_token": data["access_token"],
        "account_name": data.get("account_name", ""),
        "portal_id": data.get("portal_id", ""),
        "is_active": data.get("is_active", True),
    }

    try:
        r = requests.post(
            f"{_BASE}/rest/v1/{TABLE}",
            json=row,
            headers={**_sb_headers(), "Prefer": "return=representation"},
            timeout=5,
        )
        rows = r.json() if r.ok else []
        if rows:
            delete_cache("hubspot_connections.list")
            return {"success": True, "data": rows[0]}
        return {"success": False, "error": "Insert returned no data"}
    except Exception as e:
        logger.error("create_connection error: %s", e)
        return {"success": False, "error": str(e)}


def update_connection(conn_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    """Update a HubSpot connection in Supabase."""
    if not _BASE or not _KEY:
        return {"success": False, "error": "Supabase not configured"}

    updates = {k: v for k, v in data.items() if k in ("name", "access_token", "account_name", "portal_id", "is_active")}
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()

    try:
        r = requests.patch(
            f"{_BASE}/rest/v1/{TABLE}?id=eq.{conn_id}",
            json=updates,
            headers={**_sb_headers(), "Prefer": "return=representation"},
            timeout=5,
        )
        rows = r.json() if r.ok else []
        if rows:
            delete_cache("hubspot_connections.list")
            return {"success": True, "data": rows[0]}
        return {"success": False, "error": "Update returned no data"}
    except Exception as e:
        logger.error("update_connection error: %s", e)
        return {"success": False, "error": str(e)}


def delete_connection(conn_id: str) -> Dict[str, Any]:
    """Delete a HubSpot connection from Supabase."""
    if not _BASE or not _KEY:
        return {"success": False, "error": "Supabase not configured"}

    try:
        r = requests.delete(
            f"{_BASE}/rest/v1/{TABLE}?id=eq.{conn_id}",
            headers={**_sb_headers(), "Prefer": "return=minimal"},
            timeout=5,
        )
        if r.ok or r.status_code == 204:
            delete_cache("hubspot_connections.list")
            return {"success": True, "message": f"Connection {conn_id} deleted"}
        return {"success": False, "error": f"Delete failed: {r.status_code}"}
    except Exception as e:
        logger.error("delete_connection error: %s", e)
        return {"success": False, "error": str(e)}


def toggle_connection(conn_id: str) -> Dict[str, Any]:
    """Toggle a connection active/inactive in Supabase."""
    conn = get_connection(conn_id)
    if not conn:
        return {"success": False, "error": "Connection not found"}

    new_state = not conn.get("is_active", True)
    return update_connection(conn_id, {"is_active": new_state})


def get_active_tokens() -> Dict[str, str]:
    """Return {conn_id: access_token} for all active connections."""
    conns = list_connections()
    tokens = {c["id"]: c["access_token"] for c in conns if c.get("is_active") and c.get("access_token")}
    logger.info(f"get_active_tokens: {len(conns)} total connections, {len(tokens)} active with tokens")
    return tokens


def test_connection(access_token: str) -> Dict[str, Any]:
    """Test a HubSpot access token by fetching account info."""
    try:
        from hubspot import HubSpot
        client = HubSpot(access_token=access_token)
        # Test by fetching contacts - if this works, token is valid
        contacts = client.crm.contacts.basic_api.get_page(limit=1)
        # Get portal_id from client config
        portal_id = ""
        try:
            # Try to get account info via settings API
            settings_resp = client.settings.settings_api.get_all()
            if hasattr(settings_resp, "portal_id"):
                portal_id = str(settings_resp.portal_id)
        except Exception:
            pass
        
        return {
            "success": True,
            "message": "Connection successful",
            "portal_id": portal_id,
            "contact_count": getattr(contacts, "total", 0),
        }
    except Exception as e:
        return {"success": False, "error": str(e)}
