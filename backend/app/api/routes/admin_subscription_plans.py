from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_role
from app.database import get_db
from app.models.subscription import SubscriptionPlan
from app.models.subscription_plan import SubscriptionPlanDefinition
from app.models.user import Role, User
from app.schemas.subscription_plan import (
    SubscriptionPlanDefinitionAdminRead,
    SubscriptionPlanDefinitionUpdate,
)
from app.services.razorpay_client import create_plan as create_razorpay_plan

router = APIRouter(prefix="/api/admin/subscription-plans", tags=["admin-subscription-plans"])


async def _get_plan_definition_or_404(
    db: AsyncSession, plan: SubscriptionPlan
) -> SubscriptionPlanDefinition:
    plan_def = await db.scalar(
        select(SubscriptionPlanDefinition).where(SubscriptionPlanDefinition.plan == plan)
    )
    if plan_def is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")
    return plan_def


@router.get("", response_model=list[SubscriptionPlanDefinitionAdminRead])
async def list_plan_definitions(
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[SubscriptionPlanDefinition]:
    return list(
        await db.scalars(select(SubscriptionPlanDefinition).order_by(SubscriptionPlanDefinition.plan))
    )


@router.patch("/{plan}", response_model=SubscriptionPlanDefinitionAdminRead)
async def update_plan_definition(
    plan: SubscriptionPlan,
    payload: SubscriptionPlanDefinitionUpdate,
    _admin: User = Depends(require_role(Role.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> SubscriptionPlanDefinition:
    """Edits the Standard/Premium plan catalog (name, price, feature list).

    Razorpay Plan objects are immutable once created, so a price change
    creates a brand-new Razorpay Plan and swaps `razorpay_plan_id` to it --
    only future checkouts pick up the new price. Existing subscribers keep
    billing at whatever plan their own Razorpay subscription references;
    this never touches those.
    """
    plan_def = await _get_plan_definition_or_404(db, plan)
    updates = payload.model_dump(exclude_unset=True)

    new_price = updates.get("price")
    # Premium Career (PREMIUM) is sold as one-time passes, not a Razorpay
    # recurring plan, so its price changes need no Razorpay Plan.
    if plan != SubscriptionPlan.PREMIUM and new_price is not None and new_price != plan_def.price:
        new_name = updates.get("name", plan_def.name)
        razorpay_plan = create_razorpay_plan(
            int(new_price * 100),
            plan_def.currency,
            f"WebMagic Informatica — {new_name} (Monthly)",
        )
        updates["razorpay_plan_id"] = razorpay_plan["id"]

    for field, value in updates.items():
        setattr(plan_def, field, value)

    await db.commit()
    await db.refresh(plan_def)
    return plan_def
