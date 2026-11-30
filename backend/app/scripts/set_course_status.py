"""Sets a course's status, e.g. back to Coming soon while its videos aren't ready.

Statuses: DRAFT, COMING_SOON (public page with "Notify me", no enrolment, not in
the catalog), PUBLISHED, ARCHIVED. Pass one or more course slugs, then the
status as the last word.
Usage: python -m app.scripts.set_course_status <slug> [<slug> ...] COMING_SOON
"""

import asyncio
import sys

from sqlalchemy import select

from app.database import AsyncSessionLocal
from app.models.course import Course, CourseStatus


async def main() -> None:
    if len(sys.argv) < 3 or sys.argv[-1].upper() not in CourseStatus.__members__:
        print("Usage: set_course_status <slug> [<slug> ...] DRAFT|COMING_SOON|PUBLISHED|ARCHIVED")
        sys.exit(1)
    status = CourseStatus[sys.argv[-1].upper()]
    async with AsyncSessionLocal() as db:
        for slug in sys.argv[1:-1]:
            course = await db.scalar(select(Course).where(Course.slug == slug))
            if course is None:
                print(f"NOT FOUND {slug}")
                continue
            print(f"{slug}: {course.status.value} -> {status.value}")
            course.status = status
        await db.commit()


if __name__ == "__main__":
    asyncio.run(main())
