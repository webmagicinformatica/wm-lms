"""Daily report email to the admin notification address: yesterday's numbers
(India time) compared with the day before, sent each morning.

Visitors, page views, top pages and referrers (app.services.site_visits),
new sign-ups, enrollments and top courses, active learners, lessons
completed, certificates issued, quiz attempts and pass rate, new push
subscribers, contact messages, "Notify me" sign-ups, new lesson ratings with
their written reviews, Premium passes (name, plan, amount, New / Renewal / Granted) with monthly auto-pay
starts, renewals and cancellations, emails sent/failed and site errors.
"""

import logging
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from html import escape

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.database import AsyncSessionLocal
from app.models.certificate import Certificate
from app.models.contact_message import ContactMessage
from app.models.course import Course
from app.models.course_waitlist import CourseWaitlistEntry
from app.models.email import EmailLog, EmailLogStatus
from app.models.enrollment import Enrollment
from app.models.error_log import AppErrorLog
from app.models.lesson_progress import LessonProgress
from app.models.notifications import NotificationDelivery, PushSubscription
from app.models.quiz_attempt import QuizAttempt
from app.models.site_visit import SitePageView, SiteVisitor
from app.models.youtube_click import YouTubeClick
from app.models.user import Role, User
from app.services.email_layout import AMBER, FONT, INK, LINE, MUTED, TEXT, button
from app.services.premium_autopay import autopay_counts_between
from app.services.premium_notifications import new_members_between
from app.services.ratings import ReviewRow, reviews_between
from app.services.site_visits import IST, today_ist

logger = logging.getLogger(__name__)

# Sent on the first hourly check from 09:00 India time.
SEND_HOUR_IST = 9


def _bounds(day: date) -> tuple[datetime, datetime]:
    start = datetime.combine(day, time.min, tzinfo=IST)
    return start, start + timedelta(days=1)


async def _count(db: AsyncSession, query) -> int:
    return int(await db.scalar(query) or 0)


@dataclass
class DayStats:
    visitors: int
    page_views: int
    signups: int
    enrollments: int
    active_learners: int
    lessons_completed: int
    certificates: int
    quiz_attempts: int
    quiz_passed: int
    push_subscribers: int
    contact_messages: int
    waitlist_signups: int
    emails_sent: int
    emails_failed: int
    errors: int
    reminders_sent: int
    reminders_worked: int
    youtube_clicks: int = 0


async def collect(db: AsyncSession, day: date) -> DayStats:
    start, end = _bounds(day)

    def between(col):
        return (col >= start, col < end)

    visitors, page_views = (
        await db.execute(
            select(func.count(), func.coalesce(func.sum(SiteVisitor.page_views), 0)).where(SiteVisitor.day == day)
        )
    ).one()
    quiz_attempts, quiz_passed = (
        await db.execute(
            select(func.count(QuizAttempt.id), func.count(QuizAttempt.id).filter(QuizAttempt.passed)).where(
                *between(QuizAttempt.created_at)
            )
        )
    ).one()
    emails_sent, emails_failed = (
        await db.execute(
            select(
                func.count(EmailLog.id).filter(EmailLog.status == EmailLogStatus.SENT),
                func.count(EmailLog.id).filter(EmailLog.status == EmailLogStatus.FAILED),
            ).where(*between(EmailLog.created_at), EmailLog.trigger_key != "daily_report")
        )
    ).one()
    return DayStats(
        visitors=int(visitors),
        page_views=int(page_views),
        signups=await _count(
            db, select(func.count(User.id)).where(User.role == Role.STUDENT, *between(User.created_at))
        ),
        enrollments=await _count(db, select(func.count(Enrollment.id)).where(*between(Enrollment.enrolled_at))),
        active_learners=await _count(
            db,
            select(func.count(func.distinct(LessonProgress.user_id))).where(*between(LessonProgress.completed_at)),
        ),
        lessons_completed=await _count(
            db, select(func.count(LessonProgress.id)).where(*between(LessonProgress.completed_at))
        ),
        certificates=await _count(db, select(func.count(Certificate.id)).where(*between(Certificate.issued_at))),
        quiz_attempts=int(quiz_attempts),
        quiz_passed=int(quiz_passed),
        push_subscribers=await _count(
            db, select(func.count(PushSubscription.id)).where(*between(PushSubscription.created_at))
        ),
        contact_messages=await _count(
            db, select(func.count(ContactMessage.id)).where(*between(ContactMessage.created_at))
        ),
        waitlist_signups=await _count(
            db, select(func.count(CourseWaitlistEntry.id)).where(*between(CourseWaitlistEntry.created_at))
        ),
        emails_sent=int(emails_sent),
        emails_failed=int(emails_failed),
        errors=await _count(db, select(func.count(AppErrorLog.id)).where(*between(AppErrorLog.created_at))),
        reminders_sent=await _count(
            db, select(func.count(NotificationDelivery.id)).where(*between(NotificationDelivery.sent_at))
        ),
        reminders_worked=await _count(
            db, select(func.count(NotificationDelivery.id)).where(*between(NotificationDelivery.returned_at))
        ),
        youtube_clicks=await _count(
            db, select(func.coalesce(func.sum(YouTubeClick.count), 0)).where(YouTubeClick.day == day)
        ),
    )


