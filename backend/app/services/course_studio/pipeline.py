"""The course studio's steps: outline, approve (draft course), and the
per-item steps that write each lesson or lab. Each step reads what earlier
steps saved on the item and saves its own output, so the worker can stop
between any two steps (restart, deploy, spend stop) and carry on later."""

import uuid
from dataclasses import dataclass
from datetime import datetime, timezone

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.slugify import slugify
from app.models.course import (
    Course,
    CourseStatus,
    Lesson,
    LessonType,
    Quiz,
    QuizQuestion,
    QuizQuestionType,
    Section,
    SectionLesson,
    SectionQuiz,
)
from app.models.course_studio import CourseGenItem, CourseGenJob, CourseStudioSettings
from app.models.user import User
from app.services.course_studio import prompts
from app.services.course_studio.engine import CallSpec, studio_call
from app.services.course_studio.html import markdown_to_html
from app.services.course_studio.outputs import (
    Outline,
    QuizOut,
    ReviewedLab,
    ReviewedScript,
    ScenePlan,
    Script,
    StepError,
    check_markdown,
    check_scene_plan,
    parse,
)

MAX_ATTEMPTS = 3

LESSON_STEPS = ("script", "review_fix", "scene_plan", "body_md", "quiz", "write")
LAB_STEPS = ("lab_md", "review", "write")
DONE_STEP = "done"

# Output budgets. GPT-5 reasoning tokens count against max tokens, so the
# main-model steps get room for thinking as well as the reply.
OUTLINE_SPEC = CallSpec("outline", "main", 16000, "medium")
SPECS = {
    "script": CallSpec("script", "main", 32000, "medium"),
    "review_fix": CallSpec("review_fix", "main", 32000, "low"),
    "scene_plan": CallSpec("scene_plan", "main", 24000, "low"),
    "body_md": CallSpec("body_md", "light", 6000, json_mode=False),
    "quiz": CallSpec("quiz", "light", 4000),
    "lab_md": CallSpec("lab_md", "main", 32000, "medium", json_mode=False),
    "review": CallSpec("lab_review", "main", 32000, "low"),
}


def steps_for(kind: str) -> tuple[str, ...]:
    return LESSON_STEPS if kind == "lesson" else LAB_STEPS


def next_step(kind: str, step: str) -> str:
    steps = steps_for(kind)
    i = steps.index(step)
    return steps[i + 1] if i + 1 < len(steps) else DONE_STEP


def spoken_seconds(script: dict | None) -> int:
    """Narration length at ~145 words a minute (at least one minute)."""
    words = sum(len(str(line.get("text", "")).split()) for line in (script or {}).get("lines", []))
    return max(60, round(words / prompts.WORDS_PER_MINUTE * 60))


def _err(exc: Exception) -> str:
    return (str(exc) or type(exc).__name__)[:1000]


# --- Outline ---


async def run_outline(db: AsyncSession, s: CourseStudioSettings, job: CourseGenJob) -> None:
    """One outline attempt. Raises BudgetPaused / AIProviderError / StepError;
    on success saves the outline and moves the job to outline_ready."""
    existing = await db.get(Course, job.course_id) if job.course_id else None
    system, user = prompts.outline_prompts(
        brand_name=s.brand_name, style_notes=s.style_notes, topic=job.topic, audience=job.audience,
        level=job.level, target_lessons=job.target_lessons, target_minutes=job.target_minutes, notes=job.notes,
        feedback=job.outline_feedback, previous=job.outline if job.outline_feedback else None,
        existing_course=existing.title if existing else None,
    )
    result = await studio_call(db, s, OUTLINE_SPEC, system, user, job_id=job.id, item_id=None)
    outline = parse(Outline, result.text, "outline")
    await db.refresh(job)
    if job.status != "outlining":  # cancelled or deleted meanwhile
        return
    job.outline = outline.model_dump()
    job.status = "outline_ready"
    job.attempts = 0
    job.error = None
    await db.commit()


# --- Approve ---


async def _unique_slug(db: AsyncSession, title: str) -> str:
    base = slugify(title)[:200] or "course"
    slug = base
    while await db.scalar(select(Course.id).where(Course.slug == slug)):
        slug = f"{base}-{uuid.uuid4().hex[:6]}"
    return slug


