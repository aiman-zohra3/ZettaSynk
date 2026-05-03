"""Persist workflow logs and counters to disk so they survive backend restarts."""
from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any, Dict, Optional

logger = logging.getLogger(__name__)

# backend/data/workflows_history.json (backend/ is parent of app/)
DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"
DATA_FILE = DATA_DIR / "workflows_history.json"
MAX_LOGS = 5000


def _atomic_write_json(path: Path, payload: Dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".json.tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2, default=str)
    tmp.replace(path)


def load_snapshot() -> Optional[Dict[str, Any]]:
    if not DATA_FILE.is_file():
        return None
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        logger.warning("Could not load workflow history file %s: %s", DATA_FILE, e)
        return None


def save_snapshot(payload: Dict[str, Any]) -> None:
    try:
        logs = payload.get("logs") or []
        if len(logs) > MAX_LOGS:
            payload = {**payload, "logs": logs[-MAX_LOGS:]}
        _atomic_write_json(DATA_FILE, payload)
    except Exception as e:
        logger.error("Could not save workflow history: %s", e)