def _delta(now: int, before: int) -> str:
    if now == before:
        return f'<span style="color:{MUTED}">same as the day before</span>'
    diff = now - before
    color = "#15803d" if diff > 0 else "#b91c1c"
    arrow = "▲" if diff > 0 else "▼"
    return f'<span style="color:{color}">{arrow} {abs(diff):,} vs the day before</span>'


def _tile(label: str, now: int, before: int, note: str = "") -> str:
    return (
        f'<td width="50%" style="padding:6px;vertical-align:top">'
        f'<div style="border:1px solid {LINE};border-radius:12px;padding:14px 16px">'
        f'<div style="font-family:{FONT};font-size:12px;font-weight:600;color:{MUTED};text-transform:uppercase;letter-spacing:.5px">{label}</div>'
        f'<div style="font-family:{FONT};font-size:28px;font-weight:800;color:{INK};line-height:1.2;margin-top:4px">{now:,}</div>'
        f'<div style="font-family:{FONT};font-size:12px;margin-top:2px">{_delta(now, before)}</div>'
        + (f'<div style="font-family:{FONT};font-size:12px;color:{MUTED};margin-top:2px">{note}</div>' if note else "")
        + "</div></td>"
    )


def _tiles(rows: list[tuple]) -> str:
    cells = [_tile(*row) for row in rows]
    trs = "".join(f"<tr>{''.join(cells[i:i + 2])}</tr>" for i in range(0, len(cells), 2))
    return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 -6px 8px">{trs}</table>'


def _list_table(title: str, rows: list[tuple[str, int]], empty: str) -> str:
    head = f'<h2>{title}</h2>'
    if not rows:
        return head + f'<p class="small">{empty}</p>'
    body = "".join(
        f'<tr><td style="padding:8px 0;border-bottom:1px solid {LINE};font-family:{FONT};font-size:14px;color:{TEXT}">{escape(name)}</td>'
        f'<td align="right" style="padding:8px 0;border-bottom:1px solid {LINE};font-family:{FONT};font-size:14px;font-weight:700;color:{INK}">{count:,}</td></tr>'
        for name, count in rows
    )
    return head + f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px">{body}</table>'


def _stars(n: int) -> str:
    return f'<span style="color:{AMBER};letter-spacing:1px">{"★" * n}</span><span style="color:{LINE};letter-spacing:1px">{"★" * (5 - n)}</span>'


def _reviews_section(reviews: list[ReviewRow], site: str) -> str:
    head = f"<h2>New reviews ({len(reviews)})</h2>"
    if not reviews:
        return head + '<p class="small">No new lesson ratings.</p>'
    cards = []
    for r in reviews[:20]:
        where = escape(r.course_title or "") + (" › " if r.course_title else "") + escape(r.lesson_title)
        cards.append(
            f'<div style="border:1px solid {LINE};border-radius:12px;padding:12px 16px;margin:0 0 10px">'
            f'<div style="font-family:{FONT};font-size:16px">{_stars(r.rating)}'
            f'<span style="font-size:13px;font-weight:700;color:{INK};margin-left:6px">{r.rating}/5</span></div>'
            f'<div style="font-family:{FONT};font-size:15px;line-height:1.55;color:{INK};margin:6px 0">“{escape(r.feedback or "")}”</div>'
            f'<div style="font-family:{FONT};font-size:12px;line-height:1.5;color:{MUTED}">{where}<br>'
            f"{escape(r.user_name)} · {escape(r.user_email)}</div></div>"
        )
    more = (
        f'<p class="small">…and {len(reviews) - 20} more in Admin › Ratings.</p>' if len(reviews) > 20 else ""
    )
    return head + "".join(cards) + more + f'<p class="small"><a href="{site}/admin/ratings">See all ratings</a></p>'