async def approve_job(db: AsyncSession, job: CourseGenJob, admin: User) -> Course:
    """Creates the draft course (or new sections at the end of job.course_id),
    one TEXT lesson placeholder per item, and the queued items. Commits."""
    outline = Outline.model_validate(job.outline)
    course = await db.get(Course, job.course_id) if job.course_id else None
    if course is None:
        description = outline.description
        if outline.subtitle:
            description = f"{outline.subtitle}\n\n{description}".strip()
        course = Course(
            title=outline.title,
            slug=await _unique_slug(db, outline.title),
            description=description or None,
            status=CourseStatus.DRAFT,
            instructor_id=admin.id,
            who_this_is_for=outline.who_this_is_for,
            prerequisites=outline.prerequisites,
            learning_outcomes=outline.learning_outcomes,
            highlights=[],
            includes=[],
        )
        db.add(course)
        await db.flush()
        first_order = 0
    else:
        last = await db.scalar(select(func.max(Section.order)).where(Section.course_id == course.id))
        first_order = (last + 1) if last is not None else 0
    for si, sec in enumerate(outline.sections):
        section = Section(course_id=course.id, title=sec.title, order=first_order + si)
        db.add(section)
        await db.flush()
        for pi, it in enumerate(sec.items):
            lesson = Lesson(
                instructor_id=admin.id, title=it.title, type=LessonType.TEXT,
                body_content=None, duration_seconds=it.minutes * 60,
            )
            db.add(lesson)
            await db.flush()
            # Lessons and quizzes share one order space in a section; even
            # slots for lessons leave the odd one after each for its quiz.
            db.add(SectionLesson(section_id=section.id, lesson_id=lesson.id, order=pi * 2))
            db.add(
                CourseGenItem(
                    job_id=job.id, section_index=si, position=pi, kind=it.kind, title=it.title,
                    goals=it.goals, minutes=it.minutes, step=steps_for(it.kind)[0], status="queued",
                    lesson_id=lesson.id,
                )
            )
    job.course_id = course.id
    job.status = "building"
    job.approved_at = datetime.now(timezone.utc)
    job.error = None
    await db.commit()
    return course


# --- Item steps ---


@dataclass
class ItemContext:
    db: AsyncSession
    s: CourseStudioSettings
    job: CourseGenJob
    item: CourseGenItem
    course_title: str
    section_title: str
    previous_titles: list[str]


async def item_context(db: AsyncSession, s: CourseStudioSettings, job: CourseGenJob, item: CourseGenItem) -> ItemContext:
    outline = job.outline or {}
    sections = outline.get("sections") or []
    section_title = sections[item.section_index].get("title", "") if item.section_index < len(sections) else ""
    previous = [
        t for t in await db.scalars(
            select(CourseGenItem.title).where(
                CourseGenItem.job_id == job.id,
                (CourseGenItem.section_index < item.section_index)
                | ((CourseGenItem.section_index == item.section_index) & (CourseGenItem.position < item.position)),
            ).order_by(CourseGenItem.section_index, CourseGenItem.position)
        )
    ]
    return ItemContext(db, s, job, item, outline.get("title") or job.topic, section_title, previous)


async def _call(ctx: ItemContext, step: str, system: str, user: str):
    return await studio_call(ctx.db, ctx.s, SPECS[step], system, user, job_id=ctx.job.id, item_id=ctx.item.id)


def _need(value, what: str):
    if not value:
        raise StepError(f"The {what} is missing; regenerate this item.")
    return value


async def step_script(ctx: ItemContext) -> None:
    it = ctx.item
    system, user = prompts.script_prompts(
        brand_name=ctx.s.brand_name, style_notes=ctx.s.style_notes, course_title=ctx.course_title,
        section_title=ctx.section_title, item_title=it.title, goals=it.goals or [],
        minutes=it.minutes or ctx.job.target_minutes, level=ctx.job.level, audience=ctx.job.audience,
        feedback=it.feedback, previous_titles=ctx.previous_titles,
    )
    script = parse(Script, (await _call(ctx, "script", system, user)).text, "script")
    it.script = script.model_dump(exclude_none=True)
    it.review_notes = None


async def step_review_fix(ctx: ItemContext) -> None:
    it = ctx.item
    system, user = prompts.review_script_prompts(
        brand_name=ctx.s.brand_name, style_notes=ctx.s.style_notes, script=_need(it.script, "script"),
        minutes=it.minutes or ctx.job.target_minutes, goals=it.goals or [],
    )
    reviewed = parse(ReviewedScript, (await _call(ctx, "review_fix", system, user)).text, "reviewed script")
    it.script = reviewed.script.model_dump(exclude_none=True)
    it.review_notes = reviewed.notes or None


async def step_scene_plan(ctx: ItemContext) -> None:
    it = ctx.item
    script = parse(Script, _need(it.script, "script"), "script")
    system, user = prompts.scene_plan_prompts(brand_name=ctx.s.brand_name, style_notes=ctx.s.style_notes, script=it.script)
    plan = parse(ScenePlan, (await _call(ctx, "scene_plan", system, user)).text, "scene plan")
    it.scene_plan = check_scene_plan(plan, script).model_dump(exclude_none=True)


