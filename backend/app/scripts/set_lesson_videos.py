"""Attaches YouTube videos to a course's lessons, matched by lesson title.

Reads app/scripts/data/lesson_videos/<course-slug>.json:
    {"course": "<slug>", "videos": [{"title": "<exact lesson title>", "url": "<YouTube URL>"}]}
For each match it sets the lesson's video_url, video_provider=YOUTUBE and
duration_seconds (looked up on YouTube when YOUTUBE_API_KEY is set). Nothing
else changes: course status, text, quizzes and labs stay as they are.
Titles match exactly, then ignoring case, spaces and curly quotes; unmatched
titles are listed. Ends with every lesson in the course and whether it has a video.

Usage (Actions -> Run a course setup script -> set_lesson_videos, args = slug):
    python -m app.scripts.set_lesson_videos aws-foundation
"""

import asyncio
import json
import pathlib
import re
import sys

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.course import Course, Lesson, Section, SectionLesson, VideoProvider
from app.services.youtube import extract_youtube_video_id, fetch_duration_seconds, normalize_youtube_url

DATA = pathlib.Path(__file__).parent / "data" / "lesson_videos"


def key(title: str) -> str:
    t = title.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    return re.sub(r"\s+", " ", t).strip().lower()


def fmt(seconds: int | None) -> str:
    return f"{seconds // 60}:{seconds % 60:02d}" if seconds else "?"


async def main() -> None:
    if len(sys.argv) != 2:
        print("Usage: set_lesson_videos <course-slug>")
        sys.exit(1)
    slug = sys.argv[1].strip()
    path = DATA / f"{slug}.json"
    if not path.exists():
        print(f"No video list at {path.relative_to(DATA.parent.parent)}")
        sys.exit(1)
    videos = json.loads(path.read_text())["videos"]
    bad = [v["title"] for v in videos if not extract_youtube_video_id(v["url"])]
    if bad:
        print("Not YouTube video links:", bad)
        sys.exit(1)

    async with AsyncSessionLocal() as db:
        course = await db.scalar(select(Course).where(Course.slug == slug))
        if course is None:
            print(f"No course with slug {slug!r}")
            sys.exit(1)
        rows = (
            await db.execute(
                select(Section.order, SectionLesson.order, Lesson)
                .join(SectionLesson, SectionLesson.section_id == Section.id)
                .join(Lesson, Lesson.id == SectionLesson.lesson_id)
                .where(Section.course_id == course.id)
                .order_by(Section.order, SectionLesson.order)
            )
        ).all()
        lessons = [r[2] for r in rows]
        exact = {l.title: l for l in lessons}
        loose = {key(l.title): l for l in lessons}

        updated, unmatched = 0, []
        for v in videos:
            lesson = exact.get(v["title"]) or loose.get(key(v["title"]))
            if lesson is None:
                unmatched.append(v["title"])
                continue
            url = normalize_youtube_url(v["url"])
            seconds = await asyncio.to_thread(fetch_duration_seconds, url)
            changed = lesson.video_url != url or lesson.video_provider != VideoProvider.YOUTUBE
            lesson.video_url = url
            lesson.video_provider = VideoProvider.YOUTUBE
            if seconds:
                lesson.duration_seconds = seconds
            updated += changed
            print(f"{'SET ' if changed else 'SAME'}  {lesson.title}  ({fmt(lesson.duration_seconds)})")
        await db.commit()

        print(f"\n{updated} lesson(s) updated; course status stays {course.status.value}.")
        if unmatched:
            print(f"{len(unmatched)} title(s) not found in {slug}:")
            for t in unmatched:
                print("  -", t)
        print(f"\nAll {len(lessons)} lessons in {slug}:")
        for i, l in enumerate(lessons, 1):
            print(f"  {i:>2}. [{'video' if l.video_url else 'NO VIDEO'}] {l.title}")


if __name__ == "__main__":
    asyncio.run(main())
