from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.cart_checkout import CartCheckout
from app.models.cart_item import CartItem
from app.models.order import Order, OrderStatus
from app.services.enrollment import fulfill_order


async def fulfill_cart_checkout(db: AsyncSession, checkout: CartCheckout) -> None:
    """Marks every still-pending Order under this cart checkout PAID and
    enrolls the user in each. Mirrors app.services.enrollment.fulfill_order
    but for the N orders a multi-item cart checkout groups under one
    payment; called from both the verify endpoint and the payment webhook,
    same as the single-item flow."""
    orders = list(
        await db.scalars(
            select(Order).where(Order.cart_checkout_id == checkout.id, Order.status == OrderStatus.CREATED)
        )
    )
    for order in orders:
        order.status = OrderStatus.PAID
        order.paid_at = datetime.now(timezone.utc)
        await db.commit()
        await fulfill_order(db, order)

        # The cart item stays put through the pending phase (see
        # cart.py's _checkout_order_items) so it can be resumed or removed
        # while unpaid -- now that it's actually paid for, clear it out.
        cart_item = await db.scalar(
            select(CartItem).where(
                CartItem.user_id == order.user_id,
                CartItem.course_id == order.course_id,
                CartItem.classroom_id == order.classroom_id,
            )
        )
        if cart_item is not None:
            await db.delete(cart_item)
            await db.commit()

    checkout.status = OrderStatus.PAID
    checkout.paid_at = datetime.now(timezone.utc)
    await db.commit()
