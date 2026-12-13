"""Admin > Learning > Paths & Certifications: AI proposals (Phase 8c,
docs/course-studio.md "Paths and certifications (8c)"). Build a path or
certification from a goal, improve an existing one, map a certification's
exam domains. The studio worker writes the proposals; these routes queue,
show, apply and discard them, and start course jobs for missing courses."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.path_ai import AIPathProposal
from app.models.user import Role, User
from app.schemas.path_ai import (
    ApplyIn,
    ApplyOut,
    MissingJobOut,
    ProposalCreate,
    ProposalOut,
)
from app.services.course_studio.paths import (
    PathAIError,
    apply_proposal,
    discard_proposal,
    load_target,
    start_missing_course,
)
from app.services.course_studio.settings import get_studio_settings

router = APIRouter(prefix="/api/admin/course-studio/paths", tags=["course-studio"])
Admin = Depends(require_role(Role.ADMIN))


def _out(p: AIPathProposal) -> ProposalOut:
    return ProposalOut(
        id=p.id, kind=p.kind, action=p.action, target_id=p.target_id, goal=p.goal, status=p.status,
        error=p.error, cost_inr=float(p.cost_inr or 0), created_at=p.created_at, proposal=p.proposal,
    )


def _http(exc: PathAIError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=exc.detail)


async def _require_enabled(db: AsyncSession) -> None:
    if not (await get_studio_settings(db)).enabled:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The AI course studio is switched off (Settings → AI course studio).",
        )


async def _proposal(db: AsyncSession, proposal_id: UUID, *, lock: bool = False) -> AIPathProposal:
    """The proposal; with lock=True its row stays locked until the commit, so
    two clicks can't both apply it (or start the same course twice)."""
    if lock:
        p = await db.scalar(
            select(AIPathProposal)
            .where(AIPathProposal.id == proposal_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
    else:
        p = await db.get(AIPathProposal, proposal_id)
    if p is None:
        raise HTTPException(status_code=404, detail="Proposal not found")
    return p


@router.post("/proposals", response_model=ProposalOut, status_code=201)
async def create_proposal(payload: ProposalCreate, admin: User = Admin, db: AsyncSession = Depends(get_db)) -> ProposalOut:
    await _require_enabled(db)
    if payload.action == "build":
        if not payload.goal or len(payload.goal) < 3:
            raise HTTPException(status_code=422, detail="Describe the goal in at least 3 characters.")
        target_id = None
    else:
        if payload.action == "domains" and payload.kind != "certification":
            raise HTTPException(status_code=422, detail="Exam domains can only be mapped for a certification.")
        if payload.target_id is None:
            raise HTTPException(status_code=422, detail="Choose the learning path or certification.")
        if await load_target(db, payload.kind, payload.target_id) is None:
            label = "Certification" if payload.kind == "certification" else "Learning path"
            raise HTTPException(status_code=404, detail=f"{label} not found")
        target_id = payload.target_id
    p = AIPathProposal(
        kind=payload.kind, action=payload.action, target_id=target_id, goal=payload.goal,
        audience=payload.audience, level=payload.level, status="queued", created_by=admin.id,
    )
    db.add(p)
    await db.commit()
    await db.refresh(p)
    return _out(p)


@router.get("/proposals", response_model=list[ProposalOut])
async def list_proposals(
    target_id: UUID | None = None, kind: str | None = None, action: str | None = None,
    _: User = Admin, db: AsyncSession = Depends(get_db),
) -> list[ProposalOut]:
    query = select(AIPathProposal).order_by(AIPathProposal.created_at.desc()).limit(20)
    if action:
        query = query.where(AIPathProposal.action == action)
    if target_id is not None:
        query = query.where(AIPathProposal.target_id == target_id)
    if kind:
        query = query.where(AIPathProposal.kind == kind)
    return [_out(p) for p in await db.scalars(query)]


@router.get("/proposals/{proposal_id}", response_model=ProposalOut)
async def get_proposal(proposal_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> ProposalOut:
    return _out(await _proposal(db, proposal_id))


@router.post("/proposals/{proposal_id}/apply", response_model=ApplyOut)
async def apply(
    proposal_id: UUID, payload: ApplyIn | None = None, _: User = Admin, db: AsyncSession = Depends(get_db)
) -> ApplyOut:
    payload = payload or ApplyIn()
    p = await _proposal(db, proposal_id, lock=True)
    try:
        edits = payload.copy_.model_dump(exclude_unset=True) if payload.copy_ else None
        target_id = await apply_proposal(
            db, p, keep=payload.keep, order=payload.order, course_ids=payload.course_ids, edits=edits
        )
    except PathAIError as exc:
        await db.rollback()
        raise _http(exc) from exc
    return ApplyOut(kind=p.kind, target_id=target_id)


@router.post("/proposals/{proposal_id}/discard", response_model=ProposalOut)
async def discard(proposal_id: UUID, _: User = Admin, db: AsyncSession = Depends(get_db)) -> ProposalOut:
    p = await _proposal(db, proposal_id, lock=True)
    try:
        await discard_proposal(db, p)
    except PathAIError as exc:
        await db.rollback()
        raise _http(exc) from exc
    await db.refresh(p)
    return _out(p)


@router.post("/proposals/{proposal_id}/missing/{index}/course", response_model=MissingJobOut)
async def create_missing_course(
    proposal_id: UUID, index: int, admin: User = Admin, db: AsyncSession = Depends(get_db)
) -> MissingJobOut:
    await _require_enabled(db)
    p = await _proposal(db, proposal_id, lock=True)
    try:
        job_id = await start_missing_course(db, p, index, admin)
    except PathAIError as exc:
        await db.rollback()
        raise _http(exc) from exc
    return MissingJobOut(job_id=job_id)
