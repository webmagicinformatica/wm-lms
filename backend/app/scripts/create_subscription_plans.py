"""One-off: create the Razorpay Plans backing the Standard/Premium monthly
subscription tiers. Razorpay has no "create if not exists" for plans, so
this prints the resulting plan ids for you to paste into `.env` as
RAZORPAY_STANDARD_PLAN_ID / RAZORPAY_PREMIUM_PLAN_ID -- running it twice
will create duplicate plans on Razorpay's side.

Usage: docker compose exec backend python -m app.scripts.create_subscription_plans
"""

from app.services.razorpay_client import create_plan

PLANS = [
    ("RAZORPAY_STANDARD_PLAN_ID", "Standard", 800_00),
    ("RAZORPAY_PREMIUM_PLAN_ID", "Premium", 1200_00),
]


def main() -> None:
    for env_var, name, amount_paise in PLANS:
        plan = create_plan(amount_paise, "INR", f"WebMagic Informatica — {name} (Monthly)")
        print(f"{env_var}={plan['id']}")


if __name__ == "__main__":
    main()
