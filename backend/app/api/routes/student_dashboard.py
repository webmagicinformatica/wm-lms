"""Slim, SQL-aggregate endpoints behind the student dashboard and the
"am I enrolled?" check on course pages. Everything here is read-only."""

from collections import Counter
from datetime import date, datetime, timedelta, timezone
from uuid import UUID, uuid4
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import Date, and_, cast, func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.database import get_db
from app.models.course import Course, CourseStatus, Lesson, Quiz, Section, SectionLesson, SectionQuiz
from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
from app.models.certificate import Certificate, CertificateStatus
from app.models.certification import Certification, CertificationCourse, CertificationStatus
from app.models.lab import CourseLabAttachment, Lab
from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathKind, LearningPathStatus
from app.models.lesson_progress import LessonProgress
from app.models.track_enrollment import TrackEnrollment
from app.models.milestone import Milestone, MilestoneAward, MilestoneTriggerType
from app.models.taxonomy import Category
from app.models.user import Role, User
from app.schemas.student_dashboard import (
    ActivityDay,
    CourseRecommendation,
    EnrollmentCheck,
    StartCourseOut,
    NextMilestone,
    StudentDashboardActivity,
    StudentEnrollmentSummary,
    StudentTrack,
    StudentTracks,
    TrackState,
    TrackCourse,
    UpNextLesson,
)
from app.services.milestone import count_completed_courses, count_earned_certificates
from app.services.enrollment import ensure_premium_enrollment

router = APIRouter(prefix="/api/student", tags=["student-dashboard"])

# The business and nearly all students are in India; the server can't see the
# browser's zone (pages render server-side), so this is the default and a
# client that knows better can pass ?tz=.
DEFAULT_TZ = "Asia/Kolkata"


def _zone(tz: str | None) -> tuple[str, ZoneInfo]:
    try:
        return (tz, ZoneInfo(tz)) if tz else (DEFAULT_TZ, ZoneInfo(DEFAULT_TZ))
    except (ZoneInfoNotFoundError, ValueError):
        return DEFAULT_TZ, ZoneInfo(DEFAULT_TZ)


async def _lesson_totals(db: AsyncSession, course_ids: list[UUID]) -> dict[UUID, int]:
    rows = await db.execute(
        select(Section.course_id, func.count(func.distinct(SectionLesson.lesson_id)))
        .join(SectionLesson, SectionLesson.section_id == Section.id)
        .where(Section.course_id.in_(course_ids))
        .group_by(Section.course_id)
    )
    return dict(rows.all())


async def _duration_totals(db: AsyncSession, course_ids: list[UUID]) -> dict[UUID, int]:
    """Lessons + quizzes + labs per course, in seconds -- the same sum as the
    catalog card's total_duration_seconds (CourseCatalogItem.from_course)."""
    totals: dict[UUID, int] = {}
    queries = (
        select(Section.course_id, func.coalesce(func.sum(Lesson.duration_seconds), 0))
        .join(SectionLesson, SectionLesson.section_id == Section.id)
        .join(Lesson, Lesson.id == SectionLesson.lesson_id)
        .where(Section.course_id.in_(course_ids))
        .group_by(Section.course_id),
        select(Section.course_id, func.coalesce(func.sum(Quiz.duration_seconds), 0))
        .join(SectionQuiz, SectionQuiz.section_id == Section.id)
        .join(Quiz, Quiz.id == SectionQuiz.quiz_id)
        .where(Section.course_id.in_(course_ids))
        .group_by(Section.course_id),
        select(CourseLabAttachment.course_id, func.coalesce(func.sum(Lab.duration_seconds), 0))
        .join(Lab, Lab.id == CourseLabAttachment.lab_id)
        .where(CourseLabAttachment.course_id.in_(course_ids))
        .group_by(CourseLabAttachment.course_id),
    )
    for query in queries:
        for course_id, seconds in (await db.execute(query)).all():
            totals[course_id] = totals.get(course_id, 0) + int(seconds or 0)
    return totals


async def _completed_totals(
    db: AsyncSession, user_id: UUID, course_ids: list[UUID]
) -> dict[UUID, tuple[int, datetime | None]]:
    rows = await db.execute(
        select(
            Section.course_id,
            func.count(func.distinct(LessonProgress.lesson_id)),
            func.max(LessonProgress.completed_at),
        )
        .select_from(LessonProgress)
        .join(SectionLesson, SectionLesson.lesson_id == LessonProgress.lesson_id)
        .join(Section, Section.id == SectionLesson.section_id)
        .where(LessonProgress.user_id == user_id, Section.course_id.in_(course_ids))
        .group_by(Section.course_id)
    )
    return {course_id: (count, last) for course_id, count, last in rows.all()}


