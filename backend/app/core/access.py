from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import Depends, HTTPException, status

from app.core.deps import get_current_user
from app.database import get_db
from app.models.classroom import ClassroomBatch, ClassroomCourse
from app.models.community import CommunityPost, CommunityScope
from app.models.course import Course, CourseStatus, Lesson, Section, SectionLesson
from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
from app.models.lab import CourseLabAttachment, Lab
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionStatus
from app.models.subscription_plan import SubscriptionPlanDefinition
from app.models.user import Role, User

# Known togglable feature keys, admin-edited per plan on
# /admin/subscription-plans (SubscriptionPlanDefinition.feature_flags). A key
# missing from a plan's dict is treated as disabled.
PLAN_FEATURES = {
    "job_board": "Job Opportunities",
    "instructor_connect": "Connect with Instructor",
}


async def _subscriptions_switched_off(db: AsyncSession) -> bool:
    """While an admin has subscriptions switched off (Admin > Site features)
    nothing can be bought, so every plan perk is open to every student
    instead of being permanently locked. Switching subscriptions back on
    restores the paid gates."""
    from app.services.site_features import get_site_features  # avoids an import cycle via core.deps

    return not (await get_site_features(db)).subscriptions_enabled


async def courses_hidden(db: AsyncSession) -> bool:
    """P6-22: courses switched off on the public site. Free-preview lessons,
    quizzes and labs then need real access like any other item."""
    from app.services.site_features import get_site_features  # avoids an import cycle via core.deps

    return not (await get_site_features(db)).courses_visible


def not_expired_clause():
    """A subscription past its current_period_end is treated as not live --
    this is how TRIAL auto-expiry works without a cron job (nothing flips
    `status`, this just stops counting it as live). Real Razorpay
    subscriptions get current_period_end pushed forward on every successful
    charge, so paying subscribers are unaffected; if a charge fails and
    nothing renews it, access correctly lapses until the next successful
    charge. Public (no leading underscore) so bulk callers outside this
    module, e.g. the admin user list, can reuse the same "still live" filter."""
    now = datetime.now(timezone.utc)
    return or_(Subscription.current_period_end.is_(None), Subscription.current_period_end > now)


async def get_live_subscription(db: AsyncSession, user_id) -> Subscription | None:
    """The user's current live subscription (CREATED or ACTIVE, not expired),
    if any. Used both to gate access and to block starting a second
    subscription/trial at checkout."""
    return await db.scalar(
        select(Subscription).where(
            Subscription.user_id == user_id,
            Subscription.status.in_((SubscriptionStatus.CREATED, SubscriptionStatus.ACTIVE)),
            not_expired_clause(),
            # Premium auto-pay rows (P7) follow the Premium rules in
            # services/premium.py; an unpaid auto-pay checkout (CREATED, no
            # end date) must not read as a live old-style subscription.
            Subscription.autopay_state.is_(None),
        )
    )


async def has_active_subscription(
    db: AsyncSession, user_id, *, plan: SubscriptionPlan | None = None
) -> bool:
    """Single source of truth for "does this user have a live subscription" --
    shared by catalog.py (any plan unlocks the course catalog) and
    has_plan_feature below. Keeping call sites on this one query means they
    can't drift."""
    query = select(Subscription).where(
        Subscription.user_id == user_id,
        Subscription.status == SubscriptionStatus.ACTIVE,
        not_expired_clause(),
    )
    if plan is not None:
        query = query.where(Subscription.plan == plan)
    return await db.scalar(query) is not None


async def has_plan_feature(db: AsyncSession, user: User, feature_key: str) -> bool:
    """Generic per-plan feature gate (see PLAN_FEATURES) -- toggled per plan
    by admins on /admin/subscription-plans. Staff (admin/instructor) always
    pass. Otherwise the flags of the user's live ACTIVE subscription's plan
    apply; a Premium pass is a PREMIUM row, so pass holders get the
    PREMIUM plan's flags."""
    if user.role in (Role.ADMIN, Role.INSTRUCTOR):
        return True
    if feature_key == "job_board":
        # Once Premium is launched, jobs are a Premium feature (the one
        # "is Premium" rule); before that, the old per-plan job_board flag.
        from app.services.premium import has_premium
        from app.services.site_features import get_site_features

        if (await get_site_features(db)).premium_enabled:
            return await has_premium(db, user)
    if await _subscriptions_switched_off(db):
        return True
    subscription = await db.scalar(
        select(Subscription).where(
            Subscription.user_id == user.id,
            Subscription.status == SubscriptionStatus.ACTIVE,
            not_expired_clause(),
        )
    )
    if subscription is None:
        return False
    plan_def = await db.scalar(
        select(SubscriptionPlanDefinition).where(SubscriptionPlanDefinition.plan == subscription.plan)
    )
    return bool(plan_def and plan_def.feature_flags.get(feature_key, False))


