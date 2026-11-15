"""Helpers for page/page_size/total admin list endpoints."""

from typing import Any

from fastapi import Query
from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

DEFAULT_PAGE_SIZE = 25
MAX_PAGE_SIZE = 100


class PageParams:
    """FastAPI dependency: `?page=1&page_size=25` (page_size capped at 100)."""

    def __init__(
        self,
        page: int = Query(default=1, ge=1),
        page_size: int = Query(default=DEFAULT_PAGE_SIZE, ge=1, le=MAX_PAGE_SIZE),
    ) -> None:
        self.page = page
        self.page_size = page_size

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size


async def count_rows(db: AsyncSession, query: Select[Any]) -> int:
    """Total rows `query` would return, ignoring its ORDER BY / LIMIT."""
    subquery = query.order_by(None).limit(None).offset(None).subquery()
    return await db.scalar(select(func.count()).select_from(subquery)) or 0


async def paginate_scalars(
    db: AsyncSession, query: Select[Any], params: PageParams
) -> tuple[list[Any], int]:
    """(rows on the requested page, total row count) for an ORM select."""
    total = await count_rows(db, query)
    rows = list(await db.scalars(query.offset(params.offset).limit(params.page_size)))
    return rows, total
