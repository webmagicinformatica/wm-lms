"""Course reviews (P5-09).

- Public: a course's approved reviews with the average, for its course page.
- Learner: once every lesson of a course is complete, rate it 1-5 with an
  optional short review; editing sends it back for approval.
- Admin: moderate them in Admin > Ratings & Reviews (approve / hide / delete).
"""

import re
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, require_role
from app.core.pagination import PageParams, count_rows
from app.database import get_db
from app.models.course import Course, CourseStatus
from app.models.course_review import CourseReview, CourseReviewStatus
from app.models.user import Role, User
from app.models.certificate import Certificate, CertificateStatus
from app.services.certificate import is_course_complete

router = APIRouter(prefix="/api", tags=["course-reviews"])

REVIEW_MAX_CHARS = 1000


_TITLES = {"dr", "mr", "mrs", "ms", "miss", "mx", "prof", "sir", "er", "adv", "shri", "smt"}
_SINGLE_NAME_MAX = 20


def _name_from_email(value: str) -> str:
    """'fiona.free@gmail.com' -> 'fiona'; the domain is never shown."""
    local = value.split("@", 1)[0]
    pieces = [p for p in re.split(r"[._\-+\d]+", local) if p]
    return pieces[0] if pieces else ""


def public_name(full_name: str | None) -> str:
    """First name and last initial: 'Priya Sharma' -> 'Priya S.'.

    The full name and email never leave the admin. Names imported from
    WordPress are often an email or a username, so: an email becomes the
    first word before the '@', titles (Dr, Mr, Prof...) are dropped, anything
    that isn't a letter, space, apostrophe or hyphen is removed, and a single
    word is capped. Nothing usable left -> 'Learner'.
    """
    raw = (full_name or "").strip()
    if "@" in raw:
        # 'Fiona Free <fiona@x.com>' keeps the name part; a bare email becomes its first word.
        before = raw.split("<", 1)[0].strip() if "<" in raw else ""
        raw = before if before and "@" not in before else _name_from_email(raw.split()[-1].strip("<>"))
    # Letters (any script), spaces, apostrophes and hyphens only.
    cleaned = "".join(ch if (ch.isalpha() or ch in " '-") else " " for ch in raw)
    parts = [p.strip("'-") for p in cleaned.split()]
    parts = [p for p in parts if p and p.lower() not in _TITLES]
    if not parts:
        return "Learner"

    def tidy(word: str) -> str:
        # Title-case all-lower or all-upper words ('fiona' -> 'Fiona'); keep 'McDonald'.
        return word.capitalize() if word.islower() or word.isupper() else word

    first = tidy(parts[0])[:_SINGLE_NAME_MAX]
    if len(parts) == 1:
        return first
    return f"{first} {parts[-1][0].upper()}."


# --- public -------------------------------------------------------------------------------


class PublicCourseReview(BaseModel):
    id: UUID
    rating: int
    review: str | None
    author: str
    created_at: datetime


class PublicCourseReviews(BaseModel):
    average: float | None
    count: int
    # Approved reviews per star, index 0 = 1 star ... index 4 = 5 stars.
    distribution: list[int]
    items: list[PublicCourseReview]


