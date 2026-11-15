from datetime import datetime, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import exists, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased, selectinload

from app.core.access import (
    can_moderate_community_scope,
    ensure_can_moderate_post,
    ensure_not_community_banned,
    has_classroom_access,
    has_course_access,
)
from app.core.deps import get_current_user, require_role
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.database import get_db
from app.models.classroom import Classroom
from app.models.community import CommunityPost, CommunityReport, CommunityReportStatus, CommunityScope, CommunityUpvote
from app.models.course import Course, CourseStatus, Lesson, Section, SectionLesson
from app.models.event import Event
from app.models.taxonomy import Tag, community_post_tags
from app.models.user import Role, User
from app.schemas.community import (
    CommunityPinUpdate,
    CommunityPopularTagRead,
    CommunityPostAdminRead,
    CommunityPostCreate,
    CommunityPostDetailRead,
    CommunityPostRead,
    CommunityRemoveRequest,
    CommunityReportCreate,
    CommunityReportRead,
    CommunityReportResolve,
    CommunityStatsRead,
    CommunityUpvoteUpdate,
    CommunityUserBanRead,
    CommunityUserBanUpdate,
)
from app.services.site_features import ensure_enabled, get_site_features
from app.services.taxonomy import get_or_create_tags

router = APIRouter(prefix="/api", tags=["community"])

POST_OPTIONS = (selectinload(CommunityPost.author), selectinload(CommunityPost.tags))


