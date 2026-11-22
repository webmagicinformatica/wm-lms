"""Creates the "Docker: Zero to Pro" course skeleton.

Course page copy, category, tools, 12 sections of lesson placeholders (the
videos are added later), the guided Codespaces labs (instructions converted
from the course repo, github.com/webmagicinformatica/docker-shopkart, into
data/docker_zero_to_pro_labs.json) and six in-browser practice warm-ups.

The course is created as COMING_SOON: it has a public page with a "Notify
me" waitlist but can't be enrolled in until it's published from the admin
course editor once the videos are in.

Safe to re-run: if the course already exists, only the course-page copy
(description, highlights, audience, prerequisites, outcomes, SEO, tools) is
refreshed; sections, lessons and labs are never touched again, so videos
and edits made later are kept.

Usage: docker compose exec backend python -m app.scripts.create_docker_zero_to_pro
"""

import asyncio
import json
import pathlib

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.taxonomy import Category
from app.models.course import Course, CourseStatus, Lesson, LessonType, Section, SectionLesson
from app.models.lab import CourseLabAttachment, Lab, LabResource, LabResourceType
from app.models.user import Role, User
from app.services.taxonomy import update_mixed_tools

SLUG = "docker-zero-to-pro"
REPO = "https://github.com/webmagicinformatica/docker-shopkart"
LABS = json.loads((pathlib.Path(__file__).parent / "data" / "docker_zero_to_pro_labs.json").read_text())

COURSE = {
    "title": "Docker: Zero to Pro",
    "description": (
        "<p>Learn Docker the way it's used at work, by containerizing a real app. <strong>ShopKart</strong> is a small "
        "online store: a FastAPI product and cart API, an nginx front end, PostgreSQL and Redis. Over the course you "
        "run it in containers, write and shrink its Dockerfile, connect the services on a network, run the whole stack "
        "with Docker Compose, handle configuration and secrets, back up and restore its data, scan and harden it, debug "
        "it in production and ship it through a CI/CD pipeline.</p>"
        "<p>Every lab runs in <strong>GitHub Codespaces</strong>, so there is nothing to install, and short in-browser "
        "practice warm-ups let you try the commands before the real thing.</p>"
    ),
    "highlights": [
        "One real app all the way through: containerize, compose, secure and ship ShopKart",
        "12 hands-on labs in GitHub Codespaces: nothing to install",
        "In-browser practice warm-ups with instant feedback",
        "Every lab has starter files, the finished answer and a tested run with real output",
        "Ends with a CI/CD pipeline that builds, scans, pushes and deploys your images",
    ],
    "who_this_is_for": [
        "Developers who want to containerize their apps properly",
        "Aspiring DevOps and cloud engineers starting with containers",
        "Anyone who has used Docker a little and wants to use it with confidence",
    ],
    "prerequisites": [
        "Basic command-line use (cd, ls, editing a file)",
        "A free GitHub account (for Codespaces)",
        "No prior Docker experience needed",
    ],
    "learning_outcomes": [
        "Run, inspect and debug containers with confidence",
        "Write production-ready Dockerfiles and multi-stage builds",
        "Tag, push and pull images with Docker Hub and GitHub Container Registry",
        "Connect services with networks and keep data safe with volumes",
        "Run a full multi-service app with Docker Compose",
        "Manage configuration and secrets without leaking them",
        "Shrink, scan and harden images",
        "Back up, restore and migrate containerized databases",
        "Diagnose slow and leaking containers with stats, limits and logs",
        "Build and deploy images through a GitHub Actions pipeline",
    ],
    "seo_title": "Docker: Zero to Pro | Free Hands-On Docker Course",
    "seo_description": (
        "Free hands-on Docker course: containerize a real app, run it with Docker Compose, secure it and ship it "
        "with CI/CD. 12 labs in GitHub Codespaces, nothing to install."
    ),
    "tools": ["Docker", "Docker Compose", "GitHub Actions", "PostgreSQL", "Redis", "Nginx", "Python", "Trivy"],
}

