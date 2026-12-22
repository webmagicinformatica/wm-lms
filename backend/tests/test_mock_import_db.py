"""Mock-test import (CB2-12): "certification_fill_empty" fills only the empty fields of an existing certification,
never overwrites, and without the flag an existing certification is left alone. Also the validator's checks of
the flag (no database needed for those).

Needs a disposable, migrated database (never the real one):
    TEST_DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5439/lms_t5 \\
        .venv/bin/python -m pytest tests/test_mock_import_db.py
The database test is skipped when TEST_DATABASE_URL isn't set.
"""

import os
import uuid

import pytest

from app.services.mock_import import validate
from tests.test_course_studio_db import run

needs_db = pytest.mark.skipif(not os.environ.get("TEST_DATABASE_URL"), reason="needs TEST_DATABASE_URL")


def _pack(slug: str, **extra) -> dict:
    return {
        "certification_slug": slug,
        "exam_code": "Demo",
        "duration_minutes": 60,
        "certification": {"title": "Ignored title", "exam_fee": "USD 200 plus tax", "exam_duration": "2 hours",
                          "official_url": "https://example.com/cert"},
        "domains": [{"name": "D1", "weight": 100}],
        "exams": [{"title": "Practice Exam 1", "questions": [
            {"type": "single", "domain": "D1", "prompt": "Q?", "options": ["a", "b", "c", "d"], "correct": [1],
             "explanation": "Because.", "references": []}]}],
        **extra,
    }


def test_validate_checks_the_flag():
    assert validate("f.json", _pack("x", certification_fill_empty=True)) == []
    assert any("true or false" in e for e in validate("f.json", _pack("x", certification_fill_empty="yes")))
    bad = _pack("x", certification_fill_empty=True)
    del bad["certification"]
    assert any("needs a certification object" in e for e in validate("f.json", bad))


@needs_db
def test_fill_empty_fills_only_empty_fields():
    async def body():
        from sqlalchemy import delete, select

        from app.database import AsyncSessionLocal
        from app.models.certification import Certification, CertificationStatus
        from app.models.mock_test import MockTestPack
        from app.services.mock_import import import_pack

        slug = f"mi-cert-{uuid.uuid4().hex[:8]}"
        async with AsyncSessionLocal() as db:
            db.add(Certification(title="Kept title", slug=slug, status=CertificationStatus.PUBLISHED,
                                 exam_duration="Already set", exam_domains=[]))
            await db.commit()
        try:
            async with AsyncSessionLocal() as db:
                log = await import_pack(db, "a.json", _pack(slug))
                await db.commit()
                cert = await db.scalar(select(Certification).where(Certification.slug == slug))
                assert not any(line.startswith("FILL") for line in log)
                assert cert.exam_fee is None and cert.official_url is None  # no flag: untouched
            async with AsyncSessionLocal() as db:
                log = await import_pack(db, "a.json", _pack(slug, certification_fill_empty=True))
                await db.commit()
                cert = await db.scalar(select(Certification).where(Certification.slug == slug))
                assert cert.title == "Kept title"
                assert cert.exam_duration == "Already set"  # never overwritten
                assert cert.exam_fee == "USD 200 plus tax"
                assert cert.official_url == "https://example.com/cert"
                assert any(line.startswith("FILL") and "exam_fee" in line and "exam_duration" not in line for line in log)
        finally:
            async with AsyncSessionLocal() as db:
                cert = await db.scalar(select(Certification).where(Certification.slug == slug))
                await db.execute(delete(MockTestPack).where(MockTestPack.certification_id == cert.id))
                await db.delete(cert)
                await db.commit()

    run(body)
