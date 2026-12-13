"""The course studio's steps: outline, approve (draft course), and the
per-item steps that write each lesson or lab. Each step reads what earlier
steps saved on the item and saves its own output, so the worker can stop
between any two steps (restart, deploy, spend stop) and carry on later."""

import re
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import delete, func, select, update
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
from app.services.course_studio import prompts, render
from app.services.course_studio.costs import call_cost
from app.services.course_studio.engine import CallSpec, studio_call
from app.services.course_studio.html import (
    has_content_tags,
    has_media,
    html_to_text,
    markdown_to_html,
    word_count,
)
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
    extract_json,
    parse,
)

MAX_ATTEMPTS = 3

LESSON_STEPS = ("script", "review_fix", "scene_plan", "body_md", "quiz", "write")
LAB_STEPS = ("lab_md", "review", "write")
# Existing lessons (course editor): a video from the lesson's own text, and
# an Improve proposal. "create" and "fill" use the lesson / lab steps.
VIDEO_STEPS = ("script_from_text", "review_fix", "scene_plan", "render")
IMPROVE_STEPS = ("improve",)
DONE_STEP = "done"

# A lesson is "empty" (Fill with AI) with no video and less text than this.
EMPTY_TEXT_CHARS = 200
# Lesson text given to the AI as context is cut to about this many words.
CONTEXT_WORDS = 6000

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
    "script_from_text": CallSpec("script_from_text", "main", 32000, "medium"),
    "improve": CallSpec("improve", "main", 32000, "low", json_mode=False),
}


def steps_for(kind: str, mode: str = "create") -> tuple[str, ...]:
    if mode == "video":
        return VIDEO_STEPS
    if mode == "improve":
        return IMPROVE_STEPS
    return LESSON_STEPS if kind == "lesson" else LAB_STEPS


def next_step(kind: str, step: str, mode: str = "create") -> str:
    steps = steps_for(kind, mode)
    i = steps.index(step)
    return steps[i + 1] if i + 1 < len(steps) else DONE_STEP


def spoken_seconds(script: dict | None) -> int:
    """Narration length at ~145 words a minute (at least one minute)."""
    words = sum(len(str(line.get("text", "")).split()) for line in (script or {}).get("lines", []))
    return max(60, round(words / prompts.WORDS_PER_MINUTE * 60))


def _err(exc: Exception) -> str:
    return (str(exc) or type(exc).__name__)[:1000]


def lesson_text(lesson: Lesson, max_words: int | None = None) -> str:
    return html_to_text(lesson.body_content, max_words)


def lesson_is_empty(lesson: Lesson) -> bool:
    """No video, no pictures, embeds, code blocks or tables, and (almost) no
    text: Fill with AI writes it from scratch."""
    return (
        not lesson.video_url
        and not has_content_tags(lesson.body_content)
        and len(lesson_text(lesson)) < EMPTY_TEXT_CHARS
    )


FILLED_NOW = "This lesson has content now; use Improve instead."


def improve_problem(lesson: Lesson) -> str | None:
    """Why Improve can't work on this lesson, or None. Improve sees the text
    only and Keep replaces the whole body, so anything the text can't carry
    (pictures, video, embeds) or past the context limit would be lost."""
    if has_media(lesson.body_content):
        return "This lesson has images, video or embeds, which Improve would lose. Edit it by hand instead."
    text = lesson_text(lesson)
    if not text.strip():
        return "This lesson has no text yet. Use Write with AI first."
    if word_count(text) > CONTEXT_WORDS:
        return f"This lesson is longer than {CONTEXT_WORDS:,} words, too long for Improve. Split it first."
    return None


# Typical tokens (input, output incl. reasoning) per step, for the estimates
# shown before Fill / Make video / Improve. Real costs are logged per call.
TYPICAL_TOKENS = {
    "script": (3000, 9000),
    "review_fix": (6000, 9000),
    "scene_plan": (5000, 6000),
    "body_md": (5000, 2500),
    "quiz": (3000, 1500),
    "script_from_text": (9000, 9000),
    "improve": (9000, 7000),
}