async def step_body_md(ctx: ItemContext) -> None:
    it = ctx.item
    system, user = prompts.body_md_prompts(
        brand_name=ctx.s.brand_name, style_notes=ctx.s.style_notes, script=_need(it.script, "script"), item_title=it.title
    )
    it.body_md = check_markdown((await _call(ctx, "body_md", system, user)).text, "reading notes")


async def step_quiz(ctx: ItemContext) -> None:
    it = ctx.item
    system, user = prompts.quiz_prompts(
        brand_name=ctx.s.brand_name, style_notes=ctx.s.style_notes, body_md=_need(it.body_md, "reading text"),
        item_title=it.title, goals=it.goals or [],
    )
    it.quiz = parse(QuizOut, (await _call(ctx, "quiz", system, user)).text, "quiz").stored()


async def step_lab_md(ctx: ItemContext) -> None:
    it = ctx.item
    system, user = prompts.lab_prompts(
        brand_name=ctx.s.brand_name, style_notes=ctx.s.style_notes, course_title=ctx.course_title,
        section_title=ctx.section_title, item_title=it.title, goals=it.goals or [],
        minutes=it.minutes or ctx.job.target_minutes, level=ctx.job.level, feedback=it.feedback,
    )
    it.lab_md = check_markdown((await _call(ctx, "lab_md", system, user)).text, "lab guide", min_chars=500)
    it.review_notes = None


async def step_lab_review(ctx: ItemContext) -> None:
    it = ctx.item
    system, user = prompts.lab_review_prompts(
        brand_name=ctx.s.brand_name, style_notes=ctx.s.style_notes, lab_md=_need(it.lab_md, "lab guide"), goals=it.goals or []
    )
    reviewed = parse(ReviewedLab, (await _call(ctx, "review", system, user)).text, "reviewed lab")
    it.lab_md = check_markdown(reviewed.lab_md, "lab guide", min_chars=500)
    it.review_notes = reviewed.notes or None


async def _lesson_link(db: AsyncSession, job: CourseGenJob, lesson_id) -> SectionLesson | None:
    return await db.scalar(
        select(SectionLesson)
        .join(Section, Section.id == SectionLesson.section_id)
        .where(SectionLesson.lesson_id == lesson_id, Section.course_id == job.course_id)
        .limit(1)
    )


async def step_write(ctx: ItemContext) -> None:
    """Fills the placeholder lesson (and the lesson's quiz) in the draft course."""
    db, it, job = ctx.db, ctx.item, ctx.job
    lesson = await db.get(Lesson, it.lesson_id) if it.lesson_id else None
    if lesson is None:
        raise StepError("This item's lesson was deleted from the course.")
    if it.kind == "lab":
        lesson.body_content = markdown_to_html(_need(it.lab_md, "lab guide"))
        if lesson.type == LessonType.TEXT:
            lesson.duration_seconds = max(it.minutes or 15, 5) * 60
        return
    lesson.body_content = markdown_to_html(_need(it.body_md, "reading text"))
    # A rendered video already set the real length.
    if lesson.type == LessonType.TEXT:
        lesson.duration_seconds = spoken_seconds(it.script)
    questions = _need((it.quiz or {}).get("questions"), "quiz")
    quiz = await db.get(Quiz, it.quiz_id) if it.quiz_id else None
    if quiz is None:
        quiz = Quiz(
            instructor_id=lesson.instructor_id, title=f"Quiz: {it.title}"[:255],
            description=f"Check your understanding of {it.title}."[:1000],
        )
        db.add(quiz)
        await db.flush()
        link = await _lesson_link(db, job, lesson.id)
        if link is not None:
            db.add(SectionQuiz(section_id=link.section_id, quiz_id=quiz.id, order=link.order + 1))
        it.quiz_id = quiz.id
    else:
        await db.execute(delete(QuizQuestion).where(QuizQuestion.quiz_id == quiz.id))
    quiz.duration_seconds = len(questions) * 60
    for i, q in enumerate(questions):
        db.add(
            QuizQuestion(
                quiz_id=quiz.id, type=QuizQuestionType.MCQ, prompt=q["prompt"], data=q["data"],
                explanation=q.get("explanation") or None, order=i,
            )
        )


STEP_FUNCS = {
    "script": step_script,
    "review_fix": step_review_fix,
    "scene_plan": step_scene_plan,
    "body_md": step_body_md,
    "quiz": step_quiz,
    "lab_md": step_lab_md,
    "review": step_lab_review,
    "write": step_write,
}