# (section title, items). An item is ("lesson", title) | ("practice", key, title, minutes) | ("lab", key).
SECTIONS: list[tuple[str, list[tuple]]] = [
    ("Getting started", [
        ("lesson", "Docker: Zero to Pro, Course Introduction"),
        ("lesson", "Why Containers? The \"Works on My Machine\" Problem"),
        ("lesson", "Meet ShopKart: the App You'll Containerize"),
        ("lab", "_setup"),
        ("practice", "docker-first-container", "Warm-up: Your first container", 10),
        ("lab", "first-container"),
    ]),
    ("Containers in practice", [
        ("lesson", "Images, Containers and the Docker Engine Explained"),
        ("lesson", "The Everyday Commands: run, ps, logs, exec, stop, rm"),
        ("lesson", "Container Lifecycle: Exit Codes and Restart Policies"),
        ("lesson", "Debugging Containers: logs, inspect and stats"),
        ("practice", "docker-debug-containers", "Warm-up: Debug three broken containers", 15),
        ("lab", "debug-containers"),
        ("practice", "docker-lifecycle-inspect", "Warm-up: The container lifecycle, inside and out", 15),
    ]),
    ("Building images with Dockerfiles", [
        ("lesson", "Your First Dockerfile: FROM, COPY, RUN, CMD"),
        ("lesson", "Layers and the Build Cache"),
        ("lesson", "Build Context and .dockerignore"),
        ("lesson", "Running as a Non-Root User and Other Good Habits"),
        ("lab", "dockerfile"),
    ]),
    ("Registries: tag, push and pull", [
        ("lesson", "Image Names, Tags and Digests"),
        ("lesson", "The \"latest\" Trap"),
        ("lesson", "Docker Hub and GitHub Container Registry"),
        ("lab", "registry"),
    ]),
    ("Networking and storage", [
        ("lesson", "Container Networking: Bridge Networks and DNS by Name"),
        ("lesson", "Publishing Ports: What -p Really Does"),
        ("lesson", "Volumes, Bind Mounts and tmpfs"),
        ("lab", "network-storage"),
        ("practice", "docker-networks-by-name", "Warm-up: Containers that find each other by name", 15),
        ("practice", "docker-volumes-persist", "Warm-up: Keep your data with volumes", 15),
    ]),
    ("The full stack with Docker Compose", [
        ("lesson", "Why Compose: One File for the Whole Stack"),
        ("lesson", "Services, Networks and Volumes in compose.yaml"),
        ("lesson", "Healthchecks and Startup Order"),
        ("lesson", "Overrides, Profiles and a Fast Dev Loop"),
        ("lab", "compose"),
        ("practice", "docker-compose-basics", "Warm-up: The ShopKart stack with Docker Compose", 15),
    ]),
    ("Configuration and secrets", [
        ("lesson", "One Image, Many Environments: Env Vars and Env Files"),
        ("lesson", "How Secrets Leak Into Images"),
        ("lesson", "Build Secrets and Runtime Secrets Done Right"),
        ("lab", "config-secrets"),
    ]),
    ("Smaller, faster images", [
        ("lesson", "Why Image Size Matters"),
        ("lesson", "Slim Base Images and Multi-Stage Builds"),
        ("lesson", "BuildKit Cache Mounts for Faster Builds"),
        ("lab", "slim-image"),
    ]),
    ("Data: back up, restore, migrate", [
        ("lesson", "Where Container Data Really Lives"),
        ("lesson", "Backups: pg_dump vs Volume Snapshots"),
        ("lesson", "Schema Migrations as One-Off Containers"),
        ("lab", "data"),
    ]),
    ("Security: scan and harden", [
        ("lesson", "Image Vulnerabilities and Scanning With Trivy"),
        ("lesson", "SBOMs and Scan Gates in Your Pipeline"),
        ("lesson", "Hardening Containers: Read-Only, Capabilities and Limits"),
        ("lab", "security"),
    ]),
    ("Production habits", [
        ("lesson", "CPU and Memory Limits"),
        ("lesson", "Watching Containers: stats, events and Logs"),
        ("lesson", "Log Rotation and Other Production Defaults"),
        ("lab", "production"),
    ]),
    ("CI/CD with Docker", [
        ("lesson", "Docker in GitHub Actions: Build, Test, Scan, Push"),
        ("lesson", "Deploying Containers to a Server"),
        ("lab", "ci-cd"),
        ("lesson", "Course Wrap-Up: Where to Go Next"),
    ]),
]

