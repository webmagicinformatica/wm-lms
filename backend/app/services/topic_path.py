"""The topic learning path a course belongs to, and where to start it (SEO-10).

A topic (TECHNOLOGY) path lists its courses in learning order, so its first live
course is the topic's leader ("Start here", SEO-08): Azure Foundation for the
Microsoft Azure path. Course pages link to the leader and to the path, which
sends both visitors and search engines to the course chosen to rank for the
topic. Nothing to maintain: reorder the path and the links follow.

A course on several topic paths gets the one where it sits nearest the start,
then the shorter (more specific) path, then the path slug, so the choice is
stable. Courses on no published topic path get none.
"""

import uuid
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course import Course, CourseStatus
from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathKind, LearningPathStatus


@dataclass(frozen=True)
class TopicPath:
    path_title: str
    path_slug: str
    course_count: int
    leader_title: str
    leader_slug: str
    is_leader: bool


async def topic_path_for_course(db: AsyncSession, course_id: uuid.UUID) -> TopicPath | None:
    path_ids = select(LearningPathCourse.learning_path_id).where(LearningPathCourse.course_id == course_id)
    rows = (
        await db.execute(
            select(LearningPath.id, LearningPath.title, LearningPath.slug, LearningPathCourse.order,
                   Course.id, Course.title, Course.slug, Course.status)
            .join(LearningPathCourse, LearningPathCourse.learning_path_id == LearningPath.id)
            .join(Course, Course.id == LearningPathCourse.course_id)
            .where(
                LearningPath.id.in_(path_ids),
                LearningPath.kind == LearningPathKind.TECHNOLOGY,
                LearningPath.status == LearningPathStatus.PUBLISHED,
            )
            .order_by(LearningPath.slug, LearningPathCourse.order, Course.slug)
        )
    ).all()
    paths: dict[uuid.UUID, dict] = {}
    for pid, ptitle, pslug, order, cid, ctitle, cslug, cstatus in rows:
        p = paths.setdefault(pid, {"title": ptitle, "slug": pslug, "live": [], "seen": set(), "own_order": None})
        # A course listed twice on a path counts once, at its first place.
        if cid == course_id and p["own_order"] is None:
            p["own_order"] = order
        if cstatus == CourseStatus.PUBLISHED and cid not in p["seen"]:
            p["seen"].add(cid)
            p["live"].append((order, cid, ctitle, cslug))
    best: tuple | None = None
    for p in paths.values():
        if not p["live"] or p["own_order"] is None:
            continue
        # Live courses before this one: 0 means it is the path's first (the leader).
        position = sum(1 for order, cid, _, _ in p["live"] if order < p["own_order"] and cid != course_id)
        key = (position, len(p["live"]), p["slug"])
        if best is None or key < best[0]:
            best = (key, p)
    if best is None:
        return None
    p = best[1]
    _, lead_id, lead_title, lead_slug = p["live"][0]
    return TopicPath(
        path_title=p["title"],
        path_slug=p["slug"],
        course_count=len(p["live"]),
        leader_title=lead_title,
        leader_slug=lead_slug,
        is_leader=lead_id == course_id,
    )
