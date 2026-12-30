"""Read-only snapshot of the site for planning: traffic, sign-ups,
enrollments and waitlists per course, audiences (newsletter, push, Notify me),
top pages and referrers. Changes nothing.

Usage: docker compose exec backend python -m app.scripts.site_stats
"""

import asyncio
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from app.database import AsyncSessionLocal
from app.models.course import Course
from app.models.course_waitlist import CourseWaitlistEntry
from app.models.enrollment import Enrollment, EnrollmentStatus
from app.models.lesson_progress import LessonProgress
from app.models.newsletter import NewsletterSubscriber
from app.models.notifications import PushSubscription
from app.models.site_visit import SiteVisitor
from app.models.user import Role, User
from app.services import site_visits


async def main() -> None:
    now = datetime.now(timezone.utc)
    async with AsyncSessionLocal() as db:
        print("=== AUDIENCE")
        students = await db.scalar(select(func.count(User.id)).where(User.role == Role.STUDENT))
        print(f"students: {students}")
        for days in (7, 30, 90):
            n = await db.scalar(select(func.count(User.id)).where(User.role == Role.STUDENT, User.created_at >= now - timedelta(days=days)))
            e = await db.scalar(select(func.count(Enrollment.id)).where(Enrollment.enrolled_at >= now - timedelta(days=days)))
            a = await db.scalar(select(func.count(func.distinct(LessonProgress.user_id))).where(LessonProgress.completed_at >= now - timedelta(days=days)))
            print(f"last {days}d: signups={n} enrollments={e} active_learners={a}")
        print(f"newsletter: {await db.scalar(select(func.count(NewsletterSubscriber.id)))}")
        print(f"push devices: {await db.scalar(select(func.count(PushSubscription.id)))} (signed in: {await db.scalar(select(func.count(PushSubscription.id)).where(PushSubscription.user_id.is_not(None)))})")
        print(f"notify-me entries: {await db.scalar(select(func.count(CourseWaitlistEntry.id)))}")

        # People only, with bots counted beside them (TR-04: the same split as Admin › Website traffic).
        print("=== TRAFFIC (per day, India time; people, then bots)")
        first = await db.scalar(select(func.min(SiteVisitor.day)))
        if first:
            for d in await site_visits.daily_counts(db, first, site_visits.today_ist()):
                if d["people"] or d["bots"]:
                    print(f"{d['day']}: visitors={d['people']} page_views={d['people_page_views']} bots={d['bots']}")
            end = site_visits.today_ist()
            print("=== TOP PAGES (all days, people)")
            for path, views in await site_visits.top_pages(db, first, end, "people", limit=25):
                print(f"{views:6d}  {path}")
            print("=== REFERRERS (all days, people)")
            for host, n in await site_visits.referrers(db, first, end, "people", limit=15):
                print(f"{n:6d}  {host}")
            print("=== LANDING PAGES (first page of the day, people)")
            for path, n in await site_visits.landing_pages(db, first, end, "people", limit=15):
                print(f"{n:6d}  {path}")

        print("=== COURSES (status | price | active enrollments | enrolled last 30d | notify-me)")
        courses = (await db.execute(select(Course.slug, Course.status, Course.price, Course.id).order_by(Course.title))).all()
        for slug, status, price, cid in courses:
            act = await db.scalar(select(func.count(Enrollment.id)).where(Enrollment.course_id == cid, Enrollment.status == EnrollmentStatus.ACTIVE))
            rec = await db.scalar(select(func.count(Enrollment.id)).where(Enrollment.course_id == cid, Enrollment.enrolled_at >= now - timedelta(days=30)))
            wl = await db.scalar(select(func.count(CourseWaitlistEntry.id)).where(CourseWaitlistEntry.course_id == cid))
            print(f"{slug} | {status.value} | {price} | {act} | {rec} | {wl}")


if __name__ == "__main__":
    asyncio.run(main())
