"""Retires a duplicate course in favour of the main one.

What it does (dry run unless --apply):
- sets the old course to ARCHIVED (hidden from the catalog and search);
- moves its certification prep-plan links, certification exam-domain links,
  learning-path steps and homepage "featured" slots to the main course (a
  link the main course already has is dropped instead of duplicated);
- gives every learner with an ACTIVE enrolment in the old course an ACTIVE
  MANUAL (no-charge) enrolment in the main course, unless they already have
  one; a REVOKED enrolment in the main course is left as it is and reported.

It never deletes the old course, its lessons, enrolments, orders or progress.
The permanent URL redirect lives in frontend/next.config.ts (RETIRED_COURSES).

Usage: python -m app.scripts.retire_course <old-slug> <main-slug> [--apply]
"""

import asyncio
import sys

from sqlalchemy import select, update

from app.database import AsyncSessionLocal
from app.models.certification import Certification, CertificationCourse
from app.models.course import Course, CourseStatus
from app.models.enrollment import Enrollment, EnrollmentSource, EnrollmentStatus
from app.models.homepage import FeaturedCourse
from app.models.learning_path import LearningPathCourse
from app.models.order import OrderCourse


async def _move_links(
    db, model, parent_field: str, old: Course, new: Course, label: str
) -> list[str]:
    """Points each <model> row of the old course at the main course, or drops
    it when the same parent already links the main course."""
    log: list[str] = []
    rows = (await db.scalars(select(model).where(model.course_id == old.id))).all()
    for row in rows:
        parent = getattr(row, parent_field) if parent_field else None
        query = select(model.id).where(model.course_id == new.id)
        if parent_field:
            query = query.where(getattr(model, parent_field) == parent)
        if await db.scalar(query) is not None:
            log.append(f"DROP {label} link {row.id} (main course already linked)")
            await db.delete(row)
        else:
            log.append(f"MOVE {label} link {row.id} -> {new.slug}")
            row.course_id = new.id
    return log


async def run(old_slug: str, new_slug: str, apply: bool) -> None:
    async with AsyncSessionLocal() as db:
        old = await db.scalar(select(Course).where(Course.slug == old_slug))
        new = await db.scalar(select(Course).where(Course.slug == new_slug))
        if old is None or new is None or old.id == new.id:
            print(
                f"Need two different existing courses (old={old is not None}, main={new is not None})"
            )
            sys.exit(1)
        log = [
            f"STATUS {old.slug}: {old.status.value} -> {CourseStatus.ARCHIVED.value}"
        ]
        old.status = CourseStatus.ARCHIVED

        log += await _move_links(
            db, CertificationCourse, "certification_id", old, new, "certification"
        )
        log += await _move_links(
            db, LearningPathCourse, "learning_path_id", old, new, "learning-path"
        )
        log += await _move_links(db, FeaturedCourse, "", old, new, "featured")

        for cert in (await db.scalars(select(Certification))).all():
            domains = cert.exam_domains or []
            if any(str(d.get("course_id")) == str(old.id) for d in domains):
                cert.exam_domains = [
                    {**d, "course_id": str(new.id)}
                    if str(d.get("course_id")) == str(old.id)
                    else d
                    for d in domains
                ]
                log.append(
                    f"MOVE exam-domain links of certification {cert.slug} -> {new.slug}"
                )

        # Career path purchases that listed it now list the main course, so their
        # share of the payment still counts (services/path_purchase).
        has_new = select(OrderCourse.order_id).where(OrderCourse.course_id == new.id)
        moved = await db.execute(
            update(OrderCourse)
            .where(OrderCourse.course_id == old.id, OrderCourse.order_id.not_in(has_new))
            .values(course_id=new.id)
            .execution_options(synchronize_session=False)
        )
        if moved.rowcount:
            log.append(f"MOVE {moved.rowcount} career path purchase line(s) -> {new.slug}")

        enrolled = (
            await db.scalars(
                select(Enrollment).where(
                    Enrollment.course_id == old.id,
                    Enrollment.status == EnrollmentStatus.ACTIVE,
                )
            )
        ).all()
        added = 0
        for e in enrolled:
            existing = await db.scalar(
                select(Enrollment).where(
                    Enrollment.user_id == e.user_id, Enrollment.course_id == new.id
                )
            )
            if existing is None:
                db.add(
                    Enrollment(
                        user_id=e.user_id,
                        course_id=new.id,
                        source=EnrollmentSource.MANUAL,
                        order_id=e.order_id,  # what they paid still counts, and an undo reaches it
                        status=EnrollmentStatus.ACTIVE,
                    )
                )
                added += 1
            elif existing.status != EnrollmentStatus.ACTIVE:
                log.append(
                    f"KEEP revoked enrolment {existing.id} in {new.slug} (check by hand)"
                )
        log.append(
            f"ENROL {added} learner(s) of {old.slug} in {new.slug} at no charge ({len(enrolled)} active)"
        )

        for line in log:
            print(line)
        if apply:
            await db.commit()
            print("Saved.")
        else:
            await db.rollback()
            print("Dry run: nothing saved. Add --apply to save.")


def main() -> None:
    args = [a for a in sys.argv[1:] if a != "--apply"]
    if len(args) != 2:
        print("Usage: retire_course <old-slug> <main-slug> [--apply]")
        sys.exit(1)
    asyncio.run(run(args[0], args[1], "--apply" in sys.argv[1:]))


if __name__ == "__main__":
    main()
