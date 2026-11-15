from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import String, cast, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import require_role
from app.core.like import LIKE_ESCAPE, contains_pattern
from app.core.rate_limit import rate_limit
from app.database import get_db
from app.models.classroom import Classroom
from app.models.lead_form import LeadFieldType, LeadForm, LeadFormField, LeadSubmission
from app.models.user import Role, User
from app.schemas.lead_form import (
    LeadFormCreate,
    LeadFormPage,
    LeadFormRead,
    LeadFormUpdate,
    LeadSubmissionCreate,
    LeadSubmissionPage,
    LeadSubmissionRead,
)
from app.services.google_contacts import sync_google_contact

router = APIRouter(prefix="/api", tags=["lead-forms"])

DETAIL_OPTIONS = (selectinload(LeadForm.fields),)


def _extract_contact_fields(
    fields: list[LeadFormField], data: dict[str, str]
) -> tuple[str, str | None, str | None]:
    """Lead form fields are admin-defined and only typed as
    TEXT/EMAIL/PHONE/... -- there's no dedicated "this is the name field"
    type, so name is guessed from the first TEXT field whose label mentions
    "name", falling back to the first TEXT field at all."""
    email = next((data.get(f.field_key) for f in fields if f.field_type == LeadFieldType.EMAIL), None)
    phone = next((data.get(f.field_key) for f in fields if f.field_type == LeadFieldType.PHONE), None)

    text_fields = [f for f in fields if f.field_type == LeadFieldType.TEXT]
    name_field = next((f for f in text_fields if "name" in f.label.lower()), None) or (
        text_fields[0] if text_fields else None
    )
    name = data.get(name_field.field_key, "") if name_field else ""

    return name, email or None, phone or None


async def _get_or_404(db: AsyncSession, lead_form_id: UUID) -> LeadForm:
    lead_form = await db.get(LeadForm, lead_form_id, options=DETAIL_OPTIONS)
    if lead_form is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead form not found")
    return lead_form


def _filter_lead_forms(query, q: str | None):
    if q:
        query = query.where(LeadForm.name.ilike(contains_pattern(q), escape=LIKE_ESCAPE))
    return query


@router.get("/admin/lead-forms", response_model=LeadFormPage)
async def list_lead_forms(
    q: str | None = Query(default=None, description="Search by form name"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> LeadFormPage:
    total = await db.scalar(_filter_lead_forms(select(func.count(LeadForm.id)), q)) or 0

    page_query = (
        _filter_lead_forms(select(LeadForm), q)
        .order_by(LeadForm.name)
        .options(*DETAIL_OPTIONS)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = list(await db.scalars(page_query))
    return LeadFormPage(items=items, total=total, page=page, page_size=page_size)


@router.post("/admin/lead-forms", response_model=LeadFormRead, status_code=status.HTTP_201_CREATED)
async def create_lead_form(
    payload: LeadFormCreate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> LeadForm:
    lead_form = LeadForm(
        name=payload.name,
        fields=[LeadFormField(**field.model_dump()) for field in payload.fields],
    )
    db.add(lead_form)
    await db.commit()
    await db.refresh(lead_form, attribute_names=["fields"])
    return lead_form


@router.get("/admin/lead-forms/{lead_form_id}", response_model=LeadFormRead)
async def get_lead_form(
    lead_form_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> LeadForm:
    return await _get_or_404(db, lead_form_id)


@router.patch("/admin/lead-forms/{lead_form_id}", response_model=LeadFormRead)
async def update_lead_form(
    lead_form_id: UUID,
    payload: LeadFormUpdate,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> LeadForm:
    lead_form = await _get_or_404(db, lead_form_id)
    updates = payload.model_dump(exclude_unset=True)
    fields = updates.pop("fields", None)
    for field, value in updates.items():
        setattr(lead_form, field, value)
    if fields is not None:
        lead_form.fields = [LeadFormField(**f) for f in fields]
    await db.commit()
    await db.refresh(lead_form, attribute_names=["fields"])
    return lead_form


@router.delete("/admin/lead-forms/{lead_form_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_lead_form(
    lead_form_id: UUID,
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> None:
    lead_form = await db.get(LeadForm, lead_form_id)
    if lead_form is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead form not found")

    attached = await db.scalar(
        select(Classroom.id).where(Classroom.lead_form_id == lead_form_id).limit(1)
    )
    if attached:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Detach this form from the classroom(s) using it before deleting it",
        )

    has_submissions = await db.scalar(
        select(LeadSubmission.id).where(LeadSubmission.lead_form_id == lead_form_id).limit(1)
    )
    if has_submissions:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete a form that already has submissions against it",
        )

    await db.delete(lead_form)
    await db.commit()


def _filter_lead_submissions(
    query, lead_form_id: UUID | None, classroom_id: UUID | None, q: str | None
):
    if lead_form_id is not None:
        query = query.where(LeadSubmission.lead_form_id == lead_form_id)
    if classroom_id is not None:
        query = query.where(LeadSubmission.classroom_id == classroom_id)
    if q:
        # `data` is a free-form JSON blob keyed by admin-defined field_key --
        # there's no fixed name/email/phone column to search, so cast to
        # text and search across every field's value at once.
        query = query.where(cast(LeadSubmission.data, String).ilike(contains_pattern(q), escape=LIKE_ESCAPE))
    return query


@router.get("/admin/lead-submissions", response_model=LeadSubmissionPage)
async def list_lead_submissions(
    lead_form_id: UUID | None = None,
    classroom_id: UUID | None = None,
    q: str | None = Query(default=None, description="Search across submitted field values"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    _: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> LeadSubmissionPage:
    total = await db.scalar(
        _filter_lead_submissions(
            select(func.count(LeadSubmission.id)), lead_form_id, classroom_id, q
        )
    ) or 0

    page_query = (
        _filter_lead_submissions(select(LeadSubmission), lead_form_id, classroom_id, q)
        .order_by(LeadSubmission.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = list(await db.scalars(page_query))
    return LeadSubmissionPage(items=items, total=total, page=page, page_size=page_size)


@router.post(
    "/public/lead-submissions",
    response_model=LeadSubmissionRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("lead_submission", 30, 3600))],
)
async def submit_lead(
    payload: LeadSubmissionCreate, db: AsyncSession = Depends(get_db)
) -> LeadSubmission:
    """Public. No auth required -- this is the classroom brochure/content
    download gate. Required-field enforcement happens here, server-side,
    never trusting the client to have enforced it."""
    lead_form = await db.get(LeadForm, payload.lead_form_id, options=DETAIL_OPTIONS)
    if lead_form is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead form not found")

    missing = [
        field.label
        for field in lead_form.fields
        if field.required and not payload.data.get(field.field_key, "").strip()
    ]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Missing required field(s): {', '.join(missing)}",
        )

    submission = LeadSubmission(
        lead_form_id=payload.lead_form_id,
        classroom_id=payload.classroom_id,
        data=payload.data,
    )
    db.add(submission)
    await db.commit()
    await db.refresh(submission)

    name, email, phone = _extract_contact_fields(lead_form.fields, payload.data)
    sync_google_contact("lead_capture", name, email, phone)

    return submission
