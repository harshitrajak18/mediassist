from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from config import settings

_connect_args: dict = {}
_engine_kwargs: dict = {}

if "neon.tech" in settings.database_url or "postgresql" in settings.database_url:
    _connect_args["ssl"] = True
    _engine_kwargs["pool_size"] = 5
    _engine_kwargs["max_overflow"] = 10

engine = create_async_engine(
    settings.database_url,
    echo=False,
    connect_args=_connect_args,
    **_engine_kwargs,
)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session