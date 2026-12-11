"""Admin on/off switches for whole areas of the site (see models.site_features).

Endpoints of a switched-off area depend on `require_feature(...)`, which
answers 404 "currently unavailable" to everyone except admins, so a hidden
page can't be reached by calling the API directly either.
"""

from typing import Literal

from fastapi import Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user_optional
from app.database import get_db
from app.models.site_features import SiteFeatures
from app.models.user import Role, User

Feature = Literal["live_training", "subscriptions", "lesson_discussions", "courses"]

UNAVAILABLE = "This feature is currently unavailable."
ENROLMENT_CLOSED = "New enrolments are closed for now."
STORE_CLOSED = "This isn't available right now."


async def ensure_store_open_or_member(db: AsyncSession, user: User | None) -> None:
    """P6-26: while the store is closed (courses_visible off) no mock-test pack
    or Premium can be bought, except by admins and current Premium members
    renewing what they already have."""
    if user is not None and user.role == Role.ADMIN:
        return
    if (await get_site_features(db)).courses_visible:
        return
    from app.services.premium import has_premium  # avoids an import cycle

    if user is not None and await has_premium(db, user):
        return
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=STORE_CLOSED)


async def ensure_enrolment_open(db: AsyncSession, user: User | None) -> None:
    """P6-22: while courses are hidden, nobody but an admin can enrol in or buy
    a course (free enrolment, checkout, cart). Existing enrolments are untouched."""
    if user is not None and user.role == Role.ADMIN:
        return
    if not (await get_site_features(db)).courses_visible:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=ENROLMENT_CLOSED)


async def get_site_features(db: AsyncSession) -> SiteFeatures:
    features = await db.scalar(select(SiteFeatures).limit(1))
    if features is None:
        features = SiteFeatures(
            live_training_enabled=True,
            subscriptions_enabled=True,
            all_courses_free=False,
            lesson_discussions_enabled=True,
        )
        db.add(features)
        await db.commit()
        features = await db.scalar(select(SiteFeatures).limit(1))
    return features


def is_enabled(features: SiteFeatures, feature: Feature) -> bool:
    if feature == "live_training":
        return features.live_training_enabled
    if feature == "lesson_discussions":
        return features.lesson_discussions_enabled
    if feature == "courses":
        return features.courses_visible
    return features.subscriptions_enabled


def ensure_enabled(features: SiteFeatures, feature: Feature, user: User | None = None) -> None:
    """Inline check for handlers that only gate part of their work (e.g. the
    cart, which mixes courses, classrooms and plans)."""
    if user is not None and user.role == Role.ADMIN:
        return
    if not is_enabled(features, feature):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=UNAVAILABLE)


def require_feature(feature: Feature):
    """FastAPI dependency: 404 unless the area is switched on or the caller is
    an admin. Works on public endpoints too (identity is optional)."""

    async def dependency(
        user: User | None = Depends(get_current_user_optional),
        db: AsyncSession = Depends(get_db),
    ) -> None:
        ensure_enabled(await get_site_features(db), feature, user)

    return dependency
