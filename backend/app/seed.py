import asyncio
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.core.security import hash_password
from app.database import AsyncSessionLocal
from app.models.course import (
    Course,
    CourseStatus,
    Lesson,
    LessonType,
    Section,
    SectionLesson,
    VideoProvider,
)
from app.models.enrollment import EnrollmentSource
from app.models.certification import Certification, CertificationCourse, CertificationStatus
from app.models.event import Event, EventType
from app.models.lab import CourseLabAttachment, Lab
from app.models.learning_path import LearningPath, LearningPathCourse, LearningPathKind, LearningPathStatus
from app.models.reference_document import CourseReferenceDocAttachment, ReferenceDocument
from app.models.user import Role, User
from app.services.enrollment import enroll_user

SEED_USERS = [
    ("Ada Admin", "admin@example.com", "password123", "+91 90000 00001", Role.ADMIN),
    ("Ivy Instructor", "instructor@example.com", "password123", "+91 90000 00002", Role.INSTRUCTOR),
    ("Sam Student", "student@example.com", "password123", "+91 90000 00003", Role.STUDENT),
]

SEED_COURSE_SLUG = "intro-to-python"
SEED_COURSE2_SLUG = "advanced-javascript"


async def seed_users(db) -> None:
    for name, email, password, phone_number, role in SEED_USERS:
        existing = await db.scalar(select(User).where(User.email == email))
        if existing is not None:
            print(f"skip (exists): {email}")
            continue
        db.add(
            User(
                name=name,
                email=email,
                password_hash=hash_password(password),
                phone_number=phone_number,
                role=role,
            )
        )
        print(f"created: {email} ({role.value})")
    await db.commit()


async def seed_course(db) -> None:
    existing = await db.scalar(select(Course).where(Course.slug == SEED_COURSE_SLUG))
    if existing is not None:
        if existing.status != CourseStatus.PUBLISHED:
            existing.status = CourseStatus.PUBLISHED
            await db.commit()
            print(f"updated: course '{SEED_COURSE_SLUG}' status -> PUBLISHED")
        else:
            print(f"skip (exists): course '{SEED_COURSE_SLUG}'")
        return

    instructor = await db.scalar(select(User).where(User.email == "instructor@example.com"))

    course = Course(
        title="Intro to Python",
        slug=SEED_COURSE_SLUG,
        description="A beginner-friendly introduction to Python programming.",
        price=0,
        currency="INR",
        status=CourseStatus.PUBLISHED,
        instructor_id=instructor.id,
    )
    db.add(course)
    await db.flush()

    section1 = Section(course_id=course.id, title="Getting Started", order=0)
    section2 = Section(course_id=course.id, title="Core Concepts", order=1)
    db.add_all([section1, section2])
    await db.flush()

    lesson1 = Lesson(
        instructor_id=instructor.id,
        title="Welcome to the course",
        type=LessonType.VIDEO,
        video_url="https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        video_provider=VideoProvider.YOUTUBE,
        duration_seconds=120,
        is_preview=True,
    )
    lesson2 = Lesson(
        instructor_id=instructor.id,
        title="Installing Python",
        type=LessonType.TEXT,
        body_content="<p>Download Python from python.org and follow the installer.</p>",
    )
    lesson3 = Lesson(
        instructor_id=instructor.id,
        title="Variables and Types",
        type=LessonType.TEXT,
        body_content="<p>Python variables don't need explicit type declarations.</p>",
    )
    db.add_all([lesson1, lesson2, lesson3])
    await db.flush()
    db.add_all(
        [
            SectionLesson(section_id=section1.id, lesson_id=lesson1.id, order=0),
            SectionLesson(section_id=section1.id, lesson_id=lesson2.id, order=1),
            SectionLesson(section_id=section2.id, lesson_id=lesson3.id, order=0),
        ]
    )

    lab1 = Lab(
        instructor_id=instructor.id,
        title="Practice: Hello World",
        description="<p>Write and run your first Python script: create a file called <code>hello.py</code> and use <code>print()</code> to output \"Hello, World!\" to the console. Run it and confirm the output matches.</p>",
    )
    lab2 = Lab(
        instructor_id=instructor.id,
        title="External sandbox",
        description='<p>Try Python instantly in your browser: head over to <a href="https://replit.com/languages/python3" target="_blank" rel="noopener noreferrer">Replit\'s Python sandbox</a> and experiment with the variables you just learned about.</p>',
    )
    db.add_all([lab1, lab2])
    await db.flush()
    db.add_all(
        [
            CourseLabAttachment(course_id=course.id, lab_id=lab1.id, order=0),
            CourseLabAttachment(course_id=course.id, lab_id=lab2.id, order=1),
        ]
    )

    doc = ReferenceDocument(
        instructor_id=instructor.id,
        title="Python Cheat Sheet",
        file_url="https://example.com/docs/python-cheatsheet.pdf",
        file_type="pdf",
    )
    db.add(doc)
    await db.flush()
    db.add(CourseReferenceDocAttachment(course_id=course.id, reference_document_id=doc.id, order=0))

    await db.commit()
    print(f"created: course '{SEED_COURSE_SLUG}' with 2 sections, 3 lessons, 2 labs, 1 doc")


async def seed_course2(db) -> None:
    existing = await db.scalar(select(Course).where(Course.slug == SEED_COURSE2_SLUG))
    if existing is not None:
        print(f"skip (exists): course '{SEED_COURSE2_SLUG}'")
        return

    instructor = await db.scalar(select(User).where(User.email == "instructor@example.com"))

    course = Course(
        title="Advanced JavaScript",
        slug=SEED_COURSE2_SLUG,
        description="Closures, prototypes, async patterns, and more.",
        price=999,
        currency="INR",
        status=CourseStatus.PUBLISHED,
        instructor_id=instructor.id,
    )
    db.add(course)
    await db.flush()

    section = Section(course_id=course.id, title="Async JavaScript", order=0)
    db.add(section)
    await db.flush()

    lesson = Lesson(
        instructor_id=instructor.id,
        title="Promises 101",
        type=LessonType.TEXT,
        body_content="<p>A Promise represents a value that may not be available yet.</p>",
        is_preview=True,
    )
    db.add(lesson)
    await db.flush()
    db.add(SectionLesson(section_id=section.id, lesson_id=lesson.id, order=0))

    await db.commit()
    print(f"created: course '{SEED_COURSE2_SLUG}' with 1 section, 1 lesson")


async def seed_enrollment(db) -> None:
    student = await db.scalar(select(User).where(User.email == "student@example.com"))
    course = await db.scalar(select(Course).where(Course.slug == SEED_COURSE_SLUG))
    enrollment = await enroll_user(db, student.id, course.id, EnrollmentSource.MANUAL)
    print(f"enrolled: student@example.com in '{SEED_COURSE_SLUG}' (enrollment id={enrollment.id})")


async def seed_demo_event(db) -> None:
    course = await db.scalar(select(Course).where(Course.slug == SEED_COURSE_SLUG))

    existing_event = await db.scalar(
        select(Event).where(Event.type == EventType.DEMO_LECTURE, Event.course_id == course.id)
    )
    if existing_event is not None:
        print("skip (exists): demo lecture event")
        return

    db.add(
        Event(
            type=EventType.DEMO_LECTURE,
            title="Free Demo: Intro to Python",
            description="Join our live demo lecture before the cohort starts.",
            course_id=course.id,
            starts_at=datetime.now(timezone.utc) + timedelta(days=7),
            meeting_url="https://meet.example.com/demo-intro-python",
            is_public=True,
        )
    )
    await db.commit()
    print("created: demo lecture event 'Free Demo: Intro to Python'")


async def seed_learning_path(db) -> None:
    slug = "python-to-javascript"
    existing = await db.scalar(select(LearningPath).where(LearningPath.slug == slug))
    if existing is not None:
        print(f"skip (exists): learning path '{slug}'")
        return

    course1 = await db.scalar(select(Course).where(Course.slug == SEED_COURSE_SLUG))
    course2 = await db.scalar(select(Course).where(Course.slug == SEED_COURSE2_SLUG))

    path = LearningPath(
        title="Python to JavaScript",
        slug=slug,
        description="Start with Python fundamentals, then level up into advanced JavaScript.",
        status=LearningPathStatus.PUBLISHED,
    )
    db.add(path)
    await db.flush()

    db.add_all(
        [
            LearningPathCourse(learning_path_id=path.id, course_id=course1.id, order=0),
            LearningPathCourse(learning_path_id=path.id, course_id=course2.id, order=1),
        ]
    )
    await db.commit()
    print(f"created: learning path '{slug}' with 2 courses")


async def seed_career_track(db) -> None:
    slug = "full-stack-developer"
    existing = await db.scalar(select(LearningPath).where(LearningPath.slug == slug))
    if existing is not None:
        print(f"skip (exists): career track '{slug}'")
        return

    course1 = await db.scalar(select(Course).where(Course.slug == SEED_COURSE_SLUG))
    course2 = await db.scalar(select(Course).where(Course.slug == SEED_COURSE2_SLUG))

    track = LearningPath(
        title="Full-Stack Developer",
        slug=slug,
        description="A curated set of courses to take you from beginner to job-ready full-stack developer.",
        kind=LearningPathKind.CAREER_TRACK,
        status=LearningPathStatus.PUBLISHED,
    )
    db.add(track)
    await db.flush()

    db.add_all(
        [
            LearningPathCourse(learning_path_id=track.id, course_id=course1.id, order=0),
            LearningPathCourse(learning_path_id=track.id, course_id=course2.id, order=1),
        ]
    )
    await db.commit()
    print(f"created: career track '{slug}' with 2 courses")


async def seed_certification(db) -> None:
    slug = "python-developer-certification"
    existing = await db.scalar(select(Certification).where(Certification.slug == slug))
    if existing is not None:
        print(f"skip (exists): certification '{slug}'")
        return

    course1 = await db.scalar(select(Course).where(Course.slug == SEED_COURSE_SLUG))
    course2 = await db.scalar(select(Course).where(Course.slug == SEED_COURSE2_SLUG))

    certification = Certification(
        title="Python Developer Certification",
        slug=slug,
        description="Complete these courses to prepare for and earn your Python Developer certification.",
        status=CertificationStatus.PUBLISHED,
    )
    db.add(certification)
    await db.flush()

    db.add_all(
        [
            CertificationCourse(certification_id=certification.id, course_id=course1.id, order=0),
            CertificationCourse(certification_id=certification.id, course_id=course2.id, order=1),
        ]
    )
    await db.commit()
    print(f"created: certification '{slug}' with 2 courses")


async def seed() -> None:
    async with AsyncSessionLocal() as db:
        await seed_users(db)
        await seed_course(db)
        await seed_course2(db)
        await seed_enrollment(db)
        await seed_demo_event(db)
        await seed_learning_path(db)
        await seed_career_track(db)
        await seed_certification(db)


if __name__ == "__main__":
    asyncio.run(seed())
