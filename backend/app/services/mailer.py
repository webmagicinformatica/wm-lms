import asyncio
import html
import logging
import re
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from sqlalchemy import select

from app.core.crypto import decrypt_secret
from app.database import AsyncSessionLocal
from app.models.email import EmailLog, EmailLogStatus, EmailTrigger, SmtpEncryption, SmtpSettings
from app.config import get_settings
from app.services import azure_email, gmail_oauth
from app.services.email_layout import wrap_email
from app.services.error_log import record_error

logger = logging.getLogger("app.mailer")

# Fire-and-forget sends are scheduled via asyncio.create_task -- keep a
# reference to each task so it isn't garbage-collected mid-flight (asyncio
# only holds a weak reference to tasks nobody else is awaiting).
_background_tasks: set[asyncio.Task] = set()

# Background (fire-and-forget) emails each open a DB session and hold it for
# the whole send. On 29 Nov the daily come-back reminders queued ~530 at once,
# took every pooled connection (10 + 20 overflow) and all of them, plus the
# daily report, failed with a pool TimeoutError. At most this many send at a
# time; the rest wait their turn instead of failing.
MAX_CONCURRENT_BACKGROUND_EMAILS = 4
_send_slots: asyncio.Semaphore | None = None


def _slots() -> asyncio.Semaphore:
    global _send_slots
    if _send_slots is None:
        _send_slots = asyncio.Semaphore(MAX_CONCURRENT_BACKGROUND_EMAILS)
    return _send_slots


def _fire_and_forget(coro) -> None:
    task = asyncio.create_task(coro)
    _background_tasks.add(task)
    task.add_done_callback(_background_tasks.discard)


def render_template(text: str, context: dict[str, str]) -> str:
    def _replace(match: re.Match) -> str:
        key = match.group(1).strip()
        return str(context.get(key, match.group(0)))

    return re.sub(r"{{\s*([\w.]+)\s*}}", _replace, text)


def _smtp_send(settings: SmtpSettings, to_email: str, subject: str, html_body: str) -> None:
    message = MIMEMultipart("alternative")
    message["Subject"] = subject
    message["From"] = f"{settings.from_name} <{settings.from_email}>" if settings.from_name else settings.from_email
    message["To"] = to_email
    message.attach(MIMEText(html_body, "html"))

    password = decrypt_secret(settings.encrypted_password) if settings.encrypted_password else ""

    if settings.encryption == SmtpEncryption.SSL:
        client = smtplib.SMTP_SSL(settings.host, settings.port, timeout=15)
    else:
        client = smtplib.SMTP(settings.host, settings.port, timeout=15)

    try:
        if settings.encryption == SmtpEncryption.STARTTLS:
            client.starttls()
        if settings.username:
            client.login(settings.username, password)
        client.sendmail(settings.from_email, [to_email], message.as_string())
    finally:
        client.quit()


async def _get_smtp_settings(db, *, require_active: bool) -> SmtpSettings | None:
    settings = await db.scalar(select(SmtpSettings).limit(1))
    if settings is None or not settings.host or not settings.from_email:
        return None
    if require_active and not settings.is_active:
        return None
    return settings


async def _resolve_channel(db, *, require_active: bool):
    """Picks how outbound mail gets sent. A connected Gmail OAuth account
    (app.services.gmail_oauth) always wins over the raw-credentials
    SmtpSettings row when both are configured -- an admin who went through
    the OAuth connect flow clearly wants that account used, and mixing the
    two silently would be confusing. Falls back to SmtpSettings otherwise.

    Azure Communication Services takes precedence over both: the admin row
    (Email sending page) when on and complete, else the server environment
    (see app.services.azure_email.resolve_config). Its "settings" carry the
    resolved Azure config plus the reply-to address: the admin's notify/from
    address, so replies to site emails still reach the team's inbox."""
    acs_config = await azure_email.resolve_config(db)
    if acs_config is not None:
        return "azure", azure_email.AzureChannel(config=acs_config, reply_to=await get_notify_email(db))

    gmail_settings = await (
        gmail_oauth.get_active_settings(db) if require_active else gmail_oauth.get_connected_settings(db)
    )
    if gmail_settings is not None:
        return "gmail", gmail_settings

    smtp_settings = await _get_smtp_settings(db, require_active=require_active)
    if smtp_settings is not None:
        return "smtp", smtp_settings

    return None, None


