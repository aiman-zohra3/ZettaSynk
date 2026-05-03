"""
Supabase Sync — writes workflow data to Supabase so the Next.js frontend can read it.

Uses the Supabase REST API via plain `requests` (no supabase-py needed).
Failures are logged but never raise so in-memory storage always succeeds first.
"""
import logging
from typing import Any, Dict, Optional
import requests
from app.config import settings

logger = logging.getLogger(__name__)

_BASE   = (settings.SUPABASE_URL or "").rstrip("/")
_KEY    = settings.SUPABASE_KEY or ""
_ENABLED = bool(_BASE and _KEY)

if not _ENABLED:
    logger.warning("Supabase sync disabled — SUPABASE_URL / SUPABASE_KEY not set in .env")


def _headers() -> Dict[str, str]:
    return {
        "apikey": _KEY,
        "Authorization": f"Bearer {_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
    }


def _post(table: str, payload: Dict[str, Any]) -> bool:
    """POST a single row to a Supabase table. Returns True on success."""
    if not _ENABLED:
        return False
    try:
        resp = requests.post(
            f"{_BASE}/rest/v1/{table}",
            json=payload,
            headers=_headers(),
            timeout=5,
        )
        if resp.status_code not in (200, 201):
            logger.error("Supabase %s insert failed %s: %s", table, resp.status_code, resp.text[:200])
            return False
        return True
    except Exception as exc:
        logger.error("Supabase sync error (%s): %s", table, exc)
        return False


def push_log(
    workflow_id: str,
    workflow_name: str,
    status: str,
    message: str,
    execution_time: float,
    details: Optional[Dict[str, Any]] = None,
) -> bool:
    """Write a workflow execution log to Supabase `workflow_logs`."""
    payload: Dict[str, Any] = {
        "workflow_id":     workflow_id,
        "workflow_name":   workflow_name,
        "status":          status.upper() if status else status,
        "message":         message,
        "execution_time":  round(execution_time, 4),
    }
    if details:
        payload["details"] = details
    return _post("workflow_logs", payload)


def push_followup(
    workflow_id: str,
    lead_id: Any,
    lead_name: str,
    follow_up_date: str,
    follow_up_time: str,
) -> bool:
    """Write a CRM follow-up to Supabase `workflow_followups`."""
    payload: Dict[str, Any] = {
        "workflow_id":    workflow_id,
        "lead_id":        str(lead_id) if lead_id else None,
        "lead_name":      lead_name,
        "follow_up_date": follow_up_date,
        "follow_up_time": follow_up_time,
        "completed":      False,
    }
    return _post("workflow_followups", payload)


def push_inventory_alert(
    workflow_id: str,
    product_id: int,
    product_name: str,
    message: str,
) -> bool:
    """Write an inventory alert to Supabase `workflow_inventory_alerts`."""
    payload: Dict[str, Any] = {
        "workflow_id":  workflow_id,
        "product_id":   product_id,
        "product_name": product_name,
        "message":      message,
        "resolved":     False,
    }
    return _post("workflow_inventory_alerts", payload)


def increment_workflow_stats(workflow_id: str, success: bool) -> bool:
    """Increment total_runs + success/failure count on the Supabase `workflows` row."""
    if not _ENABLED:
        return False
    try:
        # Fetch current row
        resp = requests.get(
            f"{_BASE}/rest/v1/workflows?id=eq.{workflow_id}&select=total_runs,success_count,failure_count",
            headers={**_headers(), "Prefer": "return=representation"},
            timeout=5,
        )
        rows = resp.json() if resp.ok else []
        if not rows:
            return False
        row = rows[0]
        patch = {
            "total_runs":     (row.get("total_runs") or 0) + 1,
            "success_count":  (row.get("success_count") or 0) + (1 if success else 0),
            "failure_count":  (row.get("failure_count") or 0) + (0 if success else 1),
        }
        r2 = requests.patch(
            f"{_BASE}/rest/v1/workflows?id=eq.{workflow_id}",
            json=patch,
            headers=_headers(),
            timeout=5,
        )
        return r2.ok
    except Exception as exc:
        logger.error("Supabase increment_workflow_stats error: %s", exc)
        return False
