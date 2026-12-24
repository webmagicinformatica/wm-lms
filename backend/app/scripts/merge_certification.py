"""Merges a duplicate certification page into the main one (AUD-06, course audit 24 Dec 2026).

Six exams had two public certification pages: an older one with the prep-plan steps and a newer one, made with
the course, that holds the mock-test pack and the exam facts. The main page is the one with the pack (its slug is
also the /mock-tests/<slug> URL).

What it does (dry run unless --apply):
- refuses when the old page has a mock-test pack (it would be orphaned);
- moves the old page's prep-plan steps onto the main page, in the old page's order, followed by any steps only
  the main page had; a course both pages list keeps one step (the main page's stage label wins when set);
- copies tags and TOOL-kind tools across; copies CERT-kind tools (the "Prepares you for" badge) only when the
  main page has none, unless --skip-cert (use it when the old page names a retired certification);
- fills the main page's empty fields (thumbnail, category, readiness items, FAQs, exam facts) from the old one;
- sets the old page to DRAFT, which hides it from the catalog and returns not found.

It never deletes either page or any course. The permanent URL redirect lives in frontend/next.config.ts
(RETIRED_CERTIFICATIONS).

Usage: python -m app.scripts.merge_certification <old-slug> <main-slug> [--skip-cert] [--apply]
"""

import asyncio
import sys

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.certification import Certification, CertificationCourse, CertificationStatus
from app.models.mock_test import MockTestPack
from app.models.taxonomy import ToolKind

FILL_FIELDS = (
    "description", "thumbnail_url", "category_id", "exam_duration", "exam_questions", "exam_fee", "exam_delivery",
    "official_url", "facts_checked_on", "practice_target_percent", "exam_domains", "readiness_items",
    "readiness_threshold", "faqs",
)


async def merge(db, old_slug: str, main_slug: str, skip_cert: bool = False) -> list[str]:
    """Applies the merge to the session (no commit) and returns what it did. Raises ValueError on a refusal."""
    load = (
        selectinload(Certification.items).selectinload(CertificationCourse.course),
        selectinload(Certification.tags),
        selectinload(Certification.tools),
    )
    old = await db.scalar(select(Certification).where(Certification.slug == old_slug).options(*load))
    main = await db.scalar(select(Certification).where(Certification.slug == main_slug).options(*load))
    if old is None or main is None or old.id == main.id:
        raise ValueError(f"need two different existing certification pages (old={old is not None}, main={main is not None})")
    if await db.scalar(select(MockTestPack.id).where(MockTestPack.certification_id == old.id).limit(1)):
        raise ValueError(f"{old.slug} has a mock-test pack: merge the other way round")

    log: list[str] = []
    main_by_course = {item.course_id: item for item in main.items}
    old_course_ids = {item.course_id for item in old.items}
    sequence: list[CertificationCourse] = []
    for item in sorted(old.items, key=lambda i: i.order):  # a copy, so the loop survives the moves
        kept = main_by_course.get(item.course_id)
        if kept is not None:
            if not kept.stage and item.stage:
                kept.stage = item.stage
            log.append(f"KEEP step {item.course.slug} (both pages list it)")
            old.items.remove(item)  # delete-orphan removes the row
            sequence.append(kept)
        else:
            log.append(f"MOVE step {item.course.slug} -> {main.slug}")
            item.certification = main  # back_populates moves it between the two lists
            sequence.append(item)
    sequence += [item for item in sorted(main.items, key=lambda i: i.order) if item.course_id not in old_course_ids]
    for order, item in enumerate(sequence):
        item.order = order
    log.append("STEPS " + main.slug + ": " + ", ".join(i.course.slug for i in sequence))

    for tag in old.tags:
        if tag not in main.tags:
            main.tags.append(tag)
            log.append(f"ADD tag {tag.name}")
    main_has_cert = any(t.kind == ToolKind.CERT for t in main.tools)
    for tool in old.tools:
        if tool in main.tools:
            continue
        if tool.kind == ToolKind.CERT and (main_has_cert or skip_cert):
            log.append(f"SKIP badge {tool.name}")
            continue
        main.tools.append(tool)
        log.append(f"ADD {'badge' if tool.kind == ToolKind.CERT else 'tool'} {tool.name}")

    for field in FILL_FIELDS:
        if getattr(main, field) in (None, "", [], {}) and getattr(old, field) not in (None, "", [], {}):
            setattr(main, field, getattr(old, field))
            log.append(f"FILL {field} from {old.slug}")

    log.append(f"STATUS {old.slug}: {old.status.value} -> {CertificationStatus.DRAFT.value}")
    old.status = CertificationStatus.DRAFT
    await db.flush()
    return log


async def run(old_slug: str, main_slug: str, skip_cert: bool, apply: bool) -> None:
    async with AsyncSessionLocal() as db:
        try:
            log = await merge(db, old_slug, main_slug, skip_cert)
        except ValueError as exc:
            print(f"Refused: {exc}")
            sys.exit(1)
        for line in log:
            print(line)
        if apply:
            await db.commit()
            print("Saved.")
        else:
            await db.rollback()
            print("Dry run: nothing saved. Add --apply to save.")


def main() -> None:
    flags = {"--apply", "--skip-cert"}
    args = [a for a in sys.argv[1:] if a not in flags]
    if len(args) != 2:
        print("Usage: merge_certification <old-slug> <main-slug> [--skip-cert] [--apply]")
        sys.exit(1)
    asyncio.run(run(args[0], args[1], "--skip-cert" in sys.argv[1:], "--apply" in sys.argv[1:]))


if __name__ == "__main__":
    main()