async def _ensure_scope_access(
    db: AsyncSession,
    user: User,
    scope: CommunityScope,
    course_id: UUID | None,
    classroom_id: UUID | None,
) -> None:
    """Can this user read/post/upvote/report within this scope? GLOBAL is
    open to any authenticated user (no enrollment concept applies); COURSE
    and LESSON both gate on the course's has_course_access (a Lesson post
    always carries its course_id too, see CommunityPostCreate's validator);
    CLASSROOM gates on has_classroom_access. Every path requires real auth
    -- callers pass a non-optional User, there's no anonymous community
    read anywhere, unlike public catalog browsing or preview lessons."""
    if scope == CommunityScope.GLOBAL:
        return

    if scope in (CommunityScope.COURSE, CommunityScope.LESSON):
        course = await db.get(Course, course_id)
        if course is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
        if not await has_course_access(db, user, course):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Enrollment required")
        return

    classroom = await db.get(Classroom, classroom_id)
    if classroom is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Classroom not found")
    if not await has_classroom_access(db, user, classroom_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Enrollment required")


async def _ensure_post_access(db: AsyncSession, user: User, post: CommunityPost) -> None:
    await _ensure_scope_access(db, user, post.scope, post.course_id, post.classroom_id)


async def _vote_data(db: AsyncSession, post_ids: list[UUID], user_id: UUID) -> tuple[dict[UUID, int], set[UUID]]:
    """post_id -> upvote count, and the subset of post_ids the requesting
    user has upvoted -- computed in 2 queries for the whole page rather than
    one round-trip per post."""
    if not post_ids:
        return {}, set()
    rows = (
        await db.execute(
            select(CommunityUpvote.post_id, func.count(CommunityUpvote.id))
            .where(CommunityUpvote.post_id.in_(post_ids))
            .group_by(CommunityUpvote.post_id)
        )
    ).all()
    counts = {post_id: count for post_id, count in rows}
    my_votes = set(
        await db.scalars(
            select(CommunityUpvote.post_id).where(
                CommunityUpvote.post_id.in_(post_ids), CommunityUpvote.user_id == user_id
            )
        )
    )
    return counts, my_votes


def _build_read(
    post: CommunityPost, *, upvote_count: int, my_upvoted: bool, viewer_can_moderate: bool
) -> CommunityPostRead:
    return CommunityPostRead.from_post(
        post, upvote_count=upvote_count, my_upvoted=my_upvoted, viewer_can_moderate=viewer_can_moderate
    )


@router.get("/community/posts", response_model=list[CommunityPostDetailRead])
async def list_community_posts(
    scope: CommunityScope,
    course_id: UUID | None = Query(default=None),
    classroom_id: UUID | None = Query(default=None),
    lesson_id: UUID | None = Query(default=None),
    sort: Literal["recent", "popular", "unanswered"] = Query(default="recent"),
    q: str | None = Query(default=None, description="Search post title/body"),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[CommunityPostDetailRead]:
    await _ensure_scope_access(db, user, scope, course_id, classroom_id)

    filters = [CommunityPost.scope == scope, CommunityPost.parent_id.is_(None)]
    if scope == CommunityScope.COURSE:
        filters.append(CommunityPost.course_id == course_id)
    elif scope == CommunityScope.CLASSROOM:
        filters.append(CommunityPost.classroom_id == classroom_id)
    elif scope == CommunityScope.LESSON:
        filters.append(CommunityPost.course_id == course_id)
        filters.append(CommunityPost.lesson_id == lesson_id)
    if q:
        filters.append(
            or_(
                CommunityPost.title.ilike(contains_pattern(q), escape=LIKE_ESCAPE),
                CommunityPost.body.ilike(contains_pattern(q), escape=LIKE_ESCAPE),
            )
        )

    if sort == "unanswered":
        ReplyAlias = aliased(CommunityPost)
        filters.append(
            ~exists(select(1).select_from(ReplyAlias).where(ReplyAlias.parent_id == CommunityPost.id))
        )

    if sort == "popular":
        # Vote counts aren't a stored column, so "popular" can't be a plain
        # SQL ORDER BY -- fetch a bounded working set (this app's community
        # is nowhere near Reddit-scale), compute counts via the existing
        # _vote_data helper, sort in Python, then paginate by slicing.
        working_set = list(
            await db.scalars(
                select(CommunityPost)
                .where(*filters)
                .options(*POST_OPTIONS)
                .order_by(CommunityPost.created_at.desc())
                .limit(max(limit + offset, 200))
            )
        )
        working_counts, _ = await _vote_data(db, [p.id for p in working_set], user.id)
        working_set.sort(key=lambda p: working_counts.get(p.id, 0), reverse=True)
        top_level = working_set[offset : offset + limit]
    else:
        order_by = (
            (CommunityPost.is_pinned.desc(), CommunityPost.created_at.desc())
            if sort == "recent"
            else (CommunityPost.created_at.desc(),)
        )
        top_level = list(
            await db.scalars(
                select(CommunityPost)
                .where(*filters)
                .options(*POST_OPTIONS)
                .order_by(*order_by)
                .limit(limit)
                .offset(offset)
            )
        )
    if not top_level:
        return []

    replies = list(
        await db.scalars(
            select(CommunityPost)
            .where(CommunityPost.parent_id.in_([p.id for p in top_level]))
            .options(*POST_OPTIONS)
            .order_by(CommunityPost.created_at.asc())
        )
    )

    all_ids = [p.id for p in top_level] + [r.id for r in replies]
    vote_counts, my_votes = await _vote_data(db, all_ids, user.id)
    viewer_can_moderate = await can_moderate_community_scope(db, user, scope, course_id, classroom_id)

    replies_by_parent: dict[UUID, list[CommunityPost]] = {}
    for reply in replies:
        replies_by_parent.setdefault(reply.parent_id, []).append(reply)

    return [
        CommunityPostDetailRead(
            **_build_read(
                post,
                upvote_count=vote_counts.get(post.id, 0),
                my_upvoted=post.id in my_votes,
                viewer_can_moderate=viewer_can_moderate,
            ).model_dump(),
            replies=[
                _build_read(
                    reply,
                    upvote_count=vote_counts.get(reply.id, 0),
                    my_upvoted=reply.id in my_votes,
                    viewer_can_moderate=viewer_can_moderate,
                )
                for reply in replies_by_parent.get(post.id, [])
            ],
        )
        for post in top_level
    ]


@router.get("/community/posts/{post_id}", response_model=CommunityPostDetailRead)
async def get_community_post(
    post_id: UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CommunityPostDetailRead:
    post = await db.get(CommunityPost, post_id, options=POST_OPTIONS)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    await _ensure_post_access(db, user, post)

    replies = list(
        await db.scalars(
            select(CommunityPost)
            .where(CommunityPost.parent_id == post.id)
            .options(*POST_OPTIONS)
            .order_by(CommunityPost.created_at.asc())
        )
    )
    all_ids = [post.id] + [r.id for r in replies]
    vote_counts, my_votes = await _vote_data(db, all_ids, user.id)
    viewer_can_moderate = await can_moderate_community_scope(db, user, post.scope, post.course_id, post.classroom_id)

    return CommunityPostDetailRead(
        **_build_read(
            post,
            upvote_count=vote_counts.get(post.id, 0),
            my_upvoted=post.id in my_votes,
            viewer_can_moderate=viewer_can_moderate,
        ).model_dump(),
        replies=[
            _build_read(
                reply,
                upvote_count=vote_counts.get(reply.id, 0),
                my_upvoted=reply.id in my_votes,
                viewer_can_moderate=viewer_can_moderate,
            )
            for reply in replies
        ],
    )


@router.post("/community/posts", response_model=CommunityPostRead, status_code=status.HTTP_201_CREATED)
async def create_community_post(
    payload: CommunityPostCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CommunityPostRead:
    ensure_not_community_banned(user)
    await _ensure_scope_access(db, user, payload.scope, payload.course_id, payload.classroom_id)

    if payload.scope == CommunityScope.LESSON:
        # Admin > Site features can switch lesson discussions off.
        ensure_enabled(await get_site_features(db), "lesson_discussions", user)
        lesson = await db.get(Lesson, payload.lesson_id)
        if lesson is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")
        link = await db.scalar(
            select(SectionLesson)
            .join(Section, SectionLesson.section_id == Section.id)
            .where(SectionLesson.lesson_id == payload.lesson_id, Section.course_id == payload.course_id)
        )
        if link is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Lesson does not belong to this course"
            )

    is_reply = payload.parent_id is not None
    if is_reply:
        parent = await db.get(CommunityPost, payload.parent_id)
        if parent is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Parent post not found")
        if parent.parent_id is not None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Replies can only be added to top-level posts",
            )
        if (
            parent.scope != payload.scope
            or parent.course_id != payload.course_id
            or parent.classroom_id != payload.classroom_id
            or parent.lesson_id != payload.lesson_id
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Reply scope must match its parent post"
            )
        if parent.is_removed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot reply to a removed post"
            )

    tags = await get_or_create_tags(db, payload.tag_names) if payload.tag_names else []

    post = CommunityPost(
        scope=payload.scope,
        course_id=payload.course_id,
        classroom_id=payload.classroom_id,
        lesson_id=payload.lesson_id,
        parent_id=payload.parent_id,
        author_id=user.id,
        title=payload.title,
        tags=tags,
        body=payload.body,
        is_pinned=False,
    )
    db.add(post)
    await db.commit()
    await db.refresh(post, attribute_names=["author", "tags"])

    viewer_can_moderate = await can_moderate_community_scope(db, user, post.scope, post.course_id, post.classroom_id)
    return _build_read(post, upvote_count=0, my_upvoted=False, viewer_can_moderate=viewer_can_moderate)


@router.patch("/community/posts/{post_id}/pin", response_model=CommunityPostRead)
async def pin_community_post(
    post_id: UUID,
    payload: CommunityPinUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CommunityPostRead:
    post = await db.get(CommunityPost, post_id, options=POST_OPTIONS)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    await ensure_can_moderate_post(db, user, post)
    if post.parent_id is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only top-level posts can be pinned")

    post.is_pinned = payload.pinned
    await db.commit()
    await db.refresh(post, attribute_names=["author"])

    vote_counts, my_votes = await _vote_data(db, [post.id], user.id)
    return _build_read(
        post, upvote_count=vote_counts.get(post.id, 0), my_upvoted=post.id in my_votes, viewer_can_moderate=True
    )


@router.post("/community/posts/{post_id}/remove", response_model=CommunityPostRead)
async def remove_community_post(
    post_id: UUID,
    payload: CommunityRemoveRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CommunityPostRead:
    post = await db.get(CommunityPost, post_id, options=POST_OPTIONS)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    await ensure_can_moderate_post(db, user, post)

    post.is_removed = True
    post.removed_reason = payload.reason
    post.removed_by_id = user.id
    post.removed_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(post, attribute_names=["author"])

    vote_counts, my_votes = await _vote_data(db, [post.id], user.id)
    return _build_read(
        post, upvote_count=vote_counts.get(post.id, 0), my_upvoted=post.id in my_votes, viewer_can_moderate=True
    )


@router.put("/community/posts/{post_id}/upvote", response_model=CommunityPostRead)
async def set_community_post_upvote(
    post_id: UUID,
    payload: CommunityUpvoteUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CommunityPostRead:
    ensure_not_community_banned(user)
    post = await db.get(CommunityPost, post_id, options=POST_OPTIONS)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    await _ensure_post_access(db, user, post)
    if post.is_removed:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot upvote a removed post")

    existing = await db.scalar(
        select(CommunityUpvote).where(CommunityUpvote.post_id == post_id, CommunityUpvote.user_id == user.id)
    )
    if payload.upvoted:
        if existing is None:
            db.add(CommunityUpvote(post_id=post_id, user_id=user.id))
    elif existing is not None:
        await db.delete(existing)
    await db.commit()

    vote_counts, my_votes = await _vote_data(db, [post.id], user.id)
    viewer_can_moderate = await can_moderate_community_scope(db, user, post.scope, post.course_id, post.classroom_id)
    return _build_read(
        post,
        upvote_count=vote_counts.get(post.id, 0),
        my_upvoted=post.id in my_votes,
        viewer_can_moderate=viewer_can_moderate,
    )


@router.post("/community/posts/{post_id}/report", response_model=CommunityReportRead, status_code=status.HTTP_201_CREATED)
async def report_community_post(
    post_id: UUID,
    payload: CommunityReportCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CommunityReportRead:
    ensure_not_community_banned(user)
    post = await db.get(CommunityPost, post_id, options=POST_OPTIONS)
    if post is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Post not found")
    await _ensure_post_access(db, user, post)

    existing = await db.scalar(
        select(CommunityReport).where(
            CommunityReport.post_id == post_id, CommunityReport.reporter_id == user.id
        )
    )
    if existing is not None:
        existing.reason = payload.reason
        existing.status = CommunityReportStatus.PENDING
        report = existing
    else:
        report = CommunityReport(post_id=post_id, reporter_id=user.id, reason=payload.reason)
        db.add(report)
    await db.commit()
    await db.refresh(report, attribute_names=["reporter"])

    vote_counts, my_votes = await _vote_data(db, [post.id], user.id)
    viewer_can_moderate = await can_moderate_community_scope(db, user, post.scope, post.course_id, post.classroom_id)
    post_read = _build_read(
        post,
        upvote_count=vote_counts.get(post.id, 0),
        my_upvoted=post.id in my_votes,
        viewer_can_moderate=viewer_can_moderate,
    )
    return CommunityReportRead.from_report(report, post=post_read)


@router.get("/community/stats", response_model=CommunityStatsRead)
async def get_community_stats(db: AsyncSession = Depends(get_db)) -> CommunityStatsRead:
    """Public, no-auth aggregate counts for the Community hero banner --
    doesn't personalize per viewer, same reasoning as GET /api/events not
    needing get_current_user_optional."""
    member_count = await db.scalar(select(func.count(User.id))) or 0
    discussion_count = (
        await db.scalar(
            select(func.count(CommunityPost.id)).where(
                CommunityPost.scope == CommunityScope.GLOBAL,
                CommunityPost.parent_id.is_(None),
                CommunityPost.is_removed.is_(False),
            )
        )
        or 0
    )
    upcoming_event_count = (
        await db.scalar(
            select(func.count(Event.id)).where(
                Event.is_public.is_(True), Event.starts_at >= datetime.now(timezone.utc)
            )
        )
        or 0
    )
    course_count = (
        await db.scalar(select(func.count(Course.id)).where(Course.status == CourseStatus.PUBLISHED)) or 0
    )
    return CommunityStatsRead(
        member_count=member_count,
        discussion_count=discussion_count,
        upcoming_event_count=upcoming_event_count,
        course_count=course_count,
    )


@router.get("/community/tags/popular", response_model=list[CommunityPopularTagRead])
async def list_popular_community_tags(
    limit: int = Query(default=10, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
) -> list[CommunityPopularTagRead]:
    """Public, no-auth -- tag usage counts across (non-removed) GLOBAL
    discussions, for the feed's sidebar chip cloud and Explore-by-Topic
    grid."""
    rows = (
        await db.execute(
            select(Tag.id, Tag.name, Tag.slug, func.count(community_post_tags.c.community_post_id))
            .select_from(Tag)
            .join(community_post_tags, community_post_tags.c.tag_id == Tag.id)
            .join(CommunityPost, CommunityPost.id == community_post_tags.c.community_post_id)
            .where(CommunityPost.scope == CommunityScope.GLOBAL, CommunityPost.is_removed.is_(False))
            .group_by(Tag.id)
            .order_by(func.count(community_post_tags.c.community_post_id).desc())
            .limit(limit)
        )
    ).all()
    return [
        CommunityPopularTagRead(id=tag_id, name=name, slug=slug, count=count)
        for tag_id, name, slug, count in rows
    ]


@router.get("/admin/community/reports", response_model=list[CommunityReportRead])
async def list_community_reports(
    report_status: CommunityReportStatus = Query(default=CommunityReportStatus.PENDING, alias="status"),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[CommunityReportRead]:
    reports = list(
        await db.scalars(
            select(CommunityReport)
            .where(CommunityReport.status == report_status)
            .options(selectinload(CommunityReport.reporter), selectinload(CommunityReport.post).selectinload(CommunityPost.author))
            .order_by(CommunityReport.created_at.asc())
            .limit(limit)
            .offset(offset)
        )
    )
    if not reports:
        return []

    post_ids = [r.post_id for r in reports]
    vote_counts, my_votes = await _vote_data(db, post_ids, user.id)

    result = []
    for report in reports:
        viewer_can_moderate = await can_moderate_community_scope(
            db, user, report.post.scope, report.post.course_id, report.post.classroom_id
        )
        post_read = _build_read(
            report.post,
            upvote_count=vote_counts.get(report.post_id, 0),
            my_upvoted=report.post_id in my_votes,
            viewer_can_moderate=viewer_can_moderate,
        )
        result.append(CommunityReportRead.from_report(report, post=post_read))
    return result


@router.patch("/admin/community/reports/{report_id}", response_model=CommunityReportRead)
async def resolve_community_report(
    report_id: UUID,
    payload: CommunityReportResolve,
    user: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> CommunityReportRead:
    report = await db.get(
        CommunityReport,
        report_id,
        options=(selectinload(CommunityReport.reporter), selectinload(CommunityReport.post).selectinload(CommunityPost.author)),
    )
    if report is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")

    report.status = payload.status
    report.resolved_by_id = user.id
    report.resolved_at = datetime.now(timezone.utc)
    await db.commit()

    vote_counts, my_votes = await _vote_data(db, [report.post_id], user.id)
    viewer_can_moderate = await can_moderate_community_scope(
        db, user, report.post.scope, report.post.course_id, report.post.classroom_id
    )
    post_read = _build_read(
        report.post,
        upvote_count=vote_counts.get(report.post_id, 0),
        my_upvoted=report.post_id in my_votes,
        viewer_can_moderate=viewer_can_moderate,
    )
    return CommunityReportRead.from_report(report, post=post_read)


async def _scope_titles(db: AsyncSession, posts: list[CommunityPost]) -> dict[UUID, str]:
    """id -> title/name for whatever a post's course_id/classroom_id/lesson_id
    points at, batched into 3 queries total regardless of page size -- used
    to denormalize the admin post browser's course/classroom/lesson columns
    without an N+1 lookup per row."""
    titles: dict[UUID, str] = {}
    course_ids = {p.course_id for p in posts if p.course_id}
    classroom_ids = {p.classroom_id for p in posts if p.classroom_id}
    lesson_ids = {p.lesson_id for p in posts if p.lesson_id}
    if course_ids:
        titles.update(dict((await db.execute(select(Course.id, Course.title).where(Course.id.in_(course_ids)))).all()))
    if classroom_ids:
        titles.update(
            dict((await db.execute(select(Classroom.id, Classroom.title).where(Classroom.id.in_(classroom_ids)))).all())
        )
    if lesson_ids:
        titles.update(dict((await db.execute(select(Lesson.id, Lesson.title).where(Lesson.id.in_(lesson_ids)))).all()))
    return titles


@router.get("/admin/community/posts", response_model=list[CommunityPostAdminRead])
async def list_all_community_posts(
    scope: CommunityScope | None = Query(default=None),
    author_id: UUID | None = Query(default=None),
    q: str | None = Query(default=None, description="Search post body"),
    is_removed: bool | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[CommunityPostAdminRead]:
    filters = []
    if scope is not None:
        filters.append(CommunityPost.scope == scope)
    if author_id is not None:
        filters.append(CommunityPost.author_id == author_id)
    if is_removed is not None:
        filters.append(CommunityPost.is_removed == is_removed)
    if q:
        filters.append(CommunityPost.body.ilike(contains_pattern(q), escape=LIKE_ESCAPE))

    posts = list(
        await db.scalars(
            select(CommunityPost)
            .where(*filters)
            .options(*POST_OPTIONS)
            .order_by(CommunityPost.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
    )
    if not posts:
        return []

    vote_counts, my_votes = await _vote_data(db, [p.id for p in posts], user.id)
    titles = await _scope_titles(db, posts)

    return [
        CommunityPostAdminRead.from_post_admin(
            post,
            upvote_count=vote_counts.get(post.id, 0),
            my_upvoted=post.id in my_votes,
            course_title=titles.get(post.course_id) if post.course_id else None,
            classroom_title=titles.get(post.classroom_id) if post.classroom_id else None,
            lesson_title=titles.get(post.lesson_id) if post.lesson_id else None,
        )
        for post in posts
    ]


@router.patch("/admin/community/users/{user_id}", response_model=CommunityUserBanRead)
async def set_community_user_ban(
    user_id: UUID,
    payload: CommunityUserBanUpdate,
    admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> CommunityUserBanRead:
    if payload.banned and user_id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="You can't ban yourself from the community."
        )
    target = await db.get(User, user_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    target.community_banned = payload.banned
    await db.commit()
    return CommunityUserBanRead(
        id=target.id, name=target.name, email=target.email, community_banned=target.community_banned
    )
