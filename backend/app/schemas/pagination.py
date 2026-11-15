"""Shared envelope for paginated admin list endpoints.

Same shape as the hand-written AdminUserListResponse /
AdminEnrollmentListResponse: the current page's rows plus the total row
count for the whole filtered set, so the admin UI can render
"Showing 26-50 of 312" and Previous/Next links.
"""

from typing import Generic, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