LAB_MINUTES = {
    "_setup": 10, "first-container": 20, "debug-containers": 30, "dockerfile": 60, "registry": 40,
    "network-storage": 45, "compose": 60, "config-secrets": 40, "slim-image": 40, "data": 40,
    "security": 60, "production": 45, "ci-cd": 60,
}

PRACTICE_HTML = {
    "docker-first-container": (
        "<p>A quick warm-up before the guided lab: check Docker, run <code>hello-world</code>, start nginx on port "
        "8080, read its logs and clean up, in a practice terminal right here in your browser.</p>"
        "<p>Then do the real thing in your codespace in the next lab.</p>"
    ),
    "docker-debug-containers": (
        "<p>A warm-up before the guided lab: three ShopKart containers are already running, each broken a different "
        "way (a crash loop, a wrong port, an out-of-memory kill). Find each cause with <code>ps</code>, "
        "<code>logs</code>, <code>inspect</code> and <code>exec</code>, then fix it.</p>"
        "<p>Then do the real thing in your codespace in the next lab.</p>"
    ),
    "docker-lifecycle-inspect": (
        "<p>Take containers through their whole life (create, start, stop, kill, rm) and read their exit codes, then look inside a running one with <code>logs</code>, <code>exec</code>, <code>inspect</code>, <code>top</code> and <code>stats</code>, in a <strong>practice terminal</strong> right here in your browser.</p><p>Good before this section's guided lab, or as a quick review after it.</p>"
    ),
    "docker-networks-by-name": (
        "<p>See why containers on the default bridge can't find each other by name, create a network with built-in DNS and connect ShopKart's API to PostgreSQL as <code>db</code>, in a <strong>practice terminal</strong> right here in your browser.</p><p>Good before this section's guided lab, or as a quick review after it.</p>"
    ),
    "docker-volumes-persist": (
        "<p>Watch a container forget its files, lose a product when the database is recreated, then keep it with a named volume; plus a bind mount and tmpfs, in a <strong>practice terminal</strong> right here in your browser.</p><p>Good before this section's guided lab, or as a quick review after it.</p>"
    ),
    "docker-compose-basics": (
        "<p>Start ShopKart's web, API, PostgreSQL and Redis from one <code>compose.yaml</code>, then work with services: <code>ps</code>, <code>logs</code>, <code>exec</code>, scaling, stop and start, and <code>down</code> versus <code>down -v</code>, in a <strong>practice terminal</strong> right here in your browser.</p><p>Good before this section's guided lab, or as a quick review after it.</p>"
    ),
}


# Icons for tools the server couldn't auto-match (only filled in when empty).
TOOL_ICONS = {
    "docker": "https://cdn.simpleicons.org/docker",
    "docker-compose": "https://cdn.simpleicons.org/docker",
    "github-actions": "https://cdn.simpleicons.org/githubactions",
    "postgresql": "https://cdn.simpleicons.org/postgresql",
    "redis": "https://cdn.simpleicons.org/redis",
    "nginx": "https://cdn.simpleicons.org/nginx",
    "python": "https://cdn.simpleicons.org/python",
    "trivy": "https://cdn.simpleicons.org/trivy",
}