def estimate_mode_inr(s: CourseStudioSettings, mode: str) -> float:
    """Rough rupee cost of one lesson in this mode, from the price table."""
    total = Decimal("0")
    for step in steps_for("lesson", mode):
        if step not in TYPICAL_TOKENS:
            continue  # write / render: no AI call
        model = s.main_model if SPECS[step].tier == "main" else s.light_model
        tokens_in, tokens_out = TYPICAL_TOKENS[step]
        total += call_cost(s, model, tokens_in, 0, tokens_out)
    return round(float(total), 2)


async def course_curriculum(db: AsyncSession, course_id) -> list[tuple[Section, list[Lesson]]]:
    """The course's sections in order, each with its lessons in order."""
    sections = list(
        await db.scalars(select(Section).where(Section.course_id == course_id).order_by(Section.order, Section.id))
    )
    rows = (
        await db.execute(
            select(SectionLesson.section_id, Lesson)
            .join(Lesson, Lesson.id == SectionLesson.lesson_id)
            .where(SectionLesson.section_id.in_([sec.id for sec in sections]))
            .order_by(SectionLesson.order, Lesson.created_at)
        )
    ).all() if sections else []
    by_section: dict = {sec.id: [] for sec in sections}
    for section_id, lesson in rows:
        by_section[section_id].append(lesson)
    return [(sec, by_section[sec.id]) for sec in sections]


# --- Outline ---


async def run_outline(db: AsyncSession, s: CourseStudioSettings, job: CourseGenJob) -> None:
    """One outline attempt. Raises BudgetPaused / AIProviderError / StepError;
    on success saves the outline and moves the job to outline_ready."""
    if job.kind == "section":
        return await _run_section_outline(db, s, job)
    existing = await db.get(Course, job.course_id) if job.course_id else None
    system, user = prompts.outline_prompts(
        brand_name=s.brand_name, style_notes=s.style_notes, topic=job.topic, audience=job.audience,
        level=job.level, target_lessons=job.target_lessons, target_minutes=job.target_minutes, notes=job.notes,
        feedback=job.outline_feedback, previous=job.outline if job.outline_feedback else None,
        existing_course=existing.title if existing else None,
    )
    result = await studio_call(db, s, OUTLINE_SPEC, system, user, job_id=job.id, item_id=None)
    await _save_outline(db, job, parse(Outline, result.text, "outline"))


async def _save_outline(db: AsyncSession, job: CourseGenJob, outline: Outline) -> None:
    await db.refresh(job)
    if job.status != "outlining":  # cancelled or deleted meanwhile
        return
    job.outline = outline.model_dump()
    job.status = "outline_ready"
    job.attempts = 0
    job.error = None
    await db.commit()


def check_section_outline(outline: Outline) -> Outline:
    """A section job's outline is one section."""
    if len(outline.sections) != 1:
        raise StepError(f"The outline must have exactly one section (it had {len(outline.sections)}).")
    return outline