def _premium_section(members: list[dict], site: str, autopay: dict[str, int] | None = None) -> str:
    counts = {tag: sum(1 for m in members if m["tag"] == tag) for tag in ("New", "Renewal", "Granted")}
    split = ", ".join(
        f"{n} {label}" for n, label in ((counts["New"], "new"), (counts["Renewal"], "renewals" if counts["Renewal"] != 1 else "renewal"), (counts["Granted"], "granted")) if n
    )
    autopay = autopay or {}
    autopay_line = (
        f"Monthly auto-pay: {autopay.get('started', 0)} started, {autopay.get('renewed', 0)} renewed, "
        f"{autopay.get('cancelled', 0)} cancelled"
        if any(autopay.values())
        else ""
    )
    head = (
        f"<h2>Premium passes ({len(members)})</h2>"
        + (f'<p class="small">{split}</p>' if split else "")
        + (f'<p class="small">{autopay_line}</p>' if autopay_line else "")
    )
    if not members:
        return head + '<p class="small">No new Premium passes.</p>'
    cell = f"padding:8px 0;border-bottom:1px solid {LINE};font-family:{FONT};font-size:14px;color:{TEXT}"
    rows = "".join(
        f'<tr><td style="{cell}"><strong style="color:{INK}">{escape(m["name"] or m["email"])}</strong><br>'
        f'<span style="font-size:12px;color:{MUTED}">{escape(m["email"])}</span></td>'
        f'<td style="{cell};white-space:nowrap;padding-left:8px">{escape(m["plan"])}<br>'
        f'<span style="font-size:12px;color:{MUTED}">{escape(m["tag"])}</span></td>'
        f'<td align="right" style="{cell};font-weight:700;color:{INK};white-space:nowrap;padding-left:8px">{escape(m["amount"])}</td></tr>'
        for m in members[:30]
    )
    more = f'<p class="small">…and {len(members) - 30} more.</p>' if len(members) > 30 else ""
    return (
        head
        + f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px">{rows}</table>'
        + more
        + f'<p class="small"><a href="{site}/admin/premium">Open Premium members</a></p>'
    )


