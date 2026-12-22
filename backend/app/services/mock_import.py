"""Validates and imports mock-test packs (format: docs/mock-tests.md).
Used by the import_mock_tests script and by Admin > Mock Tests > Import."""

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.certification import Certification, CertificationCourse, CertificationStatus
from app.models.course import Course
from app.models.mock_test import MockExam, MockQuestion, MockStudyMatch, MockTestPack

# Optional "certification" object: used to create the certification when no
# Certification has certification_slug yet. Never overwrites an existing one;
# with "certification_fill_empty": true it fills only the existing one's empty
# fields (CB2-12: certifications created by hand have no exam facts).
CERT_FIELDS = {
    "title": 255,
    "description": None,
    "official_url": 1024,
    "exam_duration": 100,
    "exam_questions": 150,
    "exam_fee": 100,
    "exam_delivery": 150,
}


def validate(name: str, pack: dict) -> list[str]:
    errors: list[str] = []
    for key in ("certification_slug", "exam_code", "duration_minutes", "exams"):
        if key not in pack:
            errors.append(f"{name}: missing '{key}'")
    fill = pack.get("certification_fill_empty")
    if fill is not None and not isinstance(fill, bool):
        errors.append(f"{name}: certification_fill_empty must be true or false")
    if fill and not isinstance(pack.get("certification"), dict):
        errors.append(f"{name}: certification_fill_empty needs a certification object")
    links = pack.get("link_courses")
    if links is not None and (
        not isinstance(links, list) or any(not isinstance(s, str) or not s.strip() for s in links)
    ):
        errors.append(f"{name}: link_courses must be a list of course slugs")
    cert = pack.get("certification")
    if cert is not None:
        if not isinstance(cert, dict):
            errors.append(f"{name}: 'certification' must be an object")
        else:
            if not str(cert.get("title") or "").strip():
                errors.append(f"{name}: certification.title is required")
            for key, value in cert.items():
                if key not in CERT_FIELDS:
                    errors.append(f"{name}: certification.{key} is not a known field ({', '.join(CERT_FIELDS)})")
                elif value is not None and not isinstance(value, (str, int, float)):
                    errors.append(f"{name}: certification.{key} must be text")
                elif CERT_FIELDS[key] and len(str(value or "")) > CERT_FIELDS[key]:
                    errors.append(f"{name}: certification.{key} is longer than {CERT_FIELDS[key]} characters")
            url = str(cert.get("official_url") or "")
            if url and not url.startswith("https://"):
                errors.append(f"{name}: certification.official_url must start with https://")
    domains = {d["name"] for d in pack.get("domains", [])}
    for e_i, exam in enumerate(pack.get("exams", []), 1):
        where = f"{name} › {exam.get('title', f'exam {e_i}')}"
        if not exam.get("title"):
            errors.append(f"{where}: missing title")
        for q_i, q in enumerate(exam.get("questions", []), 1):
            at = f"{where} › Q{q_i}"
            options = q.get("options") or []
            correct = q.get("correct") or []
            qtype = q.get("type", "single")
            if qtype not in ("single", "multiple"):
                errors.append(f"{at}: type must be 'single' or 'multiple'")
            if not q.get("prompt"):
                errors.append(f"{at}: missing prompt")
            if len(options) < 2:
                errors.append(f"{at}: needs at least 2 options")
            if not correct or any(not isinstance(i, int) or i < 0 or i >= len(options) for i in correct):
                errors.append(f"{at}: 'correct' must list valid 0-based option indexes")
            if len(set(correct)) != len(correct):
                errors.append(f"{at}: duplicate indexes in 'correct'")
            if qtype == "single" and len(correct) != 1:
                errors.append(f"{at}: single-answer question needs exactly 1 correct index")
            if qtype == "multiple" and q.get("choose") != len(correct):
                errors.append(f"{at}: 'choose' must equal the number of correct answers")
            if domains and q.get("domain") not in domains:
                errors.append(f"{at}: domain {q.get('domain')!r} is not one of the pack's domains")
            for ref in q.get("references", []):
                if not str(ref.get("url", "")).startswith("https://"):
                    errors.append(f"{at}: reference URLs must start with https://")
    return errors



async def _link_courses(db: AsyncSession, cert: Certification, slugs: list[str]) -> list[str]:
    """Adds each named course to the certification's prep plan (stage "Exam
    prep", after the existing steps) when it isn't linked yet. Never removes or
    reorders a link, so links made by hand in Admin stay as they are."""
    log: list[str] = []
    for slug in slugs:
        course = await db.scalar(select(Course).where(Course.slug == slug.strip()))
        if course is None:
            log.append(f"WARN no course with slug {slug!r} to link to {cert.slug}")
            continue
        linked = await db.scalar(
            select(CertificationCourse.id).where(
                CertificationCourse.certification_id == cert.id, CertificationCourse.course_id == course.id
            )
        )
        if linked is not None:
            continue
        last = await db.scalar(
            select(func.max(CertificationCourse.order)).where(CertificationCourse.certification_id == cert.id)
        )
        db.add(
            CertificationCourse(
                certification_id=cert.id, course_id=course.id, order=(last or 0) + 1, stage="Exam prep"
            )
        )
        await db.flush()
        log.append(f"LINK course {course.slug} to certification {cert.slug} (Exam prep)")
    return log


async def import_pack(db: AsyncSession, name: str, data: dict) -> list[str]:
    """Creates or updates one pack (caller validates first and commits).
    Returns log lines."""
    log: list[str] = []
    cert = await db.scalar(select(Certification).where(Certification.slug == data["certification_slug"]))
    if cert is None:
        info = data.get("certification")
        if not isinstance(info, dict) or not str(info.get("title") or "").strip():
            log.append(
                f"SKIP {name}: no certification with slug {data['certification_slug']!r} "
                "(add a \"certification\" object to the file to create it)"
            )
            return log
        cert = Certification(
            slug=data["certification_slug"],
            status=CertificationStatus.PUBLISHED,
            **{k: (str(v).strip() or None) if v is not None else None for k, v in info.items() if k in CERT_FIELDS},
        )
        db.add(cert)
        await db.flush()
        log.append(f"NEW  certification {cert.title} ({cert.slug}), published")
    elif data.get("certification_fill_empty") and isinstance(data.get("certification"), dict):
        filled = []
        for key, value in data["certification"].items():
            text = str(value).strip() if value is not None else ""
            if key in CERT_FIELDS and key != "title" and text and not (getattr(cert, key) or "").strip():
                setattr(cert, key, text)
                filled.append(key)
        if filled:
            log.append(f"FILL certification {cert.slug}: {', '.join(filled)} (were empty)")
    log += await _link_courses(db, cert, data.get("link_courses") or [])
    pack = await db.scalar(
        select(MockTestPack)
        .where(MockTestPack.certification_id == cert.id)
        .options(selectinload(MockTestPack.exams).selectinload(MockExam.questions))
    )
    if pack is None:
        pack = MockTestPack(certification_id=cert.id, is_published=True, price=199, exams=[])
        db.add(pack)
        log.append(f"NEW  pack for {cert.title}")
    pack.exam_code = data["exam_code"]
    pack.duration_minutes = int(data["duration_minutes"])
    pack.pass_percent = int(data.get("pass_percent", 72))
    pack.domains = data.get("domains", [])
    if pack.id is not None:
        # Domains or lessons may have changed: the study plan matches again.
        await db.execute(delete(MockStudyMatch).where(MockStudyMatch.pack_id == pack.id))
    existing = {e.title: e for e in pack.exams}
    for order, exam_data in enumerate(data["exams"]):
        exam = existing.get(exam_data["title"])
        if exam is None:
            exam = MockExam(title=exam_data["title"], questions=[])
            pack.exams.append(exam)
        exam.order = order
        # Update questions in place by position, so their ids survive a
        # re-import: readiness checks store question ids, and saved AI tutor
        # answers and attempts' answers are keyed by them. Only questions
        # past the new end are deleted (and their tutor answers with them).
        current = sorted(exam.questions, key=lambda q: q.order)
        kept: list[MockQuestion] = []
        for i, q in enumerate(exam_data["questions"]):
            question = current[i] if i < len(current) else MockQuestion()
            question.order = i
            question.type = q.get("type", "single")
            question.choose = q.get("choose", 1) if q.get("type") == "multiple" else 1
            question.domain = q.get("domain")
            question.prompt = q["prompt"]
            question.options = q["options"]
            question.correct = sorted(q["correct"])
            question.explanation = q.get("explanation")
            question.references = q.get("references", [])
            kept.append(question)
        removed = len(current) - len(kept)
        exam.questions = kept
        note = f" ({removed} removed from the end)" if removed > 0 else ""
        log.append(f"     {data['exam_code']} › {exam.title}: {len(exam.questions)} questions{note}")
    return log
