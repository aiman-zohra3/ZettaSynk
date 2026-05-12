"""
TTL cache with Redis backend (falls back to in-memory dict if Redis unavailable).
Thread-safe / async-safe for FastAPI.
"""
import json
import time
import threading
import logging
from typing import Any, Optional
from functools import wraps

logger = logging.getLogger(__name__)

# ─── In-memory fallback ──────────────────────────────────────────────────────
_mem_store: dict[str, tuple[Optional[float], Any]] = {}
_mem_lock = threading.Lock()


def _mem_set(key: str, value: Any, ttl: int = 30) -> None:
    expire = time.time() + ttl if ttl and ttl > 0 else None
    with _mem_lock:
        _mem_store[key] = (expire, value)


def _mem_get(key: str) -> Optional[Any]:
    with _mem_lock:
        v = _mem_store.get(key)
        if not v:
            return None
        expire, val = v
        if expire is not None and time.time() > expire:
            del _mem_store[key]
            return None
        return val


def _mem_delete(key: str) -> None:
    with _mem_lock:
        _mem_store.pop(key, None)


def _mem_clear() -> None:
    with _mem_lock:
        _mem_store.clear()


# ─── Redis client (lazy init) ────────────────────────────────────────────────
_redis_client = None
_redis_available = False


def _get_redis():
    """Lazy-init Redis connection. Returns None if unavailable."""
    global _redis_client, _redis_available
    if _redis_client is not None:
        return _redis_client if _redis_available else None

    try:
        import redis
        from app.config import settings

        redis_url = getattr(settings, "REDIS_URL", "redis://localhost:6379/0")
        redis_pw = getattr(settings, "REDIS_PASSWORD", "") or None

        client = redis.from_url(
            redis_url,
            password=redis_pw,
            decode_responses=True,
            socket_connect_timeout=2,
            socket_timeout=2,
        )
        client.ping()
        _redis_client = client
        _redis_available = True
        logger.info("✅ Redis cache connected: %s", redis_url)
        return client
    except Exception as e:
        _redis_available = False
        _redis_client = None
        logger.warning("⚠️ Redis unavailable, using in-memory cache: %s", e)
        return None


# ─── Public API ──────────────────────────────────────────────────────────────

def set_cache(key: str, value: Any, ttl: int = 30) -> None:
    """Store value with TTL. Tries Redis first, falls back to memory."""
    try:
        r = _get_redis()
        if r:
            r.setex(key, ttl, json.dumps(value, default=str))
            return
    except Exception as e:
        logger.debug("Redis set failed, using memory: %s", e)
    _mem_set(key, value, ttl)


def get_cache(key: str) -> Optional[Any]:
    """Get cached value. Tries Redis first, falls back to memory."""
    try:
        r = _get_redis()
        if r:
            val = r.get(key)
            if val is not None:
                return json.loads(val)
            return None
    except Exception as e:
        logger.debug("Redis get failed, using memory: %s", e)
    return _mem_get(key)


def delete_cache(key: str) -> None:
    """Delete a cache key from both Redis and memory."""
    try:
        r = _get_redis()
        if r:
            r.delete(key)
    except Exception:
        pass
    _mem_delete(key)


def clear_cache() -> None:
    """Clear all cache."""
    try:
        r = _get_redis()
        if r:
            for key in r.scan_iter("zettasynk:*"):
                r.delete(key)
    except Exception:
        pass
    _mem_clear()


def delete_pattern(pattern: str) -> None:
    """Delete all keys matching a glob pattern (Redis) or prefix (memory)."""
    try:
        r = _get_redis()
        if r:
            for key in r.scan_iter(pattern):
                r.delete(key)
            return
    except Exception:
        pass
    prefix = pattern.rstrip("*")
    with _mem_lock:
        to_delete = [k for k in _mem_store if k.startswith(prefix)]
        for k in to_delete:
            del _mem_store[k]


# ─── Decorator for sync functions ────────────────────────────────────────────

def cached(ttl: int = 60, key_prefix: str = "zettasynk"):
    """
    Decorator to cache function results.
    Usage:
        @cached(ttl=120, key_prefix="crm")
        def get_crm_stats():
            ...
    Cache key: zettasynk:crm:get_crm_stats:<sorted_kwargs>
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            key_parts = [key_prefix, func.__name__]
            if args:
                key_parts.append(str(args))
            if kwargs:
                key_parts.append(str(sorted(kwargs.items())))
            cache_key = ":".join(key_parts)

            cached_val = get_cache(cache_key)
            if cached_val is not None:
                logger.debug("Cache HIT: %s", cache_key)
                return cached_val

            logger.debug("Cache MISS: %s", cache_key)
            result = func(*args, **kwargs)
            set_cache(cache_key, result, ttl)
            return result
        return wrapper
    return decorator


# ─── Decorator for async functions ───────────────────────────────────────────

def async_cached(ttl: int = 60, key_prefix: str = "zettasynk"):
    """
    Async version of @cached for FastAPI endpoints.
    """
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            key_parts = [key_prefix, func.__name__]
            if args:
                key_parts.append(str(args))
            if kwargs:
                key_parts.append(str(sorted(kwargs.items())))
            cache_key = ":".join(key_parts)

            cached_val = get_cache(cache_key)
            if cached_val is not None:
                logger.debug("Cache HIT: %s", cache_key)
                return cached_val

            logger.debug("Cache MISS: %s", cache_key)
            result = await func(*args, **kwargs)
            set_cache(cache_key, result, ttl)
            return result
        return wrapper
    return decorator


# ─── Cache invalidation helpers ──────────────────────────────────────────────

def invalidate_module(module: str) -> None:
    """Invalidate all cache keys for a module (e.g. 'crm', 'sales')."""
    delete_pattern(f"zettasynk:{module}:*")
    logger.info("🗑️ Cache invalidated for module: %s", module)


def invalidate_dashboard() -> None:
    """Invalidate all dashboard / stats caches."""
    delete_pattern("zettasynk:*stats*")
    delete_pattern("zettasynk:*dashboard*")
    delete_pattern("zettasynk:*pipeline*")
    delete_pattern("zettasynk:*stages*")
    logger.info("🗑️ Dashboard cache invalidated")