def require_plan_feature(feature_key: str):
    """Composes exactly like require_role(...): Depends(require_plan_feature("job_board"))."""

    async def _check(
        user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> User:
        if not await has_plan_feature(db, user, feature_key):
            label = PLAN_FEATURES.get(feature_key, feature_key)
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"{label} is not included in your current plan",
            )
        return user

    return _check


async def has_old_plan_premium_perks(db: AsyncSession, user: User) -> bool:
    """NOT "is Premium" (that is services/premium.has_premium). The perks of the
    old monthly PREMIUM plan: CV upload on the profile and the 1:1 "Ask
    instructor" booking prompt. Staff always pass; while old subscriptions are
    switched off (Admin > Site features) every user passes, so nothing is
    permanently locked; with them on, a live ACTIVE PREMIUM subscription is
    needed -- a Premium pass is exactly such a row, so pass holders
    qualify too."""
    if user.role in (Role.ADMIN, Role.INSTRUCTOR):
        return True
    if await _subscriptions_switched_off(db):
        return True
    return await has_active_subscription(db, user.id, plan=SubscriptionPlan.PREMIUM)


def owned_enrollment_clauses() -> tuple:
    """An enrollment that opens the course on its own: active and not a
    PREMIUM one (bought, free, or granted by an admin). A PREMIUM enrollment
    only lists the course in My Learning; access then comes from the live
    pass in has_course_access. Use this wherever "already owns the course"
    is asked (checkout, cart, the course page)."""
    return (
        Enrollment.status == EnrollmentStatus.ACTIVE,
        Enrollment.source != EnrollmentSource.PREMIUM,
    )


async def _has_active_enrollment(db: AsyncSession, user_id: UUID, course_id: UUID) -> bool:
    enrollment = await db.scalar(
        select(Enrollment.id).where(
            Enrollment.user_id == user_id,
            Enrollment.course_id == course_id,
            *owned_enrollment_clauses(),
        )
    )
    return enrollment is not None


async def has_course_access(db: AsyncSession, user: User, course: Course) -> bool:
    """Course content access. Not "is Premium" (admins aside, it ignores the
    rule in services/premium.py). The last clause is any live ACTIVE
    subscription -- old plans and the Premium pass alike -- for courses
    marked included_in_subscription ("Included in Premium", the column
    default), so pass holders open those courses too. A PREMIUM enrollment
    alone opens nothing: when the pass ends, so does access (Phase 9a)."""
    return (
        user.role == Role.ADMIN
        or (user.role == Role.INSTRUCTOR and user.id == course.instructor_id)
        or await _has_active_enrollment(db, user.id, course.id)
        or (course.included_in_subscription and await has_active_subscription(db, user.id))
    )


async def _lesson_in_published_course(db: AsyncSession, lesson_id: UUID) -> bool:
    """A preview lesson opens to everyone only through a Published course (BLUEPRINT v53): the course page hides a
    Coming-soon course's previews, and the content routes must not open them by id either."""
    return await db.scalar(
        select(SectionLesson.id)
        .join(Section, SectionLesson.section_id == Section.id)
        .join(Course, Section.course_id == Course.id)
        .where(SectionLesson.lesson_id == lesson_id, Course.status == CourseStatus.PUBLISHED)
        .limit(1)
    ) is not None


async def _lab_in_published_course(db: AsyncSession, lab_id: UUID) -> bool:
    """Lab twin of _lesson_in_published_course."""
    return await db.scalar(
        select(CourseLabAttachment.id)
        .join(Course, CourseLabAttachment.course_id == Course.id)
        .where(CourseLabAttachment.lab_id == lab_id, Course.status == CourseStatus.PUBLISHED)
        .limit(1)
    ) is not None


async def authorize_lesson_access(
    db: AsyncSession, lesson: Lesson, course_id: UUID | None, user: User | None
) -> SectionLesson | None:
    """Raises if the caller can't see this lesson's real content/resources.
    Returns the SectionLesson link (for order), if course_id was given and
    matched. Shared by the content-fetch and rating routes in catalog.py,
    mirroring _authorize_quiz_access there. Not used for LESSON-scope
    community access -- that always requires has_course_access regardless
    of is_preview, since community has no anonymous-read carve-out."""
    link = None
    if course_id is not None:
        link = await db.scalar(
            select(SectionLesson)
            .join(Section, SectionLesson.section_id == Section.id)
            .where(SectionLesson.lesson_id == lesson.id, Section.course_id == course_id)
        )

    if lesson.is_preview and not await courses_hidden(db) and await _lesson_in_published_course(db, lesson.id):
        return link

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Login required to view this lesson"
        )

    if link is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="course_id is required")

    course = await db.get(Course, course_id)
    if not await has_course_access(db, user, course):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Enrollment required")

    return link


