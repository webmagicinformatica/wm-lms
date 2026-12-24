"""Fills a certification page's facts and its prep courses (PATH-03).

Reads backend/app/scripts/data/certifications/<slug>.json:
  title, description, exam_duration, exam_questions, exam_fee, exam_delivery, official_url,
  facts_checked_on (YYYY-MM-DD), exam_domains, faqs (list of {question, answer}),
  job_roles (list of {title, summary, experience}), job_keywords (list),
  courses (list of {slug, stage}, in order), remove (list of slugs),
  create ({title, status}: only used when the page doesn't exist yet).
A key that is missing is left as it is. `courses` works as in update_learning_path: the full
list in order; new courses are added (Published or Coming soon only); a course on the page
that the file doesn't list stops the run unless it is named under `remove`.
Dry run unless --apply.

Usage: python -m app.scripts.update_certification_path <slug> [<slug> ...] [--apply]
       python -m app.scripts.update_certification_path --all [--apply]
"""

import asyncio
import json
import sys
from datetime import date
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.course import Course
from app.models.certification import Certification, CertificationCourse, CertificationStatus
from app.scripts._path_steps import apply_courses, check_courses, check_roles, set_fields

DATA_DIR = Path(__file__).parent / "data" / "certifications"
FIELDS = (
    "title",
    "description",
    "exam_duration",
    "exam_questions",
    "exam_fee",
    "exam_delivery",
    "official_url",
    "facts_checked_on",
    "exam_domains",
    "faqs",
    "job_roles",
    "job_keywords",
)
LIMITS = {"exam_duration": 100, "exam_questions": 150, "exam_fee": 100, "exam_delivery": 150, "official_url": 1024}


def load(slug: str) -> dict:
    path = DATA_DIR / f"{slug}.json"
    if not path.is_file():
        raise SystemExit(f"No data file {path.name}")
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("slug") != slug:
        raise SystemExit(f"{path.name} is for {data.get('slug')!r}, not {slug!r}")
    for field, limit in LIMITS.items():
        if field in data and data[field] is not None and len(data[field]) > limit:
            raise SystemExit(f"{field} is over {limit} characters")
    if data.get("facts_checked_on"):
        data["facts_checked_on"] = date.fromisoformat(data["facts_checked_on"])
    for faq in data.get("faqs", []):
        if not (faq.get("question") or "").strip() or not (faq.get("answer") or "").strip():
            raise SystemExit("Every FAQ needs a question and an answer")
    for d in data.get("exam_domains", []):
        if not (d.get("name") or "").strip() or len(d["name"]) > 300:
            raise SystemExit("Every exam domain needs a name (≤ 300 characters)")
        w = d.get("weight_percent")
        if w is not None and not (0 <= w <= 100):
            raise SystemExit(f"Weight out of range: {d}")
    check_courses(data)
    check_roles(data)
    return data


async def update(db, slug: str, data: dict) -> None:
    cert = await db.scalar(
        select(Certification)
        .where(Certification.slug == slug)
        .options(selectinload(Certification.items).selectinload(CertificationCourse.course))
    )
    if cert is None:
        create = data.get("create")
        if not create:
            raise SystemExit(f"Certification {slug!r} not found (add a \"create\" block to make it)")
        cert = Certification(
            title=create["title"],
            slug=slug,
            status=CertificationStatus(create.get("status", "PUBLISHED")),
            items=[],
        )
        db.add(cert)
        print(f"+ creates certification page {slug!r} ({cert.status.value})")
    else:
        print(f"{cert.title} ({slug}), status {cert.status.value}")

    if "exam_domains" in data:
        # {name, weight_percent, course_slug} -> stored as {name, weight_percent, course_id}
        slugs = {d["course_slug"] for d in data["exam_domains"] if d.get("course_slug")}
        ids = {c.slug: str(c.id) for c in await db.scalars(select(Course).where(Course.slug.in_(slugs)))} if slugs else {}
        if slugs - set(ids):
            raise SystemExit(f"Exam domain course not found: {sorted(slugs - set(ids))}")
        data["exam_domains"] = [
            {"name": d["name"].strip(), "weight_percent": d.get("weight_percent"), "course_id": ids.get(d.get("course_slug"))}
            for d in data["exam_domains"]
        ]
    set_fields(cert, data, FIELDS)
    await apply_courses(
        db,
        cert.items,
        data,
        lambda course, order, stage: CertificationCourse(course=course, course_id=course.id, order=order, stage=stage),
    )


async def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    apply = "--apply" in sys.argv[1:]
    if "--all" in sys.argv[1:]:
        args = sorted(p.stem for p in DATA_DIR.glob("*.json"))
    if not args:
        raise SystemExit("Usage: update_certification_path <slug> [<slug> ...] | --all [--apply]")
    datas = {slug: load(slug) for slug in args}

    async with AsyncSessionLocal() as db:
        for slug, data in datas.items():
            print()
            await update(db, slug, data)
            await db.flush()
        if apply:
            await db.commit()
            print("\nSaved.")
        else:
            await db.rollback()
            print("\nDry run: nothing saved. Run again with --apply to save.")


if __name__ == "__main__":
    asyncio.run(main())
