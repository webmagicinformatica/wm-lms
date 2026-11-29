"""Loads mock-test packs from app/scripts/data/mock_tests/*.json (format:
docs/mock-tests.md) into the Certification each file names.

- Every file is validated first; if any question is invalid, nothing is
  written and the problems are listed.
- A pack is created on first import (published, at the default test price,
  which the admin changes under Admin > Mock tests). Re-imports update the
  exam settings and replace the questions of each exam with the same title.
  Price and the published switch are never overwritten.

Usage: docker compose exec backend python -m app.scripts.import_mock_tests
"""

import asyncio
import json
import pathlib
import sys

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.certification import Certification
from app.models.mock_test import MockExam, MockQuestion, MockTestPack

DATA = pathlib.Path(__file__).parent / "data" / "mock_tests"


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


async def main() -> None:
    folder = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else DATA
    files = sorted(folder.glob("*.json"))
    if not files:
        print("No mock-test files in", folder)
        return
    packs = [(f.name, json.loads(f.read_text())) for f in files]
    problems = [err for name, pack in packs for err in validate(name, pack)]
    if problems:
        print(f"{len(problems)} problem(s); nothing imported:")
        for p in problems:
            print(" -", p)
        sys.exit(1)

    async with AsyncSessionLocal() as db:
        for name, data in packs:
            cert = await db.scalar(select(Certification).where(Certification.slug == data["certification_slug"]))
            if cert is None:
                print(f"SKIP {name}: no certification with slug {data['certification_slug']!r}")
                continue
            pack = await db.scalar(
                select(MockTestPack)
                .where(MockTestPack.certification_id == cert.id)
                .options(selectinload(MockTestPack.exams).selectinload(MockExam.questions))
            )
            if pack is None:
                pack = MockTestPack(certification_id=cert.id, is_published=True, price=499, exams=[])
                db.add(pack)
                print(f"NEW  pack for {cert.title}")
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
                print(f"     {data['exam_code']} › {exam.title}: {len(exam.questions)} questions")
            await db.commit()
        print("Done")


if __name__ == "__main__":
    asyncio.run(main())