def _not_completed_by(user_id: UUID):
    return ~select(LessonProgress.id).where(
        LessonProgress.user_id == user_id, LessonProgress.lesson_id == SectionLesson.lesson_id
    ).exists()


async def _next_lessons(
    db: AsyncSession, user_id: UUID, course_ids: list[UUID]
) -> dict[UUID, tuple[UUID, str, str]]:
    """First not-yet-completed lesson per course in outline order (section
    order, then lesson order within the section). Postgres DISTINCT ON keeps
    this to one query for every course."""
    rows = await db.execute(
        select(Section.course_id, Lesson.id, Lesson.title, Section.title)
        .select_from(SectionLesson)
        .join(Section, Section.id == SectionLesson.section_id)
        .join(Lesson, Lesson.id == SectionLesson.lesson_id)
        .where(Section.course_id.in_(course_ids), _not_completed_by(user_id))
        .order_by(Section.course_id, Section.order, Section.id, SectionLesson.order, SectionLesson.id)
        .distinct(Section.course_id)
    )
    return {course_id: (lesson_id, title, section) for course_id, lesson_id, title, section in rows.all()}


@router.get("/enrollment-summaries", response_model=list[StudentEnrollmentSummary])
async def list_my_enrollment_summaries(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> list[StudentEnrollmentSummary]:
    """Most recently studied first (last lesson completed, then newest
    enrollment for courses not started yet)."""
    rows = (
        await db.execute(
            select(Enrollment, Course, Category.name)
            .join(Course, Course.id == Enrollment.course_id)
            .outerjoin(Category, Category.id == Course.category_id)
            .where(Enrollment.user_id == user.id)
        )
    ).all()
    if not rows:
        return []
    course_ids = [course.id for _, course, _ in rows]
    totals = await _lesson_totals(db, course_ids)
    durations = await _duration_totals(db, course_ids)
    completed = await _completed_totals(db, user.id, course_ids)
    next_lessons = await _next_lessons(db, user.id, course_ids)

    summaries: list[StudentEnrollmentSummary] = []
    for enrollment, course, category_name in rows:
        lesson_count = totals.get(course.id, 0)
        completed_count, last_activity = completed.get(course.id, (0, None))
        next_lesson = next_lessons.get(course.id)
        summaries.append(
            StudentEnrollmentSummary(
                enrollment_id=enrollment.id,
                course_id=course.id,
                via_premium=enrollment.source == EnrollmentSource.PREMIUM,
                slug=course.slug,
                title=course.title,
                thumbnail_url=course.thumbnail_url,
                category_id=course.category_id,
                category_name=category_name,
                status=enrollment.status,
                enrolled_at=enrollment.enrolled_at,
                lesson_count=lesson_count,
                total_duration_seconds=durations.get(course.id, 0),
                completed_count=completed_count,
                percent=min(100.0, round(completed_count / lesson_count * 100, 1)) if lesson_count else 0.0,
                last_activity_at=last_activity,
                next_lesson_id=next_lesson[0] if next_lesson else None,
                next_lesson_title=next_lesson[1] if next_lesson else None,
                next_section_title=next_lesson[2] if next_lesson else None,
            )
        )
    epoch = datetime.min.replace(tzinfo=timezone.utc)
    summaries.sort(key=lambda s: (s.last_activity_at or epoch, s.enrolled_at), reverse=True)
    return summaries


@router.get("/courses/{course_id}/enrollment", response_model=EnrollmentCheck)
async def check_my_enrollment(
    course_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> EnrollmentCheck:
    """Cheap "is this student actively enrolled in this course?" for the
    course page, instead of fetching every enrollment with its course tree.
    `enrolled` means owned; a PREMIUM enrollment is reported as `via_premium`."""
    source = await db.scalar(
        select(Enrollment.source).where(
            Enrollment.user_id == user.id,
            Enrollment.course_id == course_id,
            Enrollment.status == EnrollmentStatus.ACTIVE,
        )
    )
    return EnrollmentCheck(
        course_id=course_id,
        enrolled=source is not None and source != EnrollmentSource.PREMIUM,
        via_premium=source == EnrollmentSource.PREMIUM,
    )


@router.post("/courses/{course_id}/start", response_model=StartCourseOut)
async def start_course_on_premium(
    course_id: UUID,
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> StartCourseOut:
    """"Start learning" for a subscriber (Phase 9a): adds a course included in
    Premium to My Learning as a PREMIUM enrollment. 403 without a live pass."""
    course = await db.get(Course, course_id)
    if course is None or course.status != CourseStatus.PUBLISHED:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    if user.role != Role.STUDENT:
        return StartCourseOut(course_id=course_id, in_my_learning=False)
    if not await ensure_premium_enrollment(db, user, course):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="This course isn't included in a live Premium pass."
        )
    return StartCourseOut(course_id=course_id, in_my_learning=True)


@router.get("/courses/{course_id}/up-next", response_model=list[UpNextLesson])
async def list_up_next_lessons(
    course_id: UUID,
    limit: int = Query(default=4, ge=1, le=20),
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> list[UpNextLesson]:
    """The student's next not-yet-completed lessons in an enrolled course, in
    outline order, with their "section.lesson" position."""
    if user.role != Role.ADMIN:
        enrolled = await db.scalar(
            select(Enrollment.id).where(
                Enrollment.user_id == user.id,
                Enrollment.course_id == course_id,
                Enrollment.status == EnrollmentStatus.ACTIVE,
            )
        )
        if enrolled is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not enrolled in this course")

    rows = (
        await db.execute(
            select(Section.id, Section.title, Lesson, LessonProgress.id)
            .select_from(SectionLesson)
            .join(Section, Section.id == SectionLesson.section_id)
            .join(Lesson, Lesson.id == SectionLesson.lesson_id)
            .outerjoin(
                LessonProgress,
                and_(LessonProgress.lesson_id == Lesson.id, LessonProgress.user_id == user.id),
            )
            .where(Section.course_id == course_id)
            .order_by(Section.order, Section.id, SectionLesson.order, SectionLesson.id)
        )
    ).all()

    results: list[UpNextLesson] = []
    section_numbers: dict[UUID, int] = {}
    lesson_numbers: Counter[UUID] = Counter()
    for section_id, section_title, lesson, progress_id in rows:
        section_numbers.setdefault(section_id, len(section_numbers) + 1)
        lesson_numbers[section_id] += 1
        if progress_id is not None:
            continue
        results.append(
            UpNextLesson(
                lesson_id=lesson.id,
                title=lesson.title,
                type=lesson.type,
                duration_seconds=lesson.duration_seconds,
                section_title=section_title,
                section_number=section_numbers[section_id],
                lesson_number=lesson_numbers[section_id],
            )
        )
        if len(results) >= limit:
            break
    return results


async def _next_milestone(db: AsyncSession, user_id: UUID, courses_completed: int, certificates: int):
    awarded = select(MilestoneAward.id).where(
        MilestoneAward.user_id == user_id, MilestoneAward.milestone_id == Milestone.id
    )
    candidates = list(
        await db.scalars(
            select(Milestone).where(
                Milestone.trigger_type.in_(
                    [MilestoneTriggerType.COURSES_COMPLETED, MilestoneTriggerType.CERTIFICATES_EARNED]
                ),
                Milestone.threshold.is_not(None),
                ~awarded.exists(),
            )
        )
    )
    best: NextMilestone | None = None
    for milestone in candidates:
        current = (
            courses_completed
            if milestone.trigger_type == MilestoneTriggerType.COURSES_COMPLETED
            else certificates
        )
        if current >= milestone.threshold:
            continue  # already eligible; awarded on the student's next progress event
        option = NextMilestone(
            id=milestone.id,
            title=milestone.title,
            icon_url=milestone.icon_url,
            points=milestone.points,
            trigger_type=milestone.trigger_type,
            threshold=milestone.threshold,
            current=current,
        )
        if best is None or (option.threshold - option.current, option.threshold) < (
            best.threshold - best.current,
            best.threshold,
        ):
            best = option
    return best


@router.get("/dashboard/activity", response_model=StudentDashboardActivity)
async def get_my_dashboard_activity(
    tz: str | None = Query(default=None, description="IANA time zone for day boundaries"),
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> StudentDashboardActivity:
    tz_name, zone = _zone(tz)
    today = datetime.now(zone).date()
    week_start = today - timedelta(days=today.weekday())
    last_week_start = week_start - timedelta(days=7)

    local_day = cast(func.timezone(tz_name, LessonProgress.completed_at), Date)
    # Distinct days with activity over the past ~13 months: enough for any
    # realistic streak and both week windows, in one small query.
    rows = (
        await db.execute(
            select(local_day.label("day"), func.count(LessonProgress.id))
            .where(
                LessonProgress.user_id == user.id,
                LessonProgress.completed_at
                >= datetime.combine(today - timedelta(days=400), datetime.min.time(), zone),
            )
            .group_by("day")
        )
    ).all()
    per_day: dict[date, int] = {day: count for day, count in rows}

    streak = 0
    cursor = today if per_day.get(today) else today - timedelta(days=1)
    while per_day.get(cursor):
        streak += 1
        cursor -= timedelta(days=1)

    week = [
        ActivityDay(date=week_start + timedelta(days=i), lessons_completed=per_day.get(week_start + timedelta(days=i), 0))
        for i in range(7)
    ]
    lessons_last_week = sum(per_day.get(last_week_start + timedelta(days=i), 0) for i in range(7))

    courses_completed = await count_completed_courses(db, user.id)
    certificates = await count_earned_certificates(db, user.id)

    return StudentDashboardActivity(
        timezone=tz_name,
        today=today,
        week=week,
        streak_days=streak,
        studied_today=bool(per_day.get(today)),
        lessons_this_week=sum(d.lessons_completed for d in week),
        lessons_last_week=lessons_last_week,
        courses_completed=courses_completed,
        certificates_earned=certificates,
        next_milestone=await _next_milestone(db, user.id, courses_completed, certificates),
    )


@router.get("/recommendations", response_model=list[CourseRecommendation])
async def list_my_recommendations(
    limit: int = Query(default=3, ge=1, le=12),
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> list[CourseRecommendation]:
    """Published courses the student isn't enrolled in, ranked by overlap
    with what they're taking (same category, shared tags), topped up with
    the most-enrolled courses when there's not enough overlap. There's no
    separate related-course data in the catalog, so this is the signal."""
    enrolled = list(
        await db.scalars(
            select(Course)
            .join(Enrollment, Enrollment.course_id == Course.id)
            .where(Enrollment.user_id == user.id)
            .options(selectinload(Course.tags))
        )
    )
    enrolled_ids = {c.id for c in enrolled}
    active_ids = set(
        await db.scalars(
            select(Enrollment.course_id).where(
                Enrollment.user_id == user.id, Enrollment.status == EnrollmentStatus.ACTIVE
            )
        )
    )

    candidate_query = (
        select(Course)
        .where(Course.status == CourseStatus.PUBLISHED)
        .options(selectinload(Course.tags), selectinload(Course.category))
    )
    if enrolled_ids:
        candidate_query = candidate_query.where(Course.id.not_in(enrolled_ids))
    candidates = list(await db.scalars(candidate_query))
    if not candidates:
        return []

    # Prefer the student's active courses as the "because you're taking" anchor.
    anchors = sorted(enrolled, key=lambda c: c.id not in active_ids)
    scored: list[tuple[int, Course, str]] = []
    for course in candidates:
        tag_ids = {t.id for t in course.tags}
        best_score, best_anchor = 0, None
        for anchor in anchors:
            score = len(tag_ids & {t.id for t in anchor.tags})
            if course.category_id is not None and course.category_id == anchor.category_id:
                score += 2
            if score > best_score:
                best_score, best_anchor = score, anchor
        if best_anchor is not None:
            scored.append((best_score, course, f"Because you're taking {best_anchor.title}"))

    scored.sort(key=lambda item: (-item[0], item[1].title))
    picked = [(course, reason) for _, course, reason in scored[:limit]]

    if len(picked) < limit:
        picked_ids = {c.id for c, _ in picked}
        popularity = dict(
            (
                await db.execute(
                    select(Enrollment.course_id, func.count(Enrollment.id))
                    .where(Enrollment.status == EnrollmentStatus.ACTIVE)
                    .group_by(Enrollment.course_id)
                )
            ).all()
        )
        rest = sorted(
            (c for c in candidates if c.id not in picked_ids),
            key=lambda c: (-popularity.get(c.id, 0), -c.created_at.timestamp()),
        )
        for course in rest[: limit - len(picked)]:
            reason = "Popular with learners" if popularity.get(course.id) else "New in the catalog"
            picked.append((course, reason))

    totals = await _lesson_totals(db, [c.id for c, _ in picked])
    return [
        CourseRecommendation(
            course_id=course.id,
            slug=course.slug,
            title=course.title,
            thumbnail_url=course.thumbnail_url,
            category_name=course.category.name if course.category else None,
            lesson_count=totals.get(course.id, 0),
            reason=reason,
        )
        for course, reason in picked
    ]


TRACK_URLS = {"learning_path": "/learning-paths", "career_track": "/career-tracks", "certification": "/certifications"}


@router.get("/tracks", response_model=StudentTracks)
async def list_my_tracks(
    user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> StudentTracks:
    """Learning paths, career tracks and certification tracks the student is
    following (enrolled in at least one of their courses) with progress, plus
    recommended ones. There is no separate "follow" record: taking a course of
    a track is what puts you on it."""
    paths = list(
        await db.scalars(
            select(LearningPath)
            .where(LearningPath.status == LearningPathStatus.PUBLISHED)
            .options(
                selectinload(LearningPath.items).selectinload(LearningPathCourse.course).selectinload(Course.tags),
                selectinload(LearningPath.tags),
            )
        )
    )
    certs = list(
        await db.scalars(
            select(Certification)
            .where(Certification.status == CertificationStatus.PUBLISHED)
            .options(
                selectinload(Certification.items).selectinload(CertificationCourse.course).selectinload(Course.tags),
                selectinload(Certification.tags),
            )
        )
    )
    tracks: list[tuple[str, object, list]] = [
        ("career_track" if p.kind == LearningPathKind.CAREER_TRACK else "learning_path", p, sorted(p.items, key=lambda i: i.order))
        for p in paths
    ] + [("certification", c, sorted(c.items, key=lambda i: i.order)) for c in certs]

    enrolled = dict(
        (
            await db.execute(
                select(Enrollment.course_id, Enrollment.status).where(
                    Enrollment.user_id == user.id, Enrollment.status == EnrollmentStatus.ACTIVE
                )
            )
        ).all()
    )
    certified = set(
        await db.scalars(
            select(Certificate.course_id).where(
                Certificate.user_id == user.id, Certificate.status == CertificateStatus.ISSUED
            )
        )
    )
    course_ids = list({i.course_id for _, _, items in tracks for i in items})
    totals = await _lesson_totals(db, course_ids) if course_ids else {}
    done_counts = await _completed_totals(db, user.id, list(enrolled)) if enrolled else {}

    def course_row(item) -> TrackCourse:
        c = item.course
        total = totals.get(c.id, 0)
        done = done_counts.get(c.id, (0, None))[0]
        pct = 100.0 if c.id in certified else (min(100.0, round(done / total * 100, 1)) if total else 0.0)
        if pct >= 100:
            state = "done"
        elif c.id in enrolled:
            state = "in_progress" if done else "enrolled"
        else:
            state = "not_enrolled"
        return TrackCourse(
            course_id=c.id, slug=c.slug, title=c.title, thumbnail_url=c.thumbnail_url,
            stage=getattr(item, "stage", None), percent=pct, state=state,
        )

    my_tags = set()
    my_course_ids = set(enrolled)
    for _, _, items in tracks:
        for i in items:
            if i.course_id in my_course_ids:
                my_tags |= {t.id for t in i.course.tags}

    started = {
        (k, tid)
        for k, tid in (
            await db.execute(select(TrackEnrollment.kind, TrackEnrollment.track_id).where(TrackEnrollment.user_id == user.id))
        ).all()
    }

    following: list[StudentTrack] = []
    touched: list[StudentTrack] = []
    candidates: list[tuple[int, StudentTrack]] = []
    for kind, t, items in tracks:
        rows = [course_row(i) for i in items if i.course.status == CourseStatus.PUBLISHED]
        if not rows:
            continue
        enrolled_n = sum(1 for r in rows if r.state != "not_enrolled")
        done_n = sum(1 for r in rows if r.state == "done")
        nxt = next((r for r in rows if r.state in ("in_progress", "enrolled")), None) or next(
            (r for r in rows if r.state != "done"), None
        )
        track = StudentTrack(
            kind=kind, slug=t.slug, title=t.title, description=t.description, thumbnail_url=t.thumbnail_url,
            url=f"{TRACK_URLS[kind]}/{t.slug}", total_courses=len(rows), enrolled_courses=enrolled_n,
            completed_courses=done_n, percent=round(sum(r.percent for r in rows) / len(rows), 1),
            courses=rows, next_course=nxt,
        )
        track.started = (TRACK_TABLE[kind], t.id) in started
        if track.started:
            following.append(track)
            continue
        if enrolled_n:
            # Shares courses the learner is taking, but they haven't started it.
            track.reason = f"You're already taking {enrolled_n} of its {len(rows)} courses"
            touched.append(track)
            continue
        track_tags = {tg.id for tg in t.tags} | {tg.id for i in items for tg in i.course.tags}
        overlap = len(track_tags & my_tags)
        if overlap:
            track.reason = "Builds on skills from your courses"
        elif kind == "career_track":
            track.reason = "A job-focused route from beginner to hire-ready"
        elif kind == "certification":
            track.reason = "Prepare for an industry certification"
        else:
            track.reason = "A guided route through one technology"
        candidates.append((overlap * 10 + (3 if kind == "career_track" else 0) + min(len(rows), 5), track))

    following.sort(key=lambda tr: (tr.percent >= 100, -tr.percent))
    touched.sort(key=lambda tr: (-tr.enrolled_courses / tr.total_courses, -tr.percent))
    candidates.sort(key=lambda x: (-x[0], x[1].title))
    counts = {
        "learning_path": sum(1 for k, _, _ in tracks if k == "learning_path"),
        "career_track": sum(1 for k, _, _ in tracks if k == "career_track"),
        "certification": sum(1 for k, _, _ in tracks if k == "certification"),
    }
    return StudentTracks(
        following=following, touched=touched[:6], recommended=[t for _, t in candidates[:6]], counts=counts
    )


TRACK_TABLE = {"learning_path": "learning_path", "career_track": "learning_path", "certification": "certification"}


async def _find_track(db: AsyncSession, kind: str, slug: str):
    if kind in ("learning_path", "career_track"):
        row = await db.scalar(select(LearningPath).where(LearningPath.slug == slug, LearningPath.status == LearningPathStatus.PUBLISHED))
        return ("learning_path", row) if row else (None, None)
    if kind == "certification":
        row = await db.scalar(select(Certification).where(Certification.slug == slug, Certification.status == CertificationStatus.PUBLISHED))
        return ("certification", row) if row else (None, None)
    raise HTTPException(status_code=400, detail="Unknown track type")


@router.get("/tracks/{kind}/{slug}", response_model=TrackState)
async def track_state(
    kind: str, slug: str, user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> TrackState:
    table, track = await _find_track(db, kind, slug)
    if track is None:
        raise HTTPException(status_code=404, detail="Track not found")
    row = await db.scalar(
        select(TrackEnrollment).where(TrackEnrollment.user_id == user.id, TrackEnrollment.kind == table, TrackEnrollment.track_id == track.id)
    )
    return TrackState(started=row is not None, started_at=row.started_at if row else None)


@router.put("/tracks/{kind}/{slug}", response_model=TrackState)
async def start_track(
    kind: str, slug: str, user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> TrackState:
    """Start a learning path, career track or certification track."""
    table, track = await _find_track(db, kind, slug)
    if track is None:
        raise HTTPException(status_code=404, detail="Track not found")
    row = await db.scalar(
        select(TrackEnrollment).where(TrackEnrollment.user_id == user.id, TrackEnrollment.kind == table, TrackEnrollment.track_id == track.id)
    )
    if row is None:
        # ON CONFLICT DO NOTHING: two quick clicks must not 500 on the unique key.
        await db.execute(
            pg_insert(TrackEnrollment)
            .values(id=uuid4(), user_id=user.id, kind=table, track_id=track.id)
            .on_conflict_do_nothing(constraint="uq_track_enrollment")
        )
        await db.commit()
        row = await db.scalar(
            select(TrackEnrollment).where(
                TrackEnrollment.user_id == user.id, TrackEnrollment.kind == table, TrackEnrollment.track_id == track.id
            )
        )
    return TrackState(started=True, started_at=row.started_at if row else None)


@router.delete("/tracks/{kind}/{slug}", response_model=TrackState)
async def leave_track(
    kind: str, slug: str, user: User = Depends(require_role(Role.ADMIN, Role.STUDENT)), db: AsyncSession = Depends(get_db)
) -> TrackState:
    """Stop following a track (course enrollments and progress are kept)."""
    table, track = await _find_track(db, kind, slug)
    if track is None:
        raise HTTPException(status_code=404, detail="Track not found")
    row = await db.scalar(
        select(TrackEnrollment).where(TrackEnrollment.user_id == user.id, TrackEnrollment.kind == table, TrackEnrollment.track_id == track.id)
    )
    if row is not None:
        await db.delete(row)
        await db.commit()
    return TrackState(started=False, started_at=None)
