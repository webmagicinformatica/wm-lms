from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.subscription_plan import SubscriptionPlanDefinition
from app.schemas.subscription_plan import SubscriptionPlanDefinitionRead

router = APIRouter(prefix="/api", tags=["subscription-plans"])


@router.get("/subscription-plans", response_model=list[SubscriptionPlanDefinitionRead])
async def list_public_plan_definitions(
    db: AsyncSession = Depends(get_db),
) -> list[SubscriptionPlanDefinition]:
    return list(
        await db.scalars(select(SubscriptionPlanDefinition).order_by(SubscriptionPlanDefinition.plan))
    )
