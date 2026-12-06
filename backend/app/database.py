from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.config import get_settings

settings = get_settings()

# Bigger than SQLAlchemy's default (5 + 10 overflow), which ran out under
# traffic bursts and failed whole pages with TimeoutError. Postgres allows
# 100 connections; this single process uses at most 30. pre_ping drops
# connections Postgres closed (e.g. after a restart) instead of erroring.
engine = create_async_engine(
    settings.database_url,
    echo=False,
    # One app process; Postgres allows 100 connections. Sized for traffic
    # bursts (crawlers) that exhausted 10+20 on 3 and 5 Dec (P6-21).
    pool_size=20,
    max_overflow=30,
    pool_timeout=20,
    pool_pre_ping=True,
    pool_recycle=1800,
)
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session
