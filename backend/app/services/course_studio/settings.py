"""The course studio settings row and the AI connection it uses."""

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.ai_provider import AIProvider
from app.models.course_studio import DEFAULT_PRICES, CourseStudioSettings
from app.services.ai_providers import ProviderConfig, active_provider, config_from_row


async def get_studio_settings(db: AsyncSession) -> CourseStudioSettings:
    """The one settings row (id 1), created with defaults on first use."""
    row = await db.get(CourseStudioSettings, 1)
    if row is None:
        row = CourseStudioSettings(id=1, prices=dict(DEFAULT_PRICES))
        db.add(row)
        await db.commit()
        await db.refresh(row)
    return row


async def studio_provider_row(db: AsyncSession, s: CourseStudioSettings) -> AIProvider | None:
    if s.provider_id:
        return await db.get(AIProvider, s.provider_id)
    return None


async def studio_provider(db: AsyncSession, s: CourseStudioSettings) -> ProviderConfig | None:
    """The chosen connection, else the one active in Admin > AI Models. The
    studio overrides only the model (Azure deployment) per call."""
    row = await studio_provider_row(db, s)
    if row is not None:
        return config_from_row(row)
    return await active_provider(db)