def _send_sync(channel: str, settings, to_email: str, subject: str, html_body: str) -> None:
    # Every email goes out in the branded frame (no-op if already wrapped).
    html_body = wrap_email(html_body)
    if channel == "azure":
        azure_email.send_sync(to_email, subject, html_body, reply_to=settings.reply_to, config=settings.config)
    elif channel == "gmail":
        gmail_oauth.send_sync(settings, to_email, subject, html_body)
    else:
        _smtp_send(settings, to_email, subject, html_body)


async def emails_switched_off(db) -> bool:
    """P6-24: Site Features → "Send emails" off stops every outbound email."""
    from app.services.site_features import get_site_features

    return not (await get_site_features(db)).emails_enabled


async def send_email(
    to_email: str, subject: str, html_body: str, *, trigger_key: str = "manual", admin_test: bool = False
) -> None:
    """Sends immediately (awaited) and writes an EmailLog row -- used by the
    admin "send test email" actions, which want to know the outcome right
    away rather than fire-and-forget. Ignores is_active so an admin can test
    a connection before flipping the "Active" switch on."""
    async with AsyncSessionLocal() as db:
        # An admin's own "send test email" still goes out (to check a connection).
        if not admin_test and await emails_switched_off(db):
            logger.info("Emails are switched off; not sending %s to %s", trigger_key, to_email)
            return
        channel, settings = await _resolve_channel(db, require_active=False)
        if settings is None:
            raise RuntimeError("No mail channel is configured yet (set up Azure, connect Gmail or set SMTP host/from address)")

        try:
            await asyncio.to_thread(_send_sync, channel, settings, to_email, subject, html_body)
            db.add(
                EmailLog(
                    trigger_key=trigger_key,
                    recipient=to_email,
                    subject=subject,
                    status=EmailLogStatus.SENT,
                )
            )
            await db.commit()
        except Exception as exc:
            db.add(
                EmailLog(
                    trigger_key=trigger_key,
                    recipient=to_email,
                    subject=subject,
                    status=EmailLogStatus.FAILED,
                    error_message=str(exc)[:2000],
                )
            )
            await db.commit()
            raise


def _html_context(context: dict[str, str], html_keys: frozenset[str] | None) -> dict[str, str]:
    """For the body: when `html_keys` is given, every other value is
    HTML-escaped (quotes too), so free text such as a learner's name or a
    job title from a company feed is safe even inside an attribute of an
    admin-edited template. `html_keys` lists the values that are markup."""
    if html_keys is None:
        return context
    return {k: (str(v) if k in html_keys else html.escape(str(v), quote=True)) for k, v in context.items()}


async def _send_triggered_email(
    trigger_key: str, to_email: str, context: dict[str, str], html_keys: frozenset[str] | None = None
) -> None:
    """Everything from trigger lookup through the actual send is wrapped in
    one try/except: this whole coroutine runs unawaited via
    asyncio.create_task (see trigger_email below), so any exception that
    escapes it -- not just a send failure, but a bad channel lookup, a
    broken DB query, whatever -- would otherwise be swallowed by asyncio
    with no EmailLog row and no record_error, i.e. a completely silent
    failure. That happened for real: before the Gmail OAuth migration was
    applied, _resolve_channel's query against the not-yet-existing
    gmail_oauth_settings table raised here, uncaught, and every trigger
    (including password reset) silently no-opped."""
    async with _slots():
        await _send_triggered_email_now(trigger_key, to_email, context, html_keys)


async def _send_triggered_email_now(
    trigger_key: str, to_email: str, context: dict[str, str], html_keys: frozenset[str] | None = None
) -> None:
    subject = trigger_key
    async with AsyncSessionLocal() as db:
        try:
            trigger = await db.scalar(select(EmailTrigger).where(EmailTrigger.key == trigger_key))
            if trigger is None or not trigger.is_enabled:
                return
            if await emails_switched_off(db):
                logger.info("Emails are switched off; not sending %s to %s", trigger_key, to_email)
                return

            channel, settings = await _resolve_channel(db, require_active=True)
            if settings is None:
                return

            # Variables every template can use, on top of the trigger's own.
            context = {"site_url": get_settings().frontend_base_url.rstrip("/"), **context}
            subject = render_template(trigger.subject, context)
            body = render_template(trigger.body_html, _html_context(context, html_keys))

            await asyncio.to_thread(_send_sync, channel, settings, to_email, subject, body)
            db.add(
                EmailLog(
                    trigger_key=trigger_key,
                    recipient=to_email,
                    subject=subject,
                    status=EmailLogStatus.SENT,
                )
            )
        except Exception as exc:
            logger.warning("Failed to send trigger email %s to %s: %s", trigger_key, to_email, exc)
            db.add(
                EmailLog(
                    trigger_key=trigger_key,
                    recipient=to_email,
                    subject=subject,
                    status=EmailLogStatus.FAILED,
                    error_message=str(exc)[:2000],
                )
            )
            await record_error(exc, source="mail", method="trigger", path=f"{trigger_key}: {to_email}")
        await db.commit()


