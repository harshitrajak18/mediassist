from fastapi import FastAPI
from contextlib import asynccontextmanager
from database import engine
from models import Base
from routers import retell_functions, retell_webhooks, llm_websocket
from seed import generate_future_slots
from scheduler import start_scheduler, shutdown_scheduler


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables on startup if they don't exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Auto-generate future slots on every restart (idempotent)
    print("[*] Generating future appointment slots...")
    await generate_future_slots(days_ahead=30)

    # Start APScheduler + warm the slot cache (7 days pre-loaded)
    await start_scheduler()

    yield

    # Graceful shutdown
    await shutdown_scheduler()

app = FastAPI(
    title="Clinic Retell AI Backend",
    description="Backend integration for Retell AI voice agent — appointment booking, patient summaries, transcript storage.",
    version="1.0.0",
    lifespan=lifespan,
)

app.include_router(retell_functions.router)
app.include_router(retell_webhooks.router)
app.include_router(llm_websocket.router)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/cache/stats")
async def cache_stats():
    """Inspect the current state of the in-memory slot cache."""
    from slot_cache import slot_cache
    return slot_cache.stats
