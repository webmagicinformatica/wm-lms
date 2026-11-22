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
from app.models.site_visit import SitePageView, SiteVisitor
from app.models.user import Role, User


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

        print("=== TRAFFIC (per day, India time)")
        rows = (await db.execute(
            select(SiteVisitor.day, func.count(), func.sum(SiteVisitor.page_views)).group_by(SiteVisitor.day).order_by(SiteVisitor.day)
        )).all()
        for day, visitors, views in rows:
            print(f"{day}: visitors={visitors} page_views={views}")
        print("=== TOP PAGES (all days)")
        for path, views in (await db.execute(
            select(SitePageView.path, func.sum(SitePageView.views)).group_by(SitePageView.path).order_by(func.sum(SitePageView.views).desc()).limit(25)
        )).all():
            print(f"{views:6d}  {path}")
        print("=== REFERRERS (all days)")
        for host, n in (await db.execute(
            select(SiteVisitor.referrer_host, func.count()).where(SiteVisitor.referrer_host != "").group_by(SiteVisitor.referrer_host).order_by(func.count().desc()).limit(15)
        )).all():
            print(f"{n:6d}  {host}")
        print("=== LANDING PAGES (first page of the day)")
        for path, n in (await db.execute(
            select(SiteVisitor.first_path, func.count()).group_by(SiteVisitor.first_path).order_by(func.count().desc()).limit(15)
        )).all():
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