async def _run_section_outline(db: AsyncSession, s: CourseStudioSettings, job: CourseGenJob) -> None:
    """Add section with AI: one section for the existing course, given its
    current section and lesson titles so nothing is repeated."""
    course = await db.get(Course, job.course_id) if job.course_id else None
    if course is None:
        raise StepError("The course was deleted.")
    curriculum = [(sec.title, [ls.title for ls in lessons]) for sec, lessons in await course_curriculum(db, course.id)]
    system, user = prompts.section_outline_prompts(
        brand_name=s.brand_name, style_notes=s.style_notes, course_title=course.title, brief=job.notes or job.topic,
        lessons=job.target_lessons, include_lab=job.include_lab, minutes=job.target_minutes, curriculum=curriculum,
        feedback=job.outline_feedback, previous=job.outline if job.outline_feedback else None,
    )
    result = await studio_call(db, s, OUTLINE_SPEC, system, user, job_id=job.id, item_id=None)
    # The title is the course's own, whatever the model wrote there.
    outline = parse(Outline, {**extract_json(result.text), "title": course.title}, "outline")
    await _save_outline(db, job, check_section_outline(outline))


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
    if job.kind == "section":
        if course is None:
            raise StepError("The course was deleted.")
        # Nothing appears in the course yet (it may be published): step_write
        # creates the section and each lesson when that lesson is written.
        for pi, it in enumerate(check_section_outline(outline).sections[0].items):
            db.add(
                CourseGenItem(
                    job_id=job.id, section_index=0, position=pi, kind=it.kind, title=it.title, goals=it.goals,
                    minutes=it.minutes, step=steps_for(it.kind)[0], status="queued", lesson_id=None,
                )
            )
        _mark_approved(job, course)
        await db.commit()
        return course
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
    if job.link:
        # Phase 8c "Create missing course": the new course joins its path.
        from app.services.course_studio.paths import add_course_from_job

        await add_course_from_job(db, job, course)
    _mark_approved(job, course)
    await db.commit()
    return course


def _mark_approved(job: CourseGenJob, course: Course) -> None:
    job.course_id = course.id
    job.status = "building"
    job.approved_at = datetime.now(timezone.utc)
    job.error = None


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
    later_titles: list[str] = field(default_factory=list)
    # Existing lessons: the current text as plain text (cut to CONTEXT_WORDS).
    lesson_text: str = ""


async def item_context(db: AsyncSession, s: CourseStudioSettings, job: CourseGenJob, item: CourseGenItem) -> ItemContext:
    """What the prompts need to know about where this item sits. Items on an
    existing lesson (fill / video / improve, or any item without an outline)
    read the real course from the database; new items use the outline."""
    if item.mode != "create" or not job.outline:
        return await _lesson_context(db, s, job, item)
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
    course_title = outline.get("title") or job.topic
    if job.kind == "section" and job.course_id:
        # A new section of an existing course: its lessons so far come first.
        course_title = await db.scalar(select(Course.title).where(Course.id == job.course_id)) or course_title
        existing = [
            ls.title for sec, lessons in await course_curriculum(db, job.course_id)
            if sec.id != job.section_id for ls in lessons
        ]
        previous = existing + previous
    return ItemContext(db, s, job, item, course_title, section_title, previous)


async def _lesson_context(db: AsyncSession, s: CourseStudioSettings, job: CourseGenJob, item: CourseGenItem) -> ItemContext:
    lesson = await db.get(Lesson, item.lesson_id) if item.lesson_id else None
    if lesson is None:
        raise StepError("This item's lesson was deleted from the course.")
    item.title = lesson.title[:255]  # follow renames in the editor
    course = await db.get(Course, job.course_id) if job.course_id else None
    section_title, previous, later = "", [], []
    if course is not None:
        found = False
        for sec, lessons in await course_curriculum(db, course.id):
            for ls in lessons:
                if ls.id == lesson.id and not found:
                    found, section_title = True, sec.title
                elif found:
                    later.append(ls.title)
                else:
                    previous.append(ls.title)
        if not found:
            previous = []
    return ItemContext(
        db, s, job, item, course.title if course else job.topic, section_title, previous, later,
        lesson_text(lesson, CONTEXT_WORDS),
    )


async def _call(ctx: ItemContext, step: str, system: str, user: str):
    return await studio_call(ctx.db, ctx.s, SPECS[step], system, user, job_id=ctx.job.id, item_id=ctx.item.id)


def _need(value, what: str):
    if not value:
        raise StepError(f"The {what} is missing; regenerate this item.")
    return value


async def _still_empty(ctx: ItemContext) -> None:
    """Fill writes over the lesson: stop if someone wrote it meanwhile."""
    if ctx.item.mode != "fill":
        return
    lesson = await ctx.db.get(Lesson, ctx.item.lesson_id) if ctx.item.lesson_id else None
    if lesson is not None:
        await ctx.db.refresh(lesson)
        if not lesson_is_empty(lesson):
            raise StepError(FILLED_NOW)


