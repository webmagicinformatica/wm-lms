"""Admin CSV downloads that don't sit naturally on their resource's router,
under their own `/api/admin/exports/` prefix. (The users CSV lives on
admin_users.py as `/api/admin/users/export.csv`, declared before
`/users/{user_id}` so it isn't shadowed.)
"""

import csv
import io
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.routes.lead_forms import _filter_lead_submissions
from app.core.csv_export import csv_cell
from app.core.deps import require_role
from app.database import get_db
from app.models.classroom import Classroom
from app.models.lead_form import LeadForm, LeadSubmission
from app.models.user import Role, User

router = APIRouter(prefix="/api/admin/exports", tags=["admin-exports"])

EXPORT_ROW_LIMIT = 50_000


def _csv_response(buffer: io.StringIO, filename: str) -> Response:
    return Response(
        content="﻿" + buffer.getvalue(),  # BOM so Excel reads UTF-8 names correctly
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/lead-submissions.csv")
async def export_lead_submissions_csv(
    lead_form_id: UUID | None = Query(default=None),
    classroom_id: UUID | None = Query(default=None),
    q: str | None = Query(default=None),
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    """Same filters as the admin lead-submissions table. Submissions are
    free-form JSON keyed by each form's field_key, so the columns are the
    union of the forms' fields (labelled, in form order), then any keys no
    current field defines."""
    query = (
        _filter_lead_submissions(select(LeadSubmission), lead_form_id, classroom_id, q)
        .options(selectinload(LeadSubmission.lead_form).selectinload(LeadForm.fields))
        .order_by(LeadSubmission.created_at.desc())
        .limit(EXPORT_ROW_LIMIT)
    )
    submissions = list(await db.scalars(query))

    classroom_ids = {s.classroom_id for s in submissions if s.classroom_id}
    classroom_titles: dict[UUID, str] = {}
    if classroom_ids:
        classroom_titles = dict(
            (await db.execute(select(Classroom.id, Classroom.title).where(Classroom.id.in_(classroom_ids)))).all()
        )

    columns: dict[str, str] = {}  # field_key -> header label, insertion-ordered
    for submission in submissions:
        for field in sorted(submission.lead_form.fields, key=lambda f: f.order):
            columns.setdefault(field.field_key, field.label)
    for submission in submissions:
        for key in submission.data or {}:
            columns.setdefault(key, key)

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Form", "Classroom", *columns.values(), "Submitted at (UTC)"])
    for submission in submissions:
        data = submission.data or {}
        writer.writerow(
            [
                csv_cell(submission.lead_form.name),
                csv_cell(classroom_titles.get(submission.classroom_id, "") if submission.classroom_id else ""),
                *(csv_cell(data.get(key, "")) for key in columns),
                submission.created_at.strftime("%Y-%m-%d %H:%M"),
            ]
        )
    return _csv_response(buffer, "lead-submissions.csv")