async def get_notify_email(db) -> str | None:
    """Where internally-directed triggers (e.g. contact_form_received) should
    go -- the admin's configured notify_email, falling back to from_email,
    then to the connected Gmail account if that's the only channel set up
    (a bare Gmail OAuth connection has no notify_email field of its own)."""
    settings = await db.scalar(select(SmtpSettings).limit(1))
    if settings is not None and (settings.notify_email or settings.from_email):
        return settings.notify_email or settings.from_email

    gmail_settings = await gmail_oauth.get_connected_settings(db)
    if gmail_settings is not None:
        return gmail_settings.connected_email

    return None


def trigger_email(
    trigger_key: str, to_email: str, context: dict[str, str], *, html_keys: frozenset[str] | None = None
) -> None:
    """Fire-and-forget: schedules the send on a fresh DB session so it never
    blocks or fails the caller's request. Never raises -- an unconfigured or
    disabled trigger, or a broken SMTP connection, just results in an
    EmailLog(FAILED) row or no-op, not a 500 for the underlying action.

    `html_keys`: when given, the subject gets the values as plain text and
    the body gets every value HTML-escaped except these keys (markup)."""
    _fire_and_forget(_send_triggered_email(trigger_key, to_email, context, html_keys))


async def send_trigger_test(trigger_key: str, to_email: str, db) -> None:
    """Awaited version used by the admin "send test" button, so the request
    can report success/failure back to the form instead of firing blind."""
    trigger = await db.scalar(select(EmailTrigger).where(EmailTrigger.key == trigger_key))
    if trigger is None:
        raise RuntimeError("Trigger not found")

    site = get_settings().frontend_base_url.rstrip("/")
    # Realistic sample values so a test looks like the real email.
    sample_context = {
        "site_url": site,
        "user_name": "Test User",
        "user_email": to_email,
        "name": "Test User",
        "email": to_email,
        "phone": "+91 98765 43210",
        "course_title": "Docker For Beginners",
        "course_url": f"{site}/courses/docker-for-beginners",
        "resume_url": f"{site}/courses/docker-for-beginners",
        "reset_url": f"{site}/reset-password?token=sample",
        "title": "Docker For Beginners",
        "certificate_number": "WM-2026-000123",
        "verify_url": f"{site}/certificates/verify/WM-2026-000123",
        "item_title": "Docker For Beginners",
        "amount": "0",
        "currency": "INR",
        "order_id": "ORD-SAMPLE-1",
        "plan_name": "Premium",
        "sender_name": "Test User",
        "sender_email": to_email,
        "message": "Hello! This is a sample message from the contact form.",
        "event_title": "Live Q&A: Kubernetes basics",
        "event_starts_at": "Sat, 21 Nov 2026, 7:00 PM IST",
        "meeting_url": "https://meet.google.com/abc-defg-hij",
        "slot_time": "Sat, 21 Nov 2026, 7:00 PM IST",
        "meet_link": "https://meet.google.com/abc-defg-hij",
        # Premium Career triggers (app/services/premium_notifications.py)
        "plan_period": "30 days",
        "amount_paid": "₹399",
        "paid_on": "29 Nov 2026",
        "valid_until": "29 Dec 2026",
        "order_ref": "Order WM-3F2A9C4E",
        "receipt_lines": "<strong>Plan:</strong> Premium Career, 30 days<br><strong>Amount paid:</strong> ₹399<br>"
        "<strong>Paid on:</strong> 29 Nov 2026<br><strong>Valid until:</strong> 29 Dec 2026",
        "closing_note": "Order WM-3F2A9C4E. Your pass does not renew by itself, so nothing more will be charged; "
        "we'll remind you before it ends. Questions? Just reply to this email.",
        "welcome_heading": "Welcome to Premium Career",
        "welcome_line": "thank you for joining. Your pass is active and everything is ready for you.",
        "first_steps": "<h2>3 first steps</h2><p><strong>1. Finish your setup.</strong> About 3 minutes. Tell us the "
        f'role you want, so job matches, CV tailoring and the AI coach fit you.</p><a class="btn" href="{site}/student/onboarding">'
        "Finish setup</a><p><strong>2. Upload your CV.</strong> We read it into the CV builder, and you can check it "
        f'against any job on the site. <a href="{site}/student/cv">Upload your CV</a></p><p><strong>3. Run your first '
        "ATS check.</strong> Check your CV against a job you like and see which keywords are missing. "
        f'<a href="{site}/student/career">Run an ATS check</a></p><p>Your <a href="{site}/student/career/home">Career home</a> '
        "keeps it all on one page: your best job matches, CV score, next mock interview and applications.</p>",
        "renewed_heading": "Thank you for renewing",
        "renewed_line": "thank you. Your Premium Career pass has been extended. The new time starts where your old "
        "pass ended, so you lose nothing.",
        "match_reason": "86% match with your skills",
        "published_on": "28 Nov 2026",
        "expired_subject": "Your Premium Career pass has ended",
        "expired_heading": "Your Premium pass has ended",
        "expired_intro": "your Premium Career pass ended on 2 Dec 2026. Your CV, applications and interview history "
        "are saved, and your courses carry on as before. Renew any time to pick up where you left off.",
        "features_list": "<li><strong>Job matches</strong>: roles picked for your skills and goals</li>"
        "<li><strong>CV builder and ATS check</strong>: a clean CV, checked against real job posts</li>"
        "<li><strong>AI mock interviews</strong>: scored with feedback on every answer</li>",
        "setup_url": f"{site}/student/onboarding",
        "cv_url": f"{site}/student/cv",
        "interview_url": f"{site}/student/interviews",
        "applications_url": f"{site}/student/applications",
        "dashboard_url": f"{site}/student",
        "renew_url": f"{site}/premium?from=expiry-email",
        "preferences_url": f"{site}/student/profile?tab=notifications",
        "job_title": "DevOps Engineer",
        "company_name": "Acme Cloud",
        "job_location": "Bengaluru",
        "match_score": "86",
        "job_url": f"{site}/jobs/devops-engineer-acme-cloud",
        "applied_on": "22 Nov 2026",
        "days_left_text": "3 days",
        "end_date": "2 Dec 2026",
        "monthly_price": "₹399",
        "yearly_price": "₹1,999",
        "yearly_saving": "₹2,789",
        "yearly_offer": "<p>Planning a longer job search? The 1-year pass is <strong>₹1,999</strong>, "
        "which saves you ₹2,789 compared with twelve 30-day passes.</p>",
        # server_error_alert (app/services/error_log.py)
        "error_type": "KeyError",
        "code_location": "api/routes/courses.py:get_course",
        "first_seen": "30 Nov 2026, 2:15 PM IST",
        "last_seen": "30 Nov 2026, 2:15 PM IST",
        "count": "1",
        "errors_url": f"{site}/admin/errors",
        # new_device_signin (app/services/two_factor.py)
        "signin_time": "Mon, 30 Nov 2026, 09:14 AM IST",
        "device": "Chrome on Windows",
        "place": "India",
        "place_line": "<li><strong>Approximate place:</strong> India</li>",
        "security_url": f"{site}/admin/security",
        "forgot_url": f"{site}/forgot-password",
        # two_step_failures (app/api/routes/two_factor.py)
        "failed_count": "10",
        "locked_until": "Mon, 30 Nov 2026, 09:29 AM IST",
        # two_step_reset (app/services/two_factor.py)
        "reset_time": "Mon, 30 Nov 2026, 09:40 AM IST",
        "reset_by": "Site Admin",
    }
    if trigger_key == "server_error_alert":
        sample_context["message"] = "'instructor_name'"
        sample_context["place"] = "GET /api/courses/{slug}"
    subject = render_template(trigger.subject, sample_context)
    body = render_template(trigger.body_html, sample_context)
    await send_email(to_email, subject, body, trigger_key=trigger_key)
