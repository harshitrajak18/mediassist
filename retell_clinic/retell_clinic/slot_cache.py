"""
slot_cache.py — Pre-warmed in-memory cache for 7 days of available slots.

Design:
    • On startup (and every N minutes via APScheduler) we query the DB
      for all unbooked slots across the next 7 days and store them as
      simple lists of formatted time strings keyed by date.
    • Voice-agent slot lookups hit this cache first → ~0 ms latency.
    • When a slot is booked we surgically remove it from the in-memory
      list *and* update the DB — no full refresh needed.
    • A periodic scheduler job does a full DB refresh to catch any
      external changes (dashboard bookings, cancellations, etc.).

Usage:
    from slot_cache import slot_cache

    times = slot_cache.get_available("2025-05-01")   # instant
    slot_cache.remove_slot("2025-05-01", "10:30 AM") # after booking
"""

import datetime
import asyncio
import logging
from typing import Optional

from sqlalchemy import select
from database import AsyncSessionLocal
from models import Slot, Doctor

logger = logging.getLogger("slot_cache")


class SlotCache:
    """In-memory cache of available (unbooked) slots for the next 7 days."""

    DAYS_AHEAD = 7  # how many days to keep warm

    def __init__(self) -> None:
        # date-string → sorted list of formatted time strings
        self._store: dict[str, list[str]] = {}
        self._last_refresh: Optional[datetime.datetime] = None
        self._lock = asyncio.Lock()

    # ── Public read API ───────────────────────────────────────────────────

    def get_available(self, date_str: str) -> list[str] | None:
        """
        Return cached available times for *date_str* (YYYY-MM-DD).
        Returns None on cache miss (caller should fall back to DB).
        Returns [] if the date is cached but has no open slots.
        """
        return self._store.get(date_str)

    # ── Surgical invalidation (called after a booking) ────────────────────

    def remove_slot(self, date_str: str, time_str: str) -> None:
        """Remove a single slot from the cache after it's booked."""
        times = self._store.get(date_str)
        if times is None:
            return
        # Normalize: remove leading zero differences, etc.
        try:
            times.remove(time_str)
            logger.info(f"[slot_cache] Removed {time_str} from {date_str}  "
                        f"({len(times)} slots remaining)")
        except ValueError:
            # Time string format mismatch — force a date refresh
            logger.warning(f"[slot_cache] Could not find {time_str} in {date_str} "
                           f"cache — will refresh on next cycle")

    # ── Full refresh from DB ──────────────────────────────────────────────

    async def refresh_all(self) -> None:
        """
        Reload available slots for the next DAYS_AHEAD days from the database.
        Called on startup and periodically by APScheduler.
        """
        async with self._lock:
            today = datetime.date.today()
            new_store: dict[str, list[str]] = {}

            async with AsyncSessionLocal() as db:
                for offset in range(0, self.DAYS_AHEAD + 1):
                    day = today + datetime.timedelta(days=offset)
                    date_str = day.isoformat()  # YYYY-MM-DD

                    stmt = (
                        select(Slot)
                        .join(Doctor)
                        .where(
                            Slot.slot_date == day,
                            Slot.is_booked == False,
                            Doctor.is_active == True,
                        )
                        .order_by(Slot.slot_time)
                    )
                    result = await db.execute(stmt)
                    slots = result.scalars().all()

                    new_store[date_str] = [
                        s.slot_time.strftime("%I:%M %p") for s in slots
                    ]

            # Atomic swap
            self._store = new_store
            self._last_refresh = datetime.datetime.now()

            total = sum(len(v) for v in new_store.values())
            logger.info(
                f"[slot_cache] Refreshed — {total} available slots "
                f"across {len(new_store)} days  "
                f"(next {self.DAYS_AHEAD} days from {today})"
            )
            print(
                f"[slot_cache] ✓ Refreshed — {total} available slots "
                f"across {len(new_store)} days"
            )

    async def refresh_date(self, date_str: str) -> None:
        """Refresh a single date from the DB (e.g. after a cancellation)."""
        try:
            query_date = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            return

        async with AsyncSessionLocal() as db:
            stmt = (
                select(Slot)
                .join(Doctor)
                .where(
                    Slot.slot_date == query_date,
                    Slot.is_booked == False,
                    Doctor.is_active == True,
                )
                .order_by(Slot.slot_time)
            )
            result = await db.execute(stmt)
            slots = result.scalars().all()

        self._store[date_str] = [
            s.slot_time.strftime("%I:%M %p") for s in slots
        ]
        logger.info(f"[slot_cache] Refreshed {date_str} — {len(self._store[date_str])} slots")

    # ── Diagnostics ───────────────────────────────────────────────────────

    @property
    def last_refresh(self) -> Optional[datetime.datetime]:
        return self._last_refresh

    @property
    def stats(self) -> dict:
        return {
            "cached_days": len(self._store),
            "total_slots": sum(len(v) for v in self._store.values()),
            "last_refresh": self._last_refresh.isoformat() if self._last_refresh else None,
            "dates": {k: len(v) for k, v in sorted(self._store.items())},
        }


# ── Singleton ────────────────────────────────────────────────────────────────
slot_cache = SlotCache()
