# P9a Premium includes courses: test report (13 Dec 2026)

Branch `claude/premium-includes-courses`, PR #158. Local stack: Postgres 16, FastAPI on :8000, `next dev` on :3000,
seeded with three courses (one priced ₹1,499), an admin and a learner, Premium on sale, no auto-pay keys.

| Check | Result |
|---|---|
| Backend import (`python -c "import app.main"`) | pass |
| Alembic upgrade → downgrade -1 → upgrade | pass: plan named Premium, ₹499 / ₹2,999, "Every course included" first, enum has `PREMIUM`, no email trigger still says "Premium Career" |
| `tests/test_premium_courses_db.py` (no pass = no access; pass = access + one PREMIUM enrollment; excluded course refused; expired pass = no access; buying upgrades the row to owned) | pass |
| Full backend suite | 68 pass; 5 `test_premium_autopay_db` fail locally on a module not installed here, same on `main` (CI installs it) |
| `tsc --noEmit`, `eslint src` | clean |
| Playwright desktop 1440 and phone 390: `/premium`, homepage Premium section, course page as visitor, course page as learner, buy dialog | no horizontal scroll on any; screenshots checked by eye |

What the screenshots showed:

- `/premium`: H1 "Every course, and everything that gets you hired.", "Premium includes" with "Every course included"
  highlighted full width. Locally the price list is 30-day pass + 1-year pass because auto-pay isn't configured; with
  auto-pay (production) it is Monthly auto-pay + 1-year pass.
- Homepage: "Every course, plus the tools that get you hired.", first tile "Every course included" with the course list.
- Buy dialog (desktop and phone): "Get all 3 courses for ₹499 a month", This course ₹1,499 vs Premium ₹499/month or
  ₹2,999 a year, perks list, "Buy just this course" continues to checkout.

## Independent review (separate agent) and fixes

| Finding | Fix |
|---|---|
| A PREMIUM row inserted during payment verification could make `enroll_user` hit the unique constraint, so the payment is taken but no course | Insert in a savepoint; on conflict re-read and upgrade the row. Test `test_purchase_survives_a_concurrent_premium_row` |
| Upgrading a PREMIUM row skipped newsletter, rewards and the admin-grant email, and kept the old date | The upgrade now goes through the same tail as a new enrollment and sets `enrolled_at` to the purchase time. REVOKED rows are reactivated the same way |
| Old Trial/Standard plans got rows labelled "Premium" | `ensure_premium_enrollment` requires `has_premium` |
| Admin could create or set source PREMIUM by hand | 422 in `POST/PATCH /admin/enrollments`; edit form shows it read-only |
| Enrollment source chart had no Premium slice | Added |
| Lesson-page lock icons ignored subscription expiry | `course-access.ts` checks `current_period_end` |
| Gate: second gate on the page asked again; "view cart" button gated; backdrop didn't close | Choice kept in sessionStorage per course; `data-no-premium-gate` opt-out; backdrop click closes |
| Left as is | PREMIUM rows count in enrollment totals (learner counts, analytics, daily report); revenue is unaffected (from orders). Existing auto-pay mandates stay at ₹399 (Razorpay plan per price) |

After fixes: backend 69 pass (same 5 local-only auto-pay failures as `main`), `tsc` and `eslint` clean.
