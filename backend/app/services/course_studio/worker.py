"""The course studio worker: a loop in the app process (started in app.main)
that runs ONE unit of work at a time, oldest job first:

1. the outline of a job in "outlining", else
2. the next step of the next queued item (in outline order) of the oldest
   "building" job.

State is saved after every step, so a restart or deploy loses at most the
step that was running (items left "running" are queued again on startup).
Only one process runs the studio at a time: the loop holds a Postgres
advisory lock while it works, so extra API workers simply wait.
A spend stop pauses the job; it carries on by itself once the day or billing
period has room again, or when the admin presses Resume."""

import asyncio
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import exists, select, text, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import AsyncSessionLocal, engine
from app.models.course_studio import CourseGenItem, CourseGenJob, CourseStudioSettings
from app.services.ai_providers import AIProviderError
from app.services.course_studio import paths, render
from app.services.course_studio.costs import current_spend, largest_step_estimate, over_cap_reason
from app.services.course_studio.engine import BudgetPaused
from app.services.course_studio.outputs import StepError
from app.services.course_studio.pipeline import (
    DONE_STEP,
    MAX_ATTEMPTS,
    STEP_FUNCS,
    _err,
    item_context,
    next_step,
    run_outline,
    steps_for,
)
from app.services.course_studio.settings import get_studio_settings
from app.services.error_log import record_error

logger = logging.getLogger(__name__)

TICK_SECONDS = 5
RESUME_AFTER_SECONDS = 60
# Any fixed number, unique in this app: the studio worker's advisory lock.
STUDIO_LOCK_KEY = 784_120_331


async def reset_interrupted() -> int:
    """Single process: anything "running" at startup was cut off."""
    async with AsyncSessionLocal() as db:
        res = await db.execute(
            update(CourseGenItem).where(CourseGenItem.status == "running").values(status="queued")
        )
        await db.commit()
        return res.rowcount or 0


async def pause_job(db: AsyncSession, job: CourseGenJob, reason: str, kind: str) -> None:
    await db.refresh(job)
    if job.status in ("outlining", "building"):
        job.resume_status = job.status
        job.status = "paused"
        job.pause_reason = reason[:300]
        job.pause_kind = kind
    await db.commit()


async def auto_resume(db: AsyncSession, s: CourseStudioSettings) -> int:
    """Jobs paused by a spend stop go on once both stops have room for the
    largest step again (a new IST day / billing period, or raised caps)."""
    # Checked at most once a minute per job, so a job that is paused again by
    # its next step doesn't flip between paused and building every tick.
    settled = datetime.now(timezone.utc) - timedelta(seconds=RESUME_AFTER_SECONDS)
    paused = list(
        await db.scalars(
            select(CourseGenJob).where(
                CourseGenJob.status == "paused", CourseGenJob.pause_kind == "limit", CourseGenJob.updated_at < settled
            )
        )
    )
    if not paused:
        return 0
    spend = await current_spend(db, s, datetime.now(timezone.utc))
    if over_cap_reason(s, spend, largest_step_estimate(s, 32000)):
        return 0
    for job in paused:
        job.status = job.resume_status or ("building" if job.approved_at else "outlining")
        job.pause_reason = job.pause_kind = job.resume_status = None
    await db.commit()
    return len(paused)


async def sweep(db: AsyncSession) -> None:
    """Housekeeping before each unit of work. This loop is the only one
    running (advisory lock) and runs one step at a time, so an item still
    "running" here was left by a failure and goes back to the queue. Renders
    that never reported back after the workflow's timeout are marked failed."""
    await db.execute(
        update(CourseGenItem)
        .where(CourseGenItem.status == "running")
        .values(status="queued")
        .execution_options(synchronize_session=False)
    )
    cutoff = datetime.now(timezone.utc) - render.RENDER_STALE_AFTER
    await db.execute(
        update(CourseGenItem)
        .where(CourseGenItem.render_status.in_(render.IN_FLIGHT), CourseGenItem.render_started_at < cutoff)
        .values(
            render_status="failed",
            render_error="The renderer never reported back. Check the GitHub Actions run, then render again.",
        )
        .execution_options(synchronize_session=False)
    )
    # A job finished just as new work was queued in it (an editor action
    # racing finish_jobs) goes back to building.
    await db.execute(
        update(CourseGenJob)
        .where(
            CourseGenJob.status == "done",
            exists().where(CourseGenItem.job_id == CourseGenJob.id, CourseGenItem.status == "queued"),
        )
        .values(status="building")
        .execution_options(synchronize_session=False)
    )
    await db.commit()


async def finish_jobs(db: AsyncSession) -> None:
    """Building jobs with nothing queued or running are done (failed items
    are counted on the job; the admin can retry them)."""
    pending = exists().where(
        CourseGenItem.job_id == CourseGenJob.id, CourseGenItem.status.in_(("queued", "running"))
    )
    await db.execute(
        update(CourseGenJob)
        .where(CourseGenJob.status == "building", ~pending)
        .values(status="done")
        .execution_options(synchronize_session=False)
    )
    await db.commit()


async def _outline_unit(db: AsyncSession, s: CourseStudioSettings, job: CourseGenJob) -> None:
    try:
        await run_outline(db, s, job)
    except BudgetPaused as exc:
        await db.rollback()
        await pause_job(db, job, exc.reason, "limit")
    except (AIProviderError, StepError) as exc:
        await db.rollback()
        await _outline_failed(db, job, _err(exc))
    except Exception as exc:
        logger.exception("course studio outline failed")
        await record_error(exc, source="course_studio")
        await db.rollback()
        await _outline_failed(db, job, "Unexpected error while writing the outline (see Admin → Errors).")