async def build_report(db: AsyncSession, day: date) -> tuple[str, str]:
    """(subject, html body) for `day`."""
    now, before = await collect(db, day), await collect(db, day - timedelta(days=1))
    start, end = _bounds(day)

    top_courses = (
        await db.execute(
            select(Course.title, func.count(Enrollment.id))
            .join(Course, Course.id == Enrollment.course_id)
            .where(Enrollment.enrolled_at >= start, Enrollment.enrolled_at < end)
            .group_by(Course.title)
            .order_by(func.count(Enrollment.id).desc())
            .limit(5)
        )
    ).all()
    top_pages = (
        await db.execute(
            select(SitePageView.path, SitePageView.views)
            .where(SitePageView.day == day)
            .order_by(SitePageView.views.desc())
            .limit(8)
        )
    ).all()
    referrers = (
        await db.execute(
            select(SiteVisitor.referrer_host, func.count())
            .where(SiteVisitor.day == day, SiteVisitor.referrer_host != "")
            .group_by(SiteVisitor.referrer_host)
            .order_by(func.count().desc())
            .limit(5)
        )
    ).all()
    totals = (
        await db.execute(
            select(
                select(func.count(User.id)).where(User.role == Role.STUDENT).scalar_subquery(),
                select(func.count(Enrollment.id)).scalar_subquery(),
                select(func.count(PushSubscription.id)).scalar_subquery(),
            )
        )
    ).one()

    reviews = await reviews_between(db, start, end)
    premium_members = await new_members_between(db, start, end)
    autopay = await autopay_counts_between(db, start, end)
    low_reviews = sum(1 for r in reviews if r.rating <= 2)

    site = get_settings().frontend_base_url.rstrip("/")
    pretty = day.strftime("%A, %-d %B %Y")
    pass_rate = f"{round(now.quiz_passed / now.quiz_attempts * 100)}% passed" if now.quiz_attempts else ""
    pages_per_visitor = f"{now.page_views / now.visitors:.1f} pages per visitor" if now.visitors else ""

    attention = []
    if now.emails_failed:
        attention.append(f"{now.emails_failed} email(s) failed to send")
    if now.errors:
        attention.append(f"{now.errors} site error(s) were logged")
    if low_reviews:
        attention.append(f"{low_reviews} low rating(s) of 1–2 stars")
    if now.contact_messages:
        attention.append(f"{now.contact_messages} new contact message(s) to answer")
    attention_html = (
        f'<div style="margin:0 0 20px;padding:12px 16px;border-radius:12px;background:#fff7ed;border:1px solid #fed7aa;'
        f'font-family:{FONT};font-size:14px;line-height:1.6;color:#9a3412"><strong>Needs a look:</strong> '
        + "; ".join(attention)
        + ".</div>"
        if attention
        else ""
    )

    body = f"""
<h1>Your daily report</h1>
<p class="small">{pretty} (India time) compared with the day before.</p>
{attention_html}
<h2>Traffic</h2>
{_tiles([("Visitors", now.visitors, before.visitors, pages_per_visitor), ("Page views", now.page_views, before.page_views)])}
<h2>Growth</h2>
{_tiles([("New sign-ups", now.signups, before.signups), ("Enrollments", now.enrollments, before.enrollments),
         ("Notification subscribers", now.push_subscribers, before.push_subscribers), ("“Notify me” sign-ups", now.waitlist_signups, before.waitlist_signups)])}
<h2>Learning</h2>
{_tiles([("Active learners", now.active_learners, before.active_learners, "opened and finished a lesson"), ("Lessons completed", now.lessons_completed, before.lessons_completed),
         ("Quiz attempts", now.quiz_attempts, before.quiz_attempts, pass_rate), ("Certificates issued", now.certificates, before.certificates),
         ("Come-back reminders sent", now.reminders_sent, before.reminders_sent, "to students away a week or more"), ("Came back after a reminder", now.reminders_worked, before.reminders_worked, "opened a lesson again")])}
{_premium_section(premium_members, site, autopay)}
{_reviews_section(reviews, site)}
{_list_table("Most enrolled courses", [(t, c) for t, c in top_courses], "No new enrollments.")}
{_list_table("Top pages", [(p, v) for p, v in top_pages], "No visits recorded yet.")}
{_list_table("Where visitors came from", [(h, c) for h, c in referrers], "No referrals from other sites (direct visits, bookmarks or apps).")}
<h2>Health</h2>
{_tiles([("Emails sent", now.emails_sent, before.emails_sent), ("Emails failed", now.emails_failed, before.emails_failed),
         ("Site errors", now.errors, before.errors), ("Contact messages", now.contact_messages, before.contact_messages)])}
<p class="small">All time: <strong>{totals[0]:,}</strong> students · <strong>{totals[1]:,}</strong> enrollments · <strong>{totals[2]:,}</strong> notification devices.</p>
{button(f"{site}/admin/analytics", "Open the admin dashboard")}
<p class="small">Visitors are counted without cookies and without storing IP addresses; bots and admin pages are excluded. Turn this report off in Admin › Notifications.</p>
"""
    subject = f"Daily report · {day.strftime('%-d %b')}: {now.visitors:,} visitors, {now.signups:,} sign-ups, {now.enrollments:,} enrollments"
    return subject, body


async def send_report(day: date | None = None) -> str | None:
    """Builds and emails the report (default: yesterday). Returns the
    recipient, or None when no notification address is set."""
    from app.services.mailer import get_notify_email, send_email

    day = day or today_ist() - timedelta(days=1)
    async with AsyncSessionLocal() as db:
        to = await get_notify_email(db)
        if not to:
            return None
        subject, body = await build_report(db, day)
    await send_email(to, subject, body, trigger_key="daily_report")
    return to


async def maybe_send_daily_report() -> None:
    """Hourly check: from 09:00 India time, send yesterday's report once."""
    from app.services.notifications import get_notification_settings

    if datetime.now(IST).hour < SEND_HOUR_IST:
        return
    async with AsyncSessionLocal() as db:
        settings = await get_notification_settings(db)
        if not settings.daily_report_enabled or settings.daily_report_last_sent_on == today_ist():
            return
        # Mark first so a slow send can't make the next check send twice.
        settings.daily_report_last_sent_on = today_ist()
        await db.commit()
    try:
        await send_report()
    except Exception:
        logger.exception("daily report failed")
