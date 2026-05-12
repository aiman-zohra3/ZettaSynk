"""
Simple in-memory TTL cache for the backend services.
Thread-safe, intended for short-lived caching to reduce repeated network calls.
"""
import threading
import time
from typing import Any, Optional

_store = {}
_lock = threading.Lock()


def set_cache(key: str, value: Any, ttl: int = 30) -> None:
    expire = time.time() + ttl if ttl and ttl > 0 else None
    with _lock:
        _store[key] = (expire, value)


def get_cache(key: str) -> Optional[Any]:
    with _lock:
        v = _store.get(key)
        if not v:
            return None
        expire, val = v
        if expire is not None and time.time() > expire:
            # expired
            del _store[key]
            return None
        return val


def delete_cache(key: str) -> None:
    with _lock:
        _store.pop(key, None)


def clear_cache() -> None:
    with _lock:
        _store.clear()
