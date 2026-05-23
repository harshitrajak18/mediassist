"""
scheduler.py — APScheduler background jobs for keeping the slot cache warm.

Jobs:
    1. refresh_slot_cache  — Every 5 minutes, re-query the DB for the next 7 days
       of available slots and update the in-memory SlotCache.
    2. purge_old_cache     — Daily at midnight, clean up expired generic TTL cache entries.

Usage (called from main.py lifespan):
    from scheduler import start_scheduler, shutdown_scheduler

    await start_scheduler()   # in lifespan startup
    await shutdown_scheduler() # in lifespan shutdown
"""

import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.cron import CronTrigger

from slot_cache import slot_cache
from cache import cache as ttl_cache

logger = logging.getLogger("scheduler")

_scheduler: AsyncIOScheduler | None = None


# ── Job functions ─────────────────────────────────────────────────────────────

async def _refresh_slot_cache() -> None:
    """Periodic job: reload 7 days of slots from DB → memory."""
    try:
        await slot_cache.refresh_all()
    except Exception as e:
        logger.error(f"[scheduler] Slot cache refresh failed: {e}", exc_info=True)
        print(f"[scheduler] ⚠ Slot cache refresh failed: {e}")


def _purge_ttl_cache() -> None:
    """Periodic job: evict expired entries from the generic TTL cache."""
    removed = ttl_cache.purge_expired()
    if removed:
        logger.info(f"[scheduler] Purged {removed} expired TTL cache entries")


# ── Lifecycle ─────────────────────────────────────────────────────────────────

async def start_scheduler() -> None:
    """
    Initialize and start the APScheduler.
    Also does the first cache warm-up immediately.
    """
    global _scheduler

    _scheduler = AsyncIOScheduler(timezone="Asia/Kolkata")

    # Job 1: Refresh slot cache every 5 minutes
    _scheduler.add_job(
        _refresh_slot_cache,
        trigger=IntervalTrigger(minutes=5),
        id="refresh_slot_cache",
        name="Refresh 7-day slot cache from DB",
        replace_existing=True,
        max_instances=1,
    )

    # Job 2: Purge generic TTL cache daily at midnight
    _scheduler.add_job(
        _purge_ttl_cache,
        trigger=CronTrigger(hour=0, minute=0),
        id="purge_ttl_cache",
        name="Purge expired TTL cache entries",
        replace_existing=True,
    )

    _scheduler.start()
    logger.info("[scheduler] APScheduler started — slot cache refresh every 5 min")
    print("[scheduler] ✓ APScheduler started — slot cache refresh every 5 min")

    # Warm the cache immediately on startup
    await _refresh_slot_cache()


async def shutdown_scheduler() -> None:
    """Gracefully shut down the scheduler."""
    global _scheduler
    if _scheduler:
        _scheduler.shutdown(wait=False)
        logger.info("[scheduler] APScheduler shut down")
        print("[scheduler] ✓ APScheduler shut down")
        _scheduler = None
