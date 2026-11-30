# Test report: P7 Premium monthly auto-pay (P7-01..P7-06)

Date: 30 Nov 2026. Branch `wip/p7-autopay` from `d4954d7`. Servers: backend :8431 and frontend :4431 (`next dev`)
on a scratch copy of the local `lms` database (`lms_p7`, dropped afterwards). Razorpay was never called: no keys,
so `razorpay_client` is mocked in tests and dummy keys were used only to make auto-pay show for screenshots.

## What was built

- **P7-01** Razorpay monthly plan for auto-pay, created on the first sign-up and reused while the monthly price is
  unchanged (`subscription_plan_definitions.autopay_razorpay_plan_id` / `autopay_plan_amount`); a price change makes
  a new plan for new sign-ups only. Shown on Admin → Premium → Plan & prices.
- **P7-02** `POST /api/premium/autopay`, `POST /api/premium/autopay/verify`; `/premium` with three choices (auto-pay
  highlighted "Most popular · cancel anytime", 30-day pass, 1-year pass), Razorpay Checkout with `subscription_id`,
  copy on UPI AutoPay / card / e-mandate and Razorpay's pre-debit notice; logged-out visitors see the three prices.
- **P7-03** auto-pay events on `POST /api/subscriptions/webhook` (old-plan behaviour unchanged), idempotent by
  payment id (`premium_autopay_charges`, unique), paid-until math, failure / cancel handling.
- **P7-04** My Profile → Account & security → Premium Career card (auto-pay on · renews · amount, Cancel auto-pay
  with confirm; payment failed; auto-pay off; one-time pass; free) and Admin Members (Auto-pay badge, next charge,
  monthly payments, Manage → Cancel auto-pay).
- **P7-05** four editable email triggers seeded by migration `b7d3f9a1c5e8`; expiry reminders skip active auto-pay.
- **P7-06** daily report line and funnel hint/`autopay` counts; Revenue mix and Orders include auto-pay payments.

## Checks

| Check | Result |
|---|---|
| Backend import (`python -c "import app.main"`) | ok |
| `alembic heads` | one head, `b7d3f9a1c5e8` |
| Migrations on the scratch copy: upgrade → downgrade -1 → upgrade | ok; the four triggers seeded |
| `pytest tests` without a database | 26 passed, 3 skipped (the DB tests) |
| `pytest tests` with `TEST_DATABASE_URL` = scratch DB | 29 passed (run 3 times; test rows cleaned up each time) |
| `npx tsc --noEmit -p .` | clean |
| `npx eslint src` | clean |
| Playwright, 1280 and 390 px: /premium (visitor, free learner, pass holder, auto-pay on), My Profile security tab (auto-pay, pass), Admin Members, Plan & prices | 16/16 pages 200, no horizontal scroll, no page errors |
| Signed webhook against the running server (HMAC-SHA256 with the server's test secret) | unknown subscription → 200 `ignored`; bad signature → 400 |

### Unit tests (`backend/tests/test_premium_autopay.py`, no DB)

- `add_months` keeps the day and clamps month ends (31 Jan → 28 Feb, leap years).
- First period = a month + 1 day; with a pass, a month + 1 day after the pass ends.
- 24 on-time renewals on Razorpay's schedule from a sign-up on the 30th (debits 28 Feb, 30 Mar…): access always
  outlasts the next debit by at most a few days. This test caught a real bug (a month after 28 Feb is 28 Mar, two
  days before the 30 Mar debit), fixed by flooring at Razorpay's `charge_at` + 1 day.
- Late renewal extends from now. Webhook signature: right secret ok; wrong secret, changed body, empty → rejected.
  Checkout signature uses `payment_id|subscription_id`.

### End-to-end tests (`backend/tests/test_premium_autopay_db.py`, scratch Postgres, Razorpay mocked)

- Start → plan created once (39900 paise), notes `kind=premium_autopay`; starting again before paying abandons the
  first checkout (best-effort cancel) and reuses the plan.
- Verify with a bad signature → 400; good → Premium active, paid-until = a month + 1 day, `premium_autopay_started` sent.
- **Idempotency**: verify again, then `subscription.activated` and `subscription.charged` for the same payment → all
  `duplicate`, paid-until unchanged. A new payment → one month added, `charge_at` stored as next charge; replay →
  `duplicate`. 2 charges, 2 paid orders, `premium_autopay_renewed` once.
- Bad webhook signature → 400; unknown event → 200 `ignored`.
- Expiry reminders: a member with auto-pay on and 3 days left is not a candidate; after a failure they are.
- `pending`, `halted`, `halted` for the same month → state `halted`, status still ACTIVE, exactly one
  `premium_autopay_failed`. A retried payment → `active` again, extended.
- Second auto-pay while on → 409. Cancel → Razorpay cancel called (`cancel_at_cycle_end` 0), state `cancelled`,
  paid-until unchanged, still Premium, one `premium_autopay_cancelled` even after the `subscription.cancelled`
  webhook; cancelling again → 409.
- Admin Members row: period `auto-pay`, autopay `cancelled`, 3 monthly payments, 0 passes bought.
- Pass overlap: a learner with a pass ending in 10 days → first auto-pay month runs to pass end + 1 month + 1 day
  (webhook arrived before the checkout return; the return was a duplicate).
- Admin Cancel auto-pay keeps access; email sent once.
- Price change 399 → 449: the next sign-up creates a new plan at 449; the earlier member keeps 399.
- Without the webhook secret: `autopay_available` false, `POST /api/premium/autopay` → 503.

## Screenshots

`docs/screenshots/p7-autopay/`: `premium-free-1280`, `premium-free-390`, `premium-visitor-390`,
`premium-autopay-on-1280`, `profile-autopay-1280`, `profile-autopay-390`, `profile-pass-390`,
`admin-members-1280`, `admin-plan-1280`.

## Not tested / owner steps

- No real Razorpay subscription was made (no keys here). Before launch, in Razorpay **test mode**: enable
  Subscriptions + UPI AutoPay, add the subscription webhook events (HANDOFF "Premium monthly auto-pay"), start
  auto-pay on the site with a test card / UPI, and check the first month, a test renewal (Razorpay dashboard can
  charge a test subscription), a failed charge and Cancel.
- The independent review (another agent) is still to do.
