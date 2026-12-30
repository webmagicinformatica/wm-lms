"""The content library (private repo wm-content) loading courses into the site (P10-11;
docs/HANDOFF.md "Content library import (P10-11)").

No user login: every request carries the "content" service token in the
X-Content-Token header (app/services/service_tokens.py; made and revoked in
Admin > Settings > Integrations). That token is separate from the video
pipeline token on purpose: the pipeline token sits in the public renderer
repository's secrets and can't change course content.

- POST /courses/{slug}/import runs the same importer as the command line
  (app/scripts/import_course_outline.py): a dry run by default, which changes
  nothing; --replace and --clear-progress as options, with the same Blob
  backup and the same refusals.
  The token may create new courses and update Coming soon and Published ones;
  a Published one only in place (replace is refused unless `rebuild_published` is set: OC3, owner 24 Dec; "safe
  auto-update"); Draft and Archived courses are refused.
- Azure Foundation (`azure-foundation`) has its own format, the three files
  wm-content's build-azure makes ({"page.json", "labs.json", "quizzes.json"}),
  and goes through app/scripts/update_azure_foundation.py: it adds and updates
  only (labs missing from the files stay; icons and cover are left alone).
- GET /courses/{slug}/ids gives the lesson and lab ids by key, the course
  status, and per lesson whether it already has its English video, a Hindi
  track and a live pipeline claim (the renderer sync, P10-13).
- GET /courses lists the courses that have keyed lessons.
"""

import asyncio
import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Path, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limit import rate_limit
from app.database import get_db
from app.models.course import Course, Lesson, LessonVideoTrack, Section, SectionLesson
from app.models.course_studio import VideoPipelineLesson
from app.models.lab import CourseLabAttachment, Lab, LabVideoTrack
from app.schemas.content_library import CourseIds, ImportIn, ImportOut, LabVideoState, LessonVideoState, LibraryCourse
from app.scripts import import_course_outline as importer
from app.scripts import update_azure_foundation as azure
from app.services import storage
from app.services import video_pipeline as vp
from app.services.error_log import record_error
from app.services.service_tokens import require_content_token

log = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/content-library",
    tags=["content-library"],
    # The rate limit runs before the token check, so guessing tokens is limited too.
    dependencies=[Depends(rate_limit("content-library", 600, 3600)), Depends(require_content_token)],
)

Slug = Path(min_length=1, max_length=255, pattern=r"^[a-z0-9][a-z0-9-]*$")

# One import at a time in this process; import_outline also takes a Postgres advisory lock per course, which covers
# the admin script and any other worker. Cloudflare answers 524 after 100 s while a long real import goes on and
# commits, so callers must not read a 524 as "nothing happened".
_import_lock = asyncio.Lock()


@router.post(
    "/courses/{slug}/import",
    response_model=ImportOut,
    dependencies=[Depends(rate_limit("content-library-import", 120, 3600))],
    responses={
        409: {"description": "Refused: nothing changed (draft or archived course, published course with replace, "
                             "learner records)"},
        422: {"description": "The bundle has problems: nothing changed"},
    },
)
async def import_course(request: Request, payload: ImportIn, slug: str = Slug) -> ImportOut | JSONResponse:
    if payload.clear_progress and not payload.replace:
        raise HTTPException(status_code=422, detail="clear_progress only works with replace")
    if payload.rebuild_published and not payload.replace:
        raise HTTPException(status_code=422, detail="rebuild_published only works with replace")
    if slug == azure.SLUG:
        return await _import_azure(request, payload)
    bundle = payload.bundle
    try:
        problems = importer.check_bundle(bundle, slug)  # also checks that the bundle's slug is the one in the path
    except (AttributeError, KeyError, TypeError, ValueError) as e:  # a wrong shape (a list where an object goes...)
        problems = [f"the bundle is not in the importer's format ({type(e).__name__})"]
    if problems:
        return JSONResponse(
            status_code=422,
            content={"detail": {"message": "The bundle has problems; nothing changed.", "problems": problems}},
        )
    lines: list[str] = []
    async with _import_lock:
        try:
            result = await importer.import_outline(
                slug, bundle=bundle, replace=payload.replace, clear_progress=payload.clear_progress,
                rebuild_published=payload.rebuild_published,
                dry_run=payload.dry_run, log=lambda line: lines.append(str(line)), library_only=True,
            )
        except importer.ImportRefused as e:
            return JSONResponse(status_code=409, content={"detail": {"message": str(e), "log": lines}})
        except importer.BundleError as e:
            return JSONResponse(status_code=422, content={"detail": {"message": str(e), "problems": [str(e)], "log": lines}})
        except Exception as e:
            log.exception("content library import of %s failed", slug)
            if not payload.dry_run:  # a dry run changes nothing, the error log and its alert email included
                await record_error(e, source="content-library", method="POST", path=request.url.path,
                                   route="/api/content-library/courses/{slug}/import")
            return JSONResponse(
                status_code=500,
                content={"detail": {"message": f"The import failed ({type(e).__name__}); nothing changed.", "log": lines}},
            )
    return ImportOut(
        ok=True, dry_run=payload.dry_run, created=result["created"], stats=result["stats"], log=lines,
        mapping=result["mapping"],
    )


AZURE_FILES = ("page.json", "labs.json", "quizzes.json")


