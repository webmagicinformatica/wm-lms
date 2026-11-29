"""Referrals: every student gets a share link (/?ref=CODE). Sign-ups that
arrive with a code record who referred them; every REFERRALS_PER_CREDIT
referred sign-ups (with a mobile number on file, i.e. real accounts past
the phone gate) earn one credit. A credit unlocks one certification's
full mock exams for good (POST /api/mock-tests/{pack_id}/redeem-credit),
also while Premium is on; the AI tutor and study plan stay Premium-only.
What a credit should earn under Premium is an open owner question."""

import secrets

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.order import Order, OrderStatus
from app.models.user import User

REFERRALS_PER_CREDIT = 2
ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"


async def ensure_referral_code(db: AsyncSession, user: User) -> str:
    if user.referral_code:
        return user.referral_code
    while True:
        code = "".join(secrets.choice(ALPHABET) for _ in range(7))
        if await db.scalar(select(User.id).where(User.referral_code == code)) is None:
            break
    user.referral_code = code
    await db.commit()
    return code


async def referrer_for(db: AsyncSession, code: str | None, new_email: str) -> User | None:
    if not code:
        return None
    referrer = await db.scalar(select(User).where(User.referral_code == code.strip().lower()[:16]))
    if referrer is None or referrer.email.lower() == new_email.lower():
        return None
    return referrer


async def referral_stats(db: AsyncSession, user: User) -> dict:
    signups = await db.scalar(select(func.count(User.id)).where(User.referred_by_id == user.id)) or 0
    qualified = (
        await db.scalar(
            select(func.count(User.id)).where(User.referred_by_id == user.id, User.phone_number.is_not(None))
        )
        or 0
    )
    used = (
        await db.scalar(
            select(func.count(Order.id)).where(
                Order.user_id == user.id, Order.referral_credit.is_(True), Order.status == OrderStatus.PAID
            )
        )
        or 0
    )
    earned = qualified // REFERRALS_PER_CREDIT
    return {
        "signups": signups,
        "qualified": qualified,
        "credits_earned": earned,
        "credits_used": used,
        "credits_available": max(0, earned - used),
        "next_credit_in": REFERRALS_PER_CREDIT - (qualified % REFERRALS_PER_CREDIT),
        "per_credit": REFERRALS_PER_CREDIT,
    }