async def step_script(ctx: ItemContext) -> None:
    it = ctx.item
    await _still_empty(ctx)
    system, user = prompts.script_prompts(
        brand_name=ctx.s.brand_name, style_notes=ctx.s.style_notes, course_title=ctx.course_title,
        section_title=ctx.section_title, item_title=it.title, goals=it.goals or [],
        minutes=it.minutes or ctx.job.target_minutes, level=ctx.job.level, audience=ctx.job.audience,
        feedback=it.feedback, previous_titles=ctx.previous_titles, later_titles=ctx.later_titles,
        current_text=ctx.lesson_text,
    )
    script = parse(Script, (await _call(ctx, "script", system, user)).text, "script")
    it.script = script.model_dump(exclude_none=True)
    it.review_notes = None


def video_minutes(text: str) -> int:
    """Narration length for a video made from existing text: about as long
    as reading the text aloud, 2 to 15 minutes."""
    return min(15, max(2, round(len(text.split()) / prompts.WORDS_PER_MINUTE)))


async def step_script_from_text(ctx: ItemContext) -> None:
    """Video mode: a narration script from the lesson's own text."""
    it = ctx.item
    if not ctx.lesson_text.strip():
        raise StepError("The lesson has no text to make a video from. Write the lesson first.")
    it.minutes = video_minutes(ctx.lesson_text)
    system, user = prompts.script_from_text_prompts(
        brand_name=ctx.s.brand_name, style_notes=ctx.s.style_notes, course_title=ctx.course_title,
        section_title=ctx.section_title, item_title=it.title, lesson_text=ctx.lesson_text, minutes=it.minutes,
        previous_titles=ctx.previous_titles, later_titles=ctx.later_titles, feedback=it.feedback,
    )
    script = parse(Script, (await _call(ctx, "script_from_text", system, user)).text, "script")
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
    await _still_empty(ctx)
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


_WHOLE_FENCE = re.compile(r"```(?:markdown|md)?[ \t]*\n(.*)\n```", re.DOTALL)


def unwrap_fence(text: str) -> str:
    """Removes a ``` fence only when it wraps the WHOLE reply (a code block
    at the start or end of the lesson stays)."""
    text = text.strip()
    m = _WHOLE_FENCE.fullmatch(text)
    if m and not re.search(r"^```", m.group(1), re.MULTILINE):
        return m.group(1).strip()
    return text


def split_proposal(md: str | None) -> tuple[str, str | None]:
    """An Improve reply: (the lesson text, the model's notes on what changed)."""
    body, _, notes = (md or "").partition(prompts.IMPROVE_NOTES_MARK)
    return body.strip(), (notes.strip() or None)


async def step_improve(ctx: ItemContext) -> None:
    """Improve mode: a proposal only. The lesson changes when the admin keeps it."""
    it = ctx.item
    lesson = await ctx.db.get(Lesson, it.lesson_id)
    problem = improve_problem(lesson)
    if problem:
        raise StepError(problem)
    system, user = prompts.improve_prompts(
        brand_name=ctx.s.brand_name, style_notes=ctx.s.style_notes, course_title=ctx.course_title,
        section_title=ctx.section_title, item_title=it.title, lesson_text=ctx.lesson_text,
        previous_titles=ctx.previous_titles, later_titles=ctx.later_titles, note=it.feedback,
    )
    text = unwrap_fence((await _call(ctx, "improve", system, user)).text or "")
    body, notes = split_proposal(text)
    if len(body) < 100:
        raise StepError(f"The improved lesson was too short ({len(body)} characters).")
    it.proposal_md = body + (f"\n\n{prompts.IMPROVE_NOTES_MARK}\n{notes}" if notes else "")