async def _import_azure(request: Request, payload: ImportIn) -> ImportOut | JSONResponse:
    files = payload.bundle
    if payload.replace:
        return JSONResponse(status_code=409, content={"detail": {
            "message": f"{azure.SLUG} is updated in place only: replace is refused (nothing changed).", "log": []}})
    if set(files) != set(AZURE_FILES):
        problems = [f"expected exactly the files {', '.join(AZURE_FILES)} (wm-content build-azure)"]
    else:
        problems = azure.check(files["page.json"], files["quizzes.json"], files["labs.json"])
    if problems:
        return JSONResponse(
            status_code=422,
            content={"detail": {"message": "The bundle has problems; nothing changed.", "problems": problems}},
        )
    lines: list[str] = []
    async with _import_lock:
        try:
            result = await azure.update_azure(
                files["page.json"], files["quizzes.json"], files["labs.json"], dry_run=payload.dry_run,
                delete_missing=False, media=False, library_only=True, log=lambda line: lines.append(str(line)),
            )
        except azure.Refused as e:
            return JSONResponse(status_code=409, content={"detail": {"message": str(e), "log": lines}})
        except Exception as e:
            log.exception("content library import of %s failed", azure.SLUG)
            if not payload.dry_run:
                await record_error(e, source="content-library", method="POST", path=request.url.path,
                                   route="/api/content-library/courses/{slug}/import")
            return JSONResponse(
                status_code=500,
                content={"detail": {"message": f"The import failed ({type(e).__name__}); nothing changed.", "log": lines}},
            )
    return ImportOut(ok=True, dry_run=payload.dry_run, created=False, stats=result["stats"], log=lines, mapping={})


@router.get("/courses/{slug}/ids", response_model=CourseIds)
async def course_ids(slug: str = Slug, db: AsyncSession = Depends(get_db)) -> CourseIds:
    course = (await db.execute(select(Course.id, Course.status).where(Course.slug == slug))).first()
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    course_id = course.id
    lessons = (
        await db.execute(
            select(Lesson.key, Lesson.id, Lesson.video_url)
            .join(SectionLesson, SectionLesson.lesson_id == Lesson.id)
            .join(Section, Section.id == SectionLesson.section_id)
            .where(Section.course_id == course_id, Lesson.key.is_not(None))
            .order_by(Section.order, SectionLesson.order)
        )
    ).all()
    labs = await db.execute(
        select(Lab.key, Lab.id, Lab.video_url)
        .join(CourseLabAttachment, CourseLabAttachment.lab_id == Lab.id)
        .where(CourseLabAttachment.course_id == course_id, Lab.key.is_not(None))
        .order_by(CourseLabAttachment.order)
    )
    ids = [row.id for row in lessons]
    hindi: set = set()
    claimed: set = set()
    if ids:
        hindi = set(
            await db.scalars(
                select(LessonVideoTrack.lesson_id).where(
                    LessonVideoTrack.lesson_id.in_(ids),
                    LessonVideoTrack.lang == "hi",
                    func.trim(func.coalesce(LessonVideoTrack.video_url, "")) != "",
                )
            )
        )
        now = datetime.now(timezone.utc)
        claimed = {
            row.lesson_id
            for row in await db.scalars(select(VideoPipelineLesson).where(VideoPipelineLesson.lesson_id.in_(ids)))
            if vp.live_claim(row, now)
        }
    videos = {
        row.key: LessonVideoState(
            video=bool((row.video_url or "").strip()),
            pipeline=storage.pipeline_video_blob(row.video_url, row.id) is not None,
            hi=row.id in hindi,
            claimed=row.id in claimed,
        )
        for row in lessons
    }
    lab_rows = labs.all()
    lab_hindi: set = set()
    if lab_rows:
        lab_hindi = set(
            await db.scalars(
                select(LabVideoTrack.lab_id).where(
                    LabVideoTrack.lab_id.in_([row.id for row in lab_rows]),
                    LabVideoTrack.lang == "hi",
                    func.trim(func.coalesce(LabVideoTrack.video_url, "")) != "",
                )
            )
        )
    return CourseIds(
        slug=slug,
        status=course.status.value,
        lessons={row.key: row.id for row in lessons},
        labs={row.key: row.id for row in lab_rows},
        videos=videos,
        lab_videos={
            row.key: LabVideoState(
                video=bool((row.video_url or "").strip()),
                pipeline=storage.pipeline_lab_video_blob(row.video_url, row.id) is not None,
                hi=row.id in lab_hindi,
            )
            for row in lab_rows
        },
    )


@router.get("/courses", response_model=list[LibraryCourse])
async def library_courses(db: AsyncSession = Depends(get_db)) -> list[LibraryCourse]:
    """Courses that have at least one keyed lesson (those the content library manages)."""
    sections = (
        select(Section.course_id, func.count().label("n")).group_by(Section.course_id).subquery()
    )
    lessons = (
        select(
            Section.course_id,
            func.count(SectionLesson.id).label("n"),
            func.count(Lesson.key).label("keyed"),
        )
        .join(SectionLesson, SectionLesson.section_id == Section.id)
        .join(Lesson, Lesson.id == SectionLesson.lesson_id)
        .group_by(Section.course_id)
        .subquery()
    )
    labs = (
        select(CourseLabAttachment.course_id, func.count().label("n"))
        .group_by(CourseLabAttachment.course_id)
        .subquery()
    )
    rows = await db.execute(
        select(
            Course.slug, Course.title, Course.status,
            func.coalesce(sections.c.n, 0), lessons.c.n, lessons.c.keyed, func.coalesce(labs.c.n, 0),
        )
        .join(lessons, lessons.c.course_id == Course.id)
        .outerjoin(sections, sections.c.course_id == Course.id)
        .outerjoin(labs, labs.c.course_id == Course.id)
        .where(lessons.c.keyed > 0)
        .order_by(Course.slug)
    )
    return [
        LibraryCourse(slug=s, title=t, status=st.value, sections=ns, lessons=nl, keyed_lessons=nk, labs=nb)
        for s, t, st, ns, nl, nk, nb in rows.all()
    ]