async def _apply_copy(db, course: Course) -> None:
    for key in ("description", "highlights", "who_this_is_for", "prerequisites", "learning_outcomes", "seo_title", "seo_description"):
        setattr(course, key, COURSE[key])
    tools = await update_mixed_tools(db, list(course.tools), COURSE["tools"], None)
    if tools is not None:
        course.tools = tools
        for tool in tools:
            if not tool.icon_url and tool.slug in TOOL_ICONS:
                tool.icon_url = TOOL_ICONS[tool.slug]


async def main() -> None:
    async with AsyncSessionLocal() as db:
        existing = await db.scalar(select(Course).where(Course.slug == SLUG).options(selectinload(Course.tools)))
        if existing is not None:
            await _apply_copy(db, existing)
            await db.commit()
            print(f"{SLUG} already exists ({existing.status.value}); refreshed the course-page copy only.")
            return

        # Same owner as the other in-house courses (the AI for Beginners course), else the first admin.
        ref = await db.scalar(select(Course).where(Course.slug == "ai-for-beginners"))
        owner_id = ref.instructor_id if ref else await db.scalar(select(User.id).where(User.role == Role.ADMIN).limit(1))
        category = await db.scalar(select(Category).where(Category.slug == "devops"))

        course = Course(
            title=COURSE["title"],
            slug=SLUG,
            price=0,
            currency="INR",
            status=CourseStatus.COMING_SOON,
            instructor_id=owner_id,
            category_id=category.id if category else None,
            included_in_subscription=True,
            certificate_enabled=True,
        )
        db.add(course)
        await db.flush()
        await db.refresh(course, attribute_names=["tools"])
        await _apply_copy(db, course)

        counts = {"lessons": 0, "guided labs": 0, "practice labs": 0}
        first_lesson = True
        for s_index, (s_title, items) in enumerate(SECTIONS):
            section = Section(course_id=course.id, title=s_title, order=s_index)
            db.add(section)
            await db.flush()
            for order, item in enumerate(items):
                if item[0] == "lesson":
                    lesson = Lesson(
                        instructor_id=owner_id, title=item[1], type=LessonType.VIDEO, is_preview=first_lesson
                    )
                    first_lesson = False
                    db.add(lesson)
                    await db.flush()
                    db.add(SectionLesson(section_id=section.id, lesson_id=lesson.id, order=order))
                    counts["lessons"] += 1
                elif item[0] == "practice":
                    _, key, title, minutes = item
                    lab = Lab(
                        instructor_id=owner_id, title=title, description=PRACTICE_HTML[key],
                        duration_seconds=minutes * 60, simulator=key,
                    )
                    db.add(lab)
                    await db.flush()
                    db.add(CourseLabAttachment(course_id=course.id, lab_id=lab.id, section_id=section.id, order=order))
                    counts["practice labs"] += 1
                else:
                    key = item[1]
                    data = LABS[key]
                    lab = Lab(
                        instructor_id=owner_id, title=data["title"], description=data["html"],
                        duration_seconds=LAB_MINUTES[key] * 60, is_preview=key == "_setup",
                    )
                    db.add(lab)
                    await db.flush()
                    db.add(CourseLabAttachment(course_id=course.id, lab_id=lab.id, section_id=section.id, order=order))
                    db.add(LabResource(
                        lab_id=lab.id, title="Course repo on GitHub" if key == "_setup" else "Lab files on GitHub",
                        type=LabResourceType.EXTERNAL_LINK, url=data["folder"], order=0,
                    ))
                    if data.get("run"):
                        db.add(LabResource(
                            lab_id=lab.id, title="A tested run with real output (RUN.md)",
                            type=LabResourceType.EXTERNAL_LINK, url=data["run"], order=1,
                        ))
                    counts["guided labs"] += 1

        await db.commit()
        print(f"created {SLUG} ({course.id}) as COMING_SOON: {len(SECTIONS)} sections, " + ", ".join(f"{v} {k}" for k, v in counts.items()))
        print(f"page: /courses/{SLUG}")


if __name__ == "__main__":
    asyncio.run(main())