async def _outline_failed(db: AsyncSession, job: CourseGenJob, error: str) -> None:
    await db.refresh(job)
    if job.status != "outlining":
        return
    job.attempts += 1
    job.error = error
    if job.attempts >= MAX_ATTEMPTS:
        job.status = "failed"
    await db.commit()


async def _item_unit(db: AsyncSession, s: CourseStudioSettings, job: CourseGenJob, item: CourseGenItem) -> None:
    item.status = "running"
    await db.commit()
    # What this unit was started for; if an admin changes it while the AI
    # call runs, the result belongs to old work and is thrown away.
    step, mode, job_id = item.step, item.mode, item.job_id
    if step not in steps_for(item.kind, mode):
        item.status = "failed"
        item.attempts = MAX_ATTEMPTS
        item.error = f"This item is at a step ({step}) that doesn't belong to its {mode} work. Start it again."
        await db.commit()
        return
    try:
        ctx = await item_context(db, s, job, item)
        await STEP_FUNCS[step](ctx)
        now = (
            await db.execute(
                select(CourseGenItem.step, CourseGenItem.mode, CourseGenItem.job_id)
                .where(CourseGenItem.id == item.id)
                .with_for_update()
            )
        ).first()
        if now is None or tuple(now) != (step, mode, job_id):
            await db.rollback()
            return
        item.step = next_step(item.kind, step, mode)
        item.status = "done" if item.step == DONE_STEP else "queued"
        item.attempts = 0
        item.error = None
        if item.step == DONE_STEP:
            item.feedback = None
        await db.commit()
    except BudgetPaused as exc:
        await db.rollback()
        await db.refresh(item)
        item.status = "queued"
        await db.commit()
        await pause_job(db, job, exc.reason, "limit")
    except Exception as exc:
        expected = isinstance(exc, (AIProviderError, StepError))
        if not expected:
            logger.exception("course studio step %s failed", step)
            await record_error(exc, source="course_studio", path=f"step:{step}")
        await db.rollback()
        await db.refresh(item)
        if (item.step, item.mode, item.job_id) != (step, mode, job_id):
            return  # changed meanwhile: this failure is about old work
        item.attempts += 1
        item.error = _err(exc) if expected else f"Unexpected error in step {step} (see Admin → Errors)."
        item.status = "failed" if item.attempts >= MAX_ATTEMPTS else "queued"
        await db.commit()


async def run_once() -> bool:
    """Runs one unit of work. True if something ran (so the loop can go on
    straight away)."""
    async with AsyncSessionLocal() as db:
        s = await get_studio_settings(db)
        if not s.enabled:
            return False
        await sweep(db)
        await auto_resume(db, s)
        await finish_jobs(db)
        job = await db.scalar(
            select(CourseGenJob).where(CourseGenJob.status == "outlining").order_by(CourseGenJob.created_at).limit(1)
        )
        if job is not None:
            await _outline_unit(db, s, job)
            return True
        # Phase 8c: one queued learning path / certification proposal.
        if await paths.run_next_proposal(db, s):
            return True
        row = (
            await db.execute(
                select(CourseGenJob, CourseGenItem)
                .join(CourseGenItem, CourseGenItem.job_id == CourseGenJob.id)
                .where(CourseGenJob.status == "building", CourseGenItem.status == "queued")
                .order_by(CourseGenJob.created_at, CourseGenItem.section_index, CourseGenItem.position)
                .limit(1)
            )
        ).first()
        if row is None:
            return False
        await _item_unit(db, s, row[0], row[1])
        await finish_jobs(db)
        return True


async def course_studio_loop() -> None:
    """Runs forever. Holds the advisory lock on its own connection while it
    works; a process that can't get it checks again every tick."""
    while True:
        try:
            async with engine.connect() as lock_conn:
                got = await lock_conn.scalar(text("SELECT pg_try_advisory_lock(:k)"), {"k": STUDIO_LOCK_KEY})
                await lock_conn.commit()
                if got:
                    try:
                        await _work_while_locked(lock_conn)
                    finally:
                        await lock_conn.execute(text("SELECT pg_advisory_unlock(:k)"), {"k": STUDIO_LOCK_KEY})
                        await lock_conn.commit()
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.exception("course studio: lock connection failed, will retry")
            await record_error(exc, source="course_studio")
        await asyncio.sleep(TICK_SECONDS)


async def _work_while_locked(lock_conn) -> None:
    """The worker proper. Before each unit it checks the lock's connection is
    still alive (a database restart drops the lock with it); if not, it
    returns so the lock is taken again. Also returns after a long idle spell."""
    try:
        n = await reset_interrupted()
        if n:
            logger.info("course studio: re-queued %s interrupted item(s)", n)
    except Exception as exc:
        logger.exception("course studio: could not reset interrupted items")
        await record_error(exc, source="course_studio")
    idle = 0
    while idle < 120:  # ~10 minutes with nothing to do
        await lock_conn.scalar(text("SELECT 1"))  # raises if the lock's connection is gone
        await lock_conn.commit()
        busy = False
        try:
            busy = await run_once()
        except Exception as exc:
            logger.exception("course studio worker failed, will retry")
            await record_error(exc, source="course_studio")
        idle = 0 if busy else idle + 1
        # Straight on to the next step while there is work; otherwise idle.
        await asyncio.sleep(0.5 if busy else TICK_SECONDS)
