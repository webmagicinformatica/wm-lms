"""CF-01: the contact form's spam guard.

- A filled hidden "website" field gets a normal reply, but nothing is saved or emailed.
- With a Turnstile secret set, a missing or rejected token is refused (400).
- With no secret the CAPTCHA is off; if Cloudflare can't be reached the message goes through.

Needs a disposable, migrated database; skipped when TEST_DATABASE_URL isn't set.
"""

import asyncio
import os
from uuid import uuid4

import pytest

pytestmark = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def _request():
    from starlette.requests import Request

    return Request({"type": "http", "headers": [(b"x-forwarded-for", b"203.0.113.9")], "client": ("127.0.0.1", 1)})


def _go(monkeypatch, *, secret, website=None, token=None, verify=None):
    """Submit one message; returns (http status or 201, rows saved, emails sent)."""
    from fastapi import HTTPException
    from sqlalchemy import func, select

    from app.api.routes import contact
    from app.config import get_settings
    from app.database import AsyncSessionLocal, engine
    from app.models.contact_message import ContactMessage
    from app.schemas.contact_message import ContactMessageCreate
    from app.services import captcha

    monkeypatch.setattr(get_settings(), "turnstile_secret_key", secret)
    calls = {"siteverify": [], "emails": 0}
    def fake(sec, tok, ip, action=None):
        calls["siteverify"].append((sec, tok, ip, action))
        return verify  # None = Cloudflare couldn't be reached

    monkeypatch.setattr(captcha, "_siteverify", fake)
    monkeypatch.setattr(contact, "sync_google_contact", lambda *a, **k: None)

    async def notify(db):
        return "owner@example.com"

    def mail(*a, **k):
        calls["emails"] += 1

    monkeypatch.setattr(contact, "get_notify_email", notify)
    monkeypatch.setattr(contact, "trigger_email", mail)
    email = f"cf01-{uuid4().hex[:10]}@example.com"
    payload = ContactMessageCreate(name="Test", email=email, message="hi", captcha_token=token, leave_blank=website)

    async def run():
        try:
            async with AsyncSessionLocal() as db:
                try:
                    await contact.submit_contact_message(payload, _request(), db)
                    code = 201
                except HTTPException as exc:
                    code = exc.status_code
                saved = await db.scalar(select(func.count()).select_from(ContactMessage).where(ContactMessage.email == email))
                await db.execute(ContactMessage.__table__.delete().where(ContactMessage.email == email))
                await db.commit()
                return code, saved
        finally:
            await engine.dispose()

    code, saved = asyncio.run(run())
    return code, saved, calls


def test_trap_field_is_silently_dropped(monkeypatch):
    code, saved, calls = _go(monkeypatch, secret="", website="http://spam.example")
    assert (code, saved, calls["emails"]) == (201, 0, 0)


def test_no_secret_means_no_captcha(monkeypatch):
    code, saved, calls = _go(monkeypatch, secret="")
    assert (code, saved, calls["emails"]) == (201, 1, 1)


def test_missing_token_refused_when_on(monkeypatch):
    code, saved, calls = _go(monkeypatch, secret="s3cret", token=None, verify=True)
    assert (code, saved, calls["siteverify"]) == (400, 0, [])


def test_bad_token_refused(monkeypatch):
    code, saved, calls = _go(monkeypatch, secret="s3cret", token="bad", verify=False)
    assert (code, saved) == (400, 0)
    assert calls["siteverify"] == [("s3cret", "bad", "203.0.113.9", "contact")]


def test_good_token_saved(monkeypatch):
    code, saved, calls = _go(monkeypatch, secret="s3cret", token="good", verify=True)
    assert (code, saved, calls["emails"]) == (201, 1, 1)


def test_cloudflare_down_lets_message_through(monkeypatch):
    code, saved, _ = _go(monkeypatch, secret="s3cret", token="any", verify=None)
    assert (code, saved) == (201, 1)


def test_siteverify_unreachable_returns_none(monkeypatch):
    import requests

    from app.services import captcha

    def boom(*a, **k):
        raise requests.ConnectionError("down")

    monkeypatch.setattr(captcha.requests, "post", boom)
    assert captcha._siteverify("s", "t", None) is None


def _reply(monkeypatch, body):
    from app.services import captcha

    class R:
        def json(self):
            return body

    monkeypatch.setattr(captcha.requests, "post", lambda *a, **k: R())
    return captcha._siteverify("s", "t", None, "contact")


def test_token_from_our_site_and_form_passes(monkeypatch):
    assert _reply(monkeypatch, {"success": True, "hostname": "www.webmagicinformatica.com", "action": "contact"}) is True


def test_token_from_another_host_or_form_refused(monkeypatch):
    assert _reply(monkeypatch, {"success": True, "hostname": "evil.example", "action": "contact"}) is False
    assert _reply(monkeypatch, {"success": True, "hostname": "webmagicinformatica.com", "action": "signup"}) is False
    assert _reply(monkeypatch, {"success": True, "hostname": "notwebmagicinformatica.com", "action": "contact"}) is False


def test_cloudflare_test_keys_skip_host_check(monkeypatch):
    body = {"success": True, "hostname": "example.com", "action": "", "metadata": {"result_with_testing_key": True}}
    assert _reply(monkeypatch, body) is True