async def authorize_lab_access(
    db: AsyncSession, lab: Lab, course_id: UUID | None, user: User | None
) -> CourseLabAttachment | None:
    """Raises if the caller can't see this lab's real content/resources.
    Returns the CourseLabAttachment link (for section_id/order), if course_id
    was given and matched. Preview labs in a Published course are open to
    anyone, like preview lessons; every other lab requires login + course access."""
    link = None
    if course_id is not None:
        link = await db.scalar(
            select(CourseLabAttachment).where(
                CourseLabAttachment.lab_id == lab.id, CourseLabAttachment.course_id == course_id
            )
        )

    if lab.is_preview and not await courses_hidden(db) and await _lab_in_published_course(db, lab.id):
        return link

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Login required to view this lab"
        )

    if link is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="course_id is required")

    course = await db.get(Course, course_id)
    if not await has_course_access(db, user, course):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Enrollment required")

    return link


async def has_classroom_access(db: AsyncSession, user: User, classroom_id: UUID) -> bool:
    """ADMIN always; INSTRUCTOR if they own any Course bundled into this
    Classroom; otherwise the user needs an ACTIVE Enrollment whose
    classroom_batch_id belongs to one of this Classroom's batches (set when
    a Classroom purchase enrolls them in each of its courses, see
    services/enrollment.py)."""
    if user.role == Role.ADMIN:
        return True

    if user.role == Role.INSTRUCTOR:
        owns_a_course = await db.scalar(
            select(ClassroomCourse.id)
            .join(Course, ClassroomCourse.course_id == Course.id)
            .where(ClassroomCourse.classroom_id == classroom_id, Course.instructor_id == user.id)
            .limit(1)
        )
        if owns_a_course is not None:
            return True

    enrollment = await db.scalar(
        select(Enrollment.id)
        .join(ClassroomBatch, Enrollment.classroom_batch_id == ClassroomBatch.id)
        .where(
            ClassroomBatch.classroom_id == classroom_id,
            Enrollment.user_id == user.id,
            Enrollment.status == EnrollmentStatus.ACTIVE,
        )
        .limit(1)
    )
    return enrollment is not None


async def can_moderate_community_scope(
    db: AsyncSession,
    user: User,
    scope: CommunityScope,
    course_id: UUID | None,
    classroom_id: UUID | None,
) -> bool:
    """Who may pin/remove a post in this scope (or see removed-post details):
    ADMIN always; for COURSE/LESSON scope, the owning course's instructor;
    for CLASSROOM scope, an instructor owning any course bundled into it;
    GLOBAL has no single owner, so only ADMIN. Takes plain scope/ids rather
    than a CommunityPost row so list/read routes can compute one
    viewer_can_moderate flag per request (every post in a given scope
    resolves to the same answer) without needing a specific post loaded."""
    if user.role == Role.ADMIN:
        return True

    if user.role != Role.INSTRUCTOR:
        return False

    if scope in (CommunityScope.COURSE, CommunityScope.LESSON):
        course = await db.get(Course, course_id)
        return course is not None and course.instructor_id == user.id

    if scope == CommunityScope.CLASSROOM:
        owns_a_course = await db.scalar(
            select(ClassroomCourse.id)
            .join(Course, ClassroomCourse.course_id == Course.id)
            .where(ClassroomCourse.classroom_id == classroom_id, Course.instructor_id == user.id)
            .limit(1)
        )
        return owns_a_course is not None

    return False


async def ensure_can_moderate_post(db: AsyncSession, user: User, post: CommunityPost) -> None:
    """Call inline after loading the CommunityPost row (same spirit as
    ensure_course_owner_or_admin in core/deps.py -- just async, since the
    CLASSROOM case needs a join the caller can't have pre-loaded)."""
    allowed = await can_moderate_community_scope(db, user, post.scope, post.course_id, post.classroom_id)
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="You cannot moderate this post"
        )


def ensure_not_community_banned(user: User) -> None:
    """Blocks every Community write path (post/reply/upvote/report) for a
    user an admin has banned -- reads are unaffected, only called from the
    write routes in api/routes/community.py."""
    if user.community_banned:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="You are banned from the Community"
        )