@router.get("/catalog/courses/{slug}/reviews", response_model=PublicCourseReviews)
async def list_course_reviews(
    slug: str,
    limit: int = Query(default=6, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
) -> PublicCourseReviews:
    """Same for everyone (no per-user data), so the frontend caches it."""
    course_id = await db.scalar(
        select(Course.id).where(
            Course.slug == slug, Course.status.in_((CourseStatus.PUBLISHED, CourseStatus.COMING_SOON))
        )
    )
    if course_id is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    approved = (CourseReview.course_id == course_id, CourseReview.status == CourseReviewStatus.APPROVED)
    counts = dict(
        (
            await db.execute(
                select(CourseReview.rating, func.count()).where(*approved).group_by(CourseReview.rating)
            )
        ).all()
    )
    distribution = [int(counts.get(star, 0)) for star in range(1, 6)]
    total = sum(distribution)
    average = round(sum((i + 1) * n for i, n in enumerate(distribution)) / total, 1) if total else None

    # Written reviews first (newest first), then star-only ones.
    rows = (
        await db.execute(
            select(CourseReview, User.name)
            .join(User, User.id == CourseReview.user_id)
            .where(*approved)
            .order_by(
                (func.coalesce(func.length(func.trim(CourseReview.review)), 0) > 0).desc(),
                CourseReview.updated_at.desc(),
            )
            .limit(limit)
        )
    ).all()
    return PublicCourseReviews(
        average=average,
        count=total,
        distribution=distribution,
        items=[
            PublicCourseReview(
                id=r.id, rating=r.rating, review=r.review, author=public_name(name), created_at=r.created_at
            )
            for r, name in rows
        ],
    )


# --- learner ------------------------------------------------------------------------------


class MyCourseReview(BaseModel):
    id: UUID
    rating: int
    review: str | None
    status: CourseReviewStatus
    updated_at: datetime


class MyCourseReviewState(BaseModel):
    # True once every lesson of the course is complete.
    eligible: bool
    review: MyCourseReview | None


class CourseReviewWrite(BaseModel):
    rating: int = Field(ge=1, le=5)
    review: str | None = Field(default=None, max_length=REVIEW_MAX_CHARS)

    @field_validator("review")
    @classmethod
    def _strip(cls, value: str | None) -> str | None:
        value = (value or "").strip()
        return value or None


def _mine(review: CourseReview) -> MyCourseReview:
    return MyCourseReview(
        id=review.id, rating=review.rating, review=review.review, status=review.status, updated_at=review.updated_at
    )


async def _published_course(db: AsyncSession, course_id: UUID) -> Course:
    course = await db.get(Course, course_id)
    if course is None or course.status != CourseStatus.PUBLISHED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    return course


async def _can_review(db: AsyncSession, user_id: UUID, course_id: UUID) -> bool:
    """Finished the course (every lesson, lab and quiz, P10-25), or already holds its certificate: learners who
    finished under the older lessons-only rule keep their right to review it."""
    has_certificate = await db.scalar(
        select(Certificate.id).where(
            Certificate.user_id == user_id,
            Certificate.course_id == course_id,
            Certificate.status == CertificateStatus.ISSUED,
        ).limit(1)
    )
    return has_certificate is not None or await is_course_complete(db, user_id, course_id)


@router.get("/student/courses/{course_id}/review", response_model=MyCourseReviewState)
async def get_my_course_review(
    course_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MyCourseReviewState:
    await _published_course(db, course_id)
    review = await db.scalar(
        select(CourseReview).where(CourseReview.user_id == user.id, CourseReview.course_id == course_id)
    )
    return MyCourseReviewState(
        eligible=await _can_review(db, user.id, course_id),
        review=_mine(review) if review else None,
    )


@router.put("/student/courses/{course_id}/review", response_model=MyCourseReview)
async def save_my_course_review(
    course_id: UUID,
    payload: CourseReviewWrite,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MyCourseReview:
    await _published_course(db, course_id)
    if not await _can_review(db, user.id, course_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Finish every lesson, lab and quiz of this course to review it.",
        )
    review = await db.scalar(
        select(CourseReview).where(CourseReview.user_id == user.id, CourseReview.course_id == course_id)
    )
    if review is None:
        review = CourseReview(user_id=user.id, course_id=course_id, rating=payload.rating, review=payload.review)
        db.add(review)
    elif review.rating != payload.rating or review.review != payload.review:
        review.rating = payload.rating
        review.review = payload.review
        # Changed text is checked again before it's public.
        review.status = CourseReviewStatus.PENDING
        review.moderated_at = None
    await db.commit()
    await db.refresh(review)
    return _mine(review)


# --- admin --------------------------------------------------------------------------------


class AdminCourseReview(BaseModel):
    id: UUID
    rating: int
    review: str | None
    status: CourseReviewStatus
    created_at: datetime
    updated_at: datetime
    moderated_at: datetime | None
    course_id: UUID
    course_title: str
    course_slug: str
    user_id: UUID
    user_name: str
    user_email: str
    # What the course page shows for this reviewer (first name + last initial).
    public_author: str


class AdminCourseReviewPage(BaseModel):
    items: list[AdminCourseReview]
    total: int
    page: int
    page_size: int
    pending_count: int


class CourseReviewModerate(BaseModel):
    status: CourseReviewStatus


@router.get("/admin/course-reviews", response_model=AdminCourseReviewPage)
async def admin_list_course_reviews(
    review_status: CourseReviewStatus | None = Query(default=None, alias="status"),
    course_id: UUID | None = Query(default=None),
    stars: int | None = Query(default=None, ge=1, le=5),
    page_params: PageParams = Depends(),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminCourseReviewPage:
    query = (
        select(CourseReview, Course.title, Course.slug, User.name, User.email)
        .join(Course, Course.id == CourseReview.course_id)
        .join(User, User.id == CourseReview.user_id)
        # Pending first, so the queue is always at the top.
        .order_by((CourseReview.status == CourseReviewStatus.PENDING).desc(), CourseReview.updated_at.desc())
    )
    if review_status is not None:
        query = query.where(CourseReview.status == review_status)
    if course_id is not None:
        query = query.where(CourseReview.course_id == course_id)
    if stars is not None:
        query = query.where(CourseReview.rating == stars)
    total = await count_rows(db, query)
    rows = (await db.execute(query.offset(page_params.offset).limit(page_params.page_size))).all()
    pending = await db.scalar(
        select(func.count()).select_from(CourseReview).where(CourseReview.status == CourseReviewStatus.PENDING)
    )
    return AdminCourseReviewPage(
        items=[
            AdminCourseReview(
                id=r.id,
                rating=r.rating,
                review=r.review,
                status=r.status,
                created_at=r.created_at,
                updated_at=r.updated_at,
                moderated_at=r.moderated_at,
                course_id=r.course_id,
                course_title=title,
                course_slug=slug,
                user_id=r.user_id,
                user_name=name,
                user_email=email,
                public_author=public_name(name),
            )
            for r, title, slug, name, email in rows
        ],
        total=total,
        page=page_params.page,
        page_size=page_params.page_size,
        pending_count=pending or 0,
    )


@router.patch("/admin/course-reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_moderate_course_review(
    review_id: UUID,
    payload: CourseReviewModerate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    review = await db.get(CourseReview, review_id)
    if review is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
    review.status = payload.status
    review.moderated_at = None if payload.status == CourseReviewStatus.PENDING else datetime.now(timezone.utc)
    await db.commit()


@router.delete("/admin/course-reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
async def admin_delete_course_review(
    review_id: UUID,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    review = await db.get(CourseReview, review_id)
    if review is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found")
    await db.delete(review)
    await db.commit()
