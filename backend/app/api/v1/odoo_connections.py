"""Odoo Multi-Connection Management API"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timezone

from app.services.odoo_connections import (
    list_connections, get_connection, create_connection,
    update_connection, delete_connection, test_connection,
    _pool,
)

router = APIRouter()


# ── Request models ────────────────────────────────────────────────────────────

class OdooConnectionCreate(BaseModel):
    name: str
    url: str
    database: str
    username: str
    password: str
    is_active: bool = True


class OdooConnectionUpdate(BaseModel):
    name: Optional[str] = None
    url: Optional[str] = None
    database: Optional[str] = None
    username: Optional[str] = None
    password: Optional[str] = None
    is_active: Optional[bool] = None


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/odoo-connections")
def list_odoo_connections():
    """List all stored Odoo connections (passwords masked)."""
    rows = list_connections()
    # Mask passwords before returning
    safe = []
    for r in rows:
        r2 = dict(r)
        r2["password"] = "••••••••" if r2.get("password") else ""
        safe.append(r2)
    return {"success": True, "connections": safe, "total": len(safe)}


@router.post("/odoo-connections")
def add_odoo_connection(body: OdooConnectionCreate):
    """Add a new Odoo connection and immediately test it."""
    # Normalise URL
    url = body.url.rstrip("/")
    if not url.startswith(("http://", "https://")):
        url = f"https://{url}"

    row = create_connection({
        "name":      body.name,
        "url":       url,
        "database":  body.database,
        "username":  body.username,
        "password":  body.password,
        "is_active": body.is_active,
        "status":    "pending",
    })
    if not row:
        raise HTTPException(status_code=500, detail="Failed to save connection to Supabase")

    # Auto-test after creation
    result = test_connection(row["id"])
    return {
        "success": True,
        "connection": {**row, "password": "••••••••"},
        "test": result,
    }


@router.put("/odoo-connections/{conn_id}")
def edit_odoo_connection(conn_id: str, body: OdooConnectionUpdate):
    """Update an existing Odoo connection."""
    patch = body.model_dump(exclude_none=True)
    if "url" in patch:
        url = patch["url"].rstrip("/")
        if not url.startswith(("http://", "https://")):
            url = f"https://{url}"
        patch["url"] = url

    ok = update_connection(conn_id, patch)
    if not ok:
        raise HTTPException(status_code=404, detail="Connection not found")

    # Evict from pool so it reconnects with new creds
    _pool.pop(conn_id, None)
    return {"success": True, "message": "Connection updated"}


@router.delete("/odoo-connections/{conn_id}")
def remove_odoo_connection(conn_id: str):
    """Delete an Odoo connection."""
    ok = delete_connection(conn_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Connection not found")
    _pool.pop(conn_id, None)
    return {"success": True, "message": "Connection deleted"}


@router.post("/odoo-connections/{conn_id}/test")
def test_odoo_connection(conn_id: str):
    """Test connectivity for a stored Odoo connection."""
    result = test_connection(conn_id)
    return {"success": result["success"], "message": result["message"]}


@router.post("/odoo-connections/{conn_id}/toggle")
def toggle_odoo_connection(conn_id: str):
    """Toggle is_active for a connection."""
    row = get_connection(conn_id)
    if not row:
        raise HTTPException(status_code=404, detail="Connection not found")
    new_active = not row.get("is_active", True)
    update_connection(conn_id, {"is_active": new_active})
    if not new_active:
        _pool.pop(conn_id, None)
    return {"success": True, "is_active": new_active}
