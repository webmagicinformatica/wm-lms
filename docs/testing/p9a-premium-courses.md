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

Independent review: see PR #158 description.
