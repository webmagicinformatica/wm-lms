"""One course studio AI call: check the spend stops, call the connection with
the right deployment, log the tokens and rupees, add them to the job/item."""

from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.course_studio import AIUsageLog, CourseGenItem, CourseGenJob, CourseStudioSettings
from app.services import ai_providers
from app.services.ai_providers import AIProviderError, Completion
from app.services.course_studio.costs import call_cost, current_spend, estimate_tokens, over_cap_reason
from app.services.course_studio.settings import studio_provider

MAIN_TIMEOUT = 600  # seconds: a full script with reasoning can take minutes
LIGHT_TIMEOUT = 180


class BudgetPaused(Exception):
    """The call would cross a spend stop; the job pauses (never fails)."""

    def __init__(self, reason: str):
        super().__init__(reason)
        self.reason = reason


@dataclass
class CallSpec:
    purpose: str  # "outline", "script", "review_fix", ...
    tier: str  # "main" | "light"
    max_tokens: int
    reasoning_effort: str | None = None
    json_mode: bool = True


async def studio_call(
    db: AsyncSession,
    s: CourseStudioSettings,
    spec: CallSpec,
    system: str,
    user: str,
    *,
    job_id: UUID | None,
    item_id: UUID | None,
) -> Completion:
    """Raises BudgetPaused before spending over a stop, AIProviderError for
    provider failures. Commits the usage row (and anything else pending in
    the session) as soon as the call returns, so spend is never lost."""
    model = s.main_model if spec.tier == "main" else s.light_model
    estimate = call_cost(s, model, estimate_tokens(system) + estimate_tokens(user), 0, spec.max_tokens)
    spend = await current_spend(db, s, datetime.now(timezone.utc))
    reason = over_cap_reason(s, spend, estimate)
    if reason:
        raise BudgetPaused(reason)
    cfg = await studio_provider(db, s)
    if cfg is None:
        raise AIProviderError("No AI connection: add one in Admin → AI Models or pick one in Course studio settings.")
    # No transaction (or row locks) held open while the model thinks for minutes.
    await db.commit()
    try:
        result = await ai_providers.complete_with(
            cfg,
            system,
            user,
            max_tokens=spec.max_tokens,
            model=model,
            timeout=MAIN_TIMEOUT if spec.tier == "main" else LIGHT_TIMEOUT,
            reasoning_effort=spec.reasoning_effort if spec.tier == "main" else None,
            json_mode=spec.json_mode,
            max_retries=0,  # the worker retries the step itself; SDK retries would be unlogged spend
        )
    except AIProviderError as exc:
        if exc.maybe_billed:
            # The provider may have charged for it: count the worst case, so
            # the spending stop errs on the safe side.
            await log_usage(
                db, s, purpose=f"{spec.purpose} (no reply)"[:40], model=model,
                input_tokens=estimate_tokens(system) + estimate_tokens(user), cached_tokens=0,
                output_tokens=spec.max_tokens, job_id=job_id, item_id=item_id,
            )
        raise
    await log_usage(
        db, s, purpose=spec.purpose, model=model, input_tokens=result.input_tokens or 0,
        cached_tokens=result.cached_tokens or 0, output_tokens=result.output_tokens or 0,
        job_id=job_id, item_id=item_id,
    )
    if result.stop == "max_tokens":
        raise AIProviderError("The AI reply was cut off (too long). It will be tried again.")
    if result.stop == "refusal":
        raise AIProviderError("The AI provider refused or filtered this request.")
    return result


async def log_usage(
    db: AsyncSession,
    s: CourseStudioSettings,
    *,
    purpose: str,
    model: str,
    input_tokens: int,
    cached_tokens: int,
    output_tokens: int,
    job_id: UUID | None,
    item_id: UUID | None,
) -> Decimal:
    cost = call_cost(s, model, input_tokens, cached_tokens, output_tokens)
    db.add(
        AIUsageLog(
            purpose=purpose, model=model, input_tokens=input_tokens, cached_tokens=cached_tokens,
            output_tokens=output_tokens, cost_inr=cost, job_id=job_id, item_id=item_id,
        )
    )
    totals = {
        "cost_inr": CourseGenJob.cost_inr + cost,
        "input_tokens": CourseGenJob.input_tokens + input_tokens,
        "cached_tokens": CourseGenJob.cached_tokens + cached_tokens,
        "output_tokens": CourseGenJob.output_tokens + output_tokens,
    }
    # SQL increments, so a concurrent admin edit of the job row isn't
    # overwritten (and the job object in this session isn't marked dirty).
    if job_id is not None:
        await db.execute(
            update(CourseGenJob).where(CourseGenJob.id == job_id).values(**totals)
            .execution_options(synchronize_session=False)
        )
    if item_id is not None:
        await db.execute(
            update(CourseGenItem).where(CourseGenItem.id == item_id).values(
                cost_inr=CourseGenItem.cost_inr + cost,
                input_tokens=CourseGenItem.input_tokens + input_tokens,
                cached_tokens=CourseGenItem.cached_tokens + cached_tokens,
                output_tokens=CourseGenItem.output_tokens + output_tokens,
            ).execution_options(synchronize_session=False)
        )
    await db.commit()
    return cost