async def step_render(ctx: ItemContext) -> None:
    """Video mode, last step: send the render when rendering is set up;
    otherwise finish with render_status "none" and a note in render_error.
    Never touches the lesson's text or quiz (the render callback only sets
    the video)."""
    it = ctx.item
    if not render.can_render(it):
        raise StepError("The script or scene plan is missing; make the video again.")
    problem = render.render_problem(ctx.s)
    if problem:
        it.render_status = "none"
        it.render_error = f"Script and scene plan are ready; the video wasn't rendered. {problem}"
        return
    render.prepare_render(it)
    await ctx.db.commit()  # the runner may ask for the job as soon as it's dispatched
    await render.dispatch_item(ctx.s, it)


async def _lesson_link(db: AsyncSession, job: CourseGenJob, lesson_id) -> SectionLesson | None:
    return await db.scalar(
        select(SectionLesson)
        .join(Section, Section.id == SectionLesson.section_id)
        .where(SectionLesson.lesson_id == lesson_id, Section.course_id == job.course_id)
        .limit(1)
    )


async def _new_section_lesson(ctx: ItemContext) -> Lesson:
    """Section jobs: the section (appended at the end of the course) is made
    on the first write, and each lesson when it is written, so a published
    course never shows empty lessons."""
    db, it, job = ctx.db, ctx.item, ctx.job
    course = await db.get(Course, job.course_id) if job.course_id else None
    if course is None:
        raise StepError("The course was deleted.")
    section = await db.get(Section, job.section_id) if job.section_id else None
    if section is None or section.course_id != course.id:
        last = await db.scalar(select(func.max(Section.order)).where(Section.course_id == course.id))
        sections = (job.outline or {}).get("sections") or [{}]
        section = Section(
            course_id=course.id, title=(sections[0].get("title") or job.topic)[:255],
            order=(last + 1) if last is not None else 0,
        )
        db.add(section)
        await db.flush()
        job.section_id = section.id
    lesson = Lesson(
        instructor_id=job.created_by or course.instructor_id, title=it.title, type=LessonType.TEXT,
        body_content=None, duration_seconds=(it.minutes or job.target_minutes) * 60,
    )
    db.add(lesson)
    await db.flush()
    # Even slots for lessons (in item order), the odd one after each for its quiz.
    db.add(SectionLesson(section_id=section.id, lesson_id=lesson.id, order=it.position * 2))
    await db.flush()
    it.lesson_id = lesson.id
    return lesson


async def _make_room(db: AsyncSession, section_id, order: int) -> None:
    """Frees `order` in a section (lessons and quizzes share one order
    space): if anything sits there, everything from it on moves down one."""
    taken = await db.scalar(
        select(SectionLesson.id).where(SectionLesson.section_id == section_id, SectionLesson.order == order).limit(1)
    ) or await db.scalar(
        select(SectionQuiz.id).where(SectionQuiz.section_id == section_id, SectionQuiz.order == order).limit(1)
    )
    if not taken:
        return
    for model in (SectionLesson, SectionQuiz):
        await db.execute(
            update(model).where(model.section_id == section_id, model.order >= order)
            .values(order=model.order + 1).execution_options(synchronize_session=False)
        )


async def step_write(ctx: ItemContext) -> None:
    """Writes the lesson (and its quiz): the placeholder of a new course, an
    existing empty lesson (fill), or a new lesson of a section job."""
    db, it, job = ctx.db, ctx.item, ctx.job
    if it.lesson_id is None and job.kind == "section":
        lesson = await _new_section_lesson(ctx)
    else:
        lesson = await db.get(Lesson, it.lesson_id) if it.lesson_id else None
    if lesson is None:
        raise StepError("This item's lesson was deleted from the course.")
    if it.mode == "fill":
        await db.refresh(lesson)
        if not lesson_is_empty(lesson):
            raise StepError(FILLED_NOW)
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
            await _make_room(db, link.section_id, link.order + 1)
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
    "script_from_text": step_script_from_text,
    "improve": step_improve,
    "render": step_render,
}
