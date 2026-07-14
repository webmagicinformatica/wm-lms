import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Enum, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.subscription import SubscriptionPlan

if TYPE_CHECKING:
    from app.models.course import Course
    from app.models.classroom import Classroom


class CartItem(Base):
    __tablename__ = "cart_items"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), index=True)
    # Exactly one of course_id / classroom_id / plan is set (enforced at the
    # schema layer), same convention as Order. A `plan` item is a monthly
    # subscription (Standard/Premium -- Trial is free/instant and never goes
    # through the cart, see app/api/routes/subscriptions.py's /trial route).
    # A cart can hold course/classroom items OR a single plan item, never
    # both -- Razorpay Orders (one-time) and Subscriptions (recurring
    # mandate) are separate primitives that can't share one checkout.
    course_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("courses.id"), nullable=True)
    classroom_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("classrooms.id"), nullable=True)
    classroom_batch_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("classroom_batches.id"), nullable=True
    )
    plan: Mapped[SubscriptionPlan | None] = mapped_column(
        Enum(SubscriptionPlan, name="subscription_plan"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    course: Mapped["Course | None"] = relationship()
    classroom: Mapped["Classroom | None"] = relationship()
