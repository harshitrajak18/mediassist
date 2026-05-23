"""
cache.py — Lightweight in-memory TTL cache (no Redis, no extra deps).

Usage:
    from cache import cache

    # Set with TTL (seconds)
    cache.set("slots:2025-01-20", [...], ttl=60)

    # Get — returns None on miss or expiry
    value = cache.get("slots:2025-01-20")

    # Invalidate by exact key
    cache.delete("slots:2025-01-20")

    # Invalidate all keys that start with a prefix
    cache.invalidate_prefix("slots:")

    # Decorator for async functions
    @cache.ttl_cache(ttl=300)
    async def expensive(phone: str) -> str: ...
"""

import time
import asyncio
import functools
from typing import Any


class TTLCache:
    """Thread-safe (asyncio-safe) in-memory key-value store with per-entry TTL."""

    def __init__(self) -> None:
        self._store: dict[str, tuple[Any, float]] = {}  # key → (value, expires_at)

    # ── Core operations ──────────────────────────────────────────────────────

    def set(self, key: str, value: Any, ttl: float = 60.0) -> None:
        """Store *value* under *key* for *ttl* seconds."""
        self._store[key] = (value, time.monotonic() + ttl)

    def get(self, key: str) -> Any | None:
        """Return cached value or None if missing / expired."""
        entry = self._store.get(key)
        if entry is None:
            return None
        value, expires_at = entry
        if time.monotonic() > expires_at:
            del self._store[key]
            return None
        return value

    def delete(self, key: str) -> None:
        """Remove a single key (no-op if absent)."""
        self._store.pop(key, None)

    def invalidate_prefix(self, prefix: str) -> int:
        """Remove all keys starting with *prefix*. Returns the number removed."""
        victims = [k for k in list(self._store) if k.startswith(prefix)]
        for k in victims:
            del self._store[k]
        return len(victims)

    def clear(self) -> None:
        """Wipe the entire cache."""
        self._store.clear()

    def purge_expired(self) -> int:
        """Evict all expired entries. Returns count removed."""
        now = time.monotonic()
        victims = [k for k, (_, exp) in list(self._store.items()) if now > exp]
        for k in victims:
            del self._store[k]
        return len(victims)

    # ── Async decorator ──────────────────────────────────────────────────────

    def ttl_cache(self, ttl: float = 60.0, key_fn=None):
        """
        Decorator that caches the return value of an *async* function.

        By default the cache key is built from all positional and keyword
        arguments.  Pass *key_fn* to override:

            @cache.ttl_cache(ttl=300, key_fn=lambda phone: f"patient:{phone}")
            async def get_patient_summary(phone, db): ...
        """
        def decorator(func):
            @functools.wraps(func)
            async def wrapper(*args, **kwargs):
                if key_fn is not None:
                    cache_key = key_fn(*args, **kwargs)
                else:
                    cache_key = f"{func.__module__}.{func.__qualname__}:{args!r}:{kwargs!r}"

                hit = self.get(cache_key)
                if hit is not None:
                    print(f"   [cache HIT]  {cache_key[:80]}")
                    return hit

                result = await func(*args, **kwargs)
                if result is not None:
                    self.set(cache_key, result, ttl=ttl)
                    print(f"   [cache SET]  {cache_key[:80]}  ttl={ttl}s")
                return result

            # Expose invalidation helpers on the wrapper itself
            wrapper.cache_delete = lambda *args, **kwargs: self.delete(
                key_fn(*args, **kwargs) if key_fn else
                f"{func.__module__}.{func.__qualname__}:{args!r}:{kwargs!r}"
            )
            wrapper.cache_invalidate_prefix = self.invalidate_prefix
            return wrapper
        return decorator


# ── Singleton ────────────────────────────────────────────────────────────────
cache = TTLCache()