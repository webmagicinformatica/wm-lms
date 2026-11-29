"""Validates and imports mock-test packs (format: docs/mock-tests.md).
Used by the import_mock_tests script and by Admin > Mock Tests > Import."""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.certification import Certification
from app.models.mock_test import MockExam, MockQuestion, MockTestPack


def validate(name: str, pack: dict) -> list[str]:
    errors: list[str] = []
    for key in ("certification_slug", "exam_code", "duration_minutes", "exams"):
        if key not in pack:
            errors.append(f"{name}: missing '{key}'")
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



async def import_pack(db: AsyncSession, name: str, data: dict) -> list[str]:
    """Creates or updates one pack (caller validates first and commits).
    Returns log lines."""
    log: list[str] = []
    cert = await db.scalar(select(Certification).where(Certification.slug == data["certification_slug"]))
    if cert is None:
        log.append(f"SKIP {name}: no certification with slug {data['certification_slug']!r}")
        return log
    pack = await db.scalar(
        select(MockTestPack)
        .where(MockTestPack.certification_id == cert.id)
        .options(selectinload(MockTestPack.exams).selectinload(MockExam.questions))
    )
    if pack is None:
        pack = MockTestPack(certification_id=cert.id, is_published=True, price=499, exams=[])
        db.add(pack)
        log.append(f"NEW  pack for {cert.title}")
    pack.exam_code = data["exam_code"]
    pack.duration_minutes = int(data["duration_minutes"])
    pack.pass_percent = int(data.get("pass_percent", 72))
    pack.domains = data.get("domains", [])
    existing = {e.title: e for e in pack.exams}
    for order, exam_data in enumerate(data["exams"]):
        exam = existing.get(exam_data["title"])
        if exam is None:
            exam = MockExam(title=exam_data["title"], questions=[])
            pack.exams.append(exam)
        exam.order = order
        exam.questions = [
            MockQuestion(
                order=i,
                type=q.get("type", "single"),
                choose=q.get("choose", 1) if q.get("type") == "multiple" else 1,
                domain=q.get("domain"),
                prompt=q["prompt"],
                options=q["options"],
                correct=sorted(q["correct"]),
                explanation=q.get("explanation"),
                references=q.get("references", []),
            )
            for i, q in enumerate(exam_data["questions"])
        ]
        log.append(f"     {data['exam_code']} › {exam.title}: {len(exam.questions)} questions")
    return log
