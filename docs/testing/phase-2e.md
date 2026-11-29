# Test report: Phase 2e · Mock tests sell Premium (P2-37 to P2-41)

Date: 29 Nov 2026. Screenshots: [`../screenshots/phase-2e/`](../screenshots/phase-2e/) (desktop 1280 and phone 390,
light; dark for the pack page, readiness check and results; long pages trimmed).

## Set-up

Backend on :8402 and frontend on :3402 from the feature branch, against a scratch copy of the local database
(`lms_p2e_scratch`, dropped afterwards). The SAA-C03 pack was imported with `import_mock_tests` (the certification
didn't exist locally, so the new `certification` object created it, published). For realistic placement a published
course "AWS Solutions Architect Associate Prep" (10 lessons) was linked to the certification, one learner completed it
and held an old PAID pack order (a past buyer without Premium), and one job mentions SAA-C03. A local fake
OpenAI-compatible endpoint stood in for the AI model. Accounts: `student@` (Premium), `free@`, `admin@`.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | Pass |
| eslint on every changed frontend file | Pass |
| Backend import (`import app.main`), `ruff --select F` on new/changed modules | Pass |
| Alembic: single head `f5c9d3a7b1e2` after `e4b8c2d6f1a9`; upgrade → downgrade → upgrade on the scratch DB | Pass; trigger `mock_readiness_result` seeded once; plan feature line swapped only from the original wording and back on downgrade |
| Importer: `certification` object validation (missing title, unknown field, http URL) | Clear errors; valid object passes |
| Readiness set: deterministic, 15 questions, split 4/4/4/3 for weights 30/26/24/20, no overlap with the 5 samples | Pass |
| Results email render (seeded template) | Subject "Your SAA-C03 readiness: 67%"; names escaped, domain list kept as markup, no unfilled variables |
| Playwright: 20 pages × desktop/phone (+ dark for 4), horizontal scroll | 0 px on every page at 390 (the admin import file input overflowed by 8 px; fixed) |
| Console errors on those pages | None from this change (Next.js dev shows a pre-existing hydration warning from the AdSense script tag) |

## API checks (curl / script)

| Request | Visitor | Free learner | Premium learner | Admin |
|---|---|---|---|---|
| `GET /api/mock-tests/{slug}` | 200, `access` null, samples/FAQ/facts present | 200, `access` null, `readiness.can_start` true | 200, `access` "premium" | 200, `access` "admin" |
| `POST /api/mock-tests/{id}/order`, `/redeem-credit` | 401 | **409** "Mock tests are now included in Premium Career…" | 409 | 409 |
| `POST /api/mock-exams/{id}/attempts` | 401 | 402 "Full mock exams are part of Premium Career…" | 201 | 201 |
| `POST /api/mock-tests/{id}/readiness` | 401 | 201 (15 questions, 20 min); again → 409 "…again on 7 Dec 2026" | 201 | 201 (any time) |
| Readiness submit | – | 200: percent, label, domain results, 3 reviewed (wrong first), 12 locked without answers/explanations; `emailed_at` set once | 200 | 200 |
| `POST /api/mock-attempts/{id}/tutor` | 401 | 402 before any AI call | 200 answer; same question again returns the saved answer; 31st new question today → 429 with the friendly message | 200 (no limit) |
| `GET /api/mock-attempts/{id}/study-plan` | 401 | 402 | 200: weakest first, lessons per domain (AI, cached in `mock_study_matches`), next exam "Practice Exam 2" | 200 |
| Past buyer (PAID order, no Premium) | – | `access` "purchased", full exams 201, tutor/study plan "locked" | – | – |
| `GET /api/mock-tests/for-course/{id}`, `GET /api/student/mock-readiness` | card / 401 | card with latest score | card | card |
| Premium switched off | pack `sales_open` true, page shows the price and "Log in to unlock" | buyer keeps "purchased"; a pass holder gets `access` null; order goes to Razorpay (fails locally only because no keys); tutor 402 | | |

Keyword fallback (no AI): Secure → "Securing data with KMS encryption", "VPC security groups and NACLs"; Resilient →
"Multi-AZ and resilient database design"; Cost → "Cost optimization with Savings Plans and Spot". "high" was then
added to the stop words so "high availability" no longer matches the High-Performing domain.

## Screens

| Screen | File(s) |
|---|---|
| Pack page: visitor (sign up for the check + Get Premium), free learner (last score, next date), Premium member (dark) | `pack-visitor-*`, `pack-free-*`, `pack-premium-*` |
| Catalog with "Free readiness check" and "Included in Premium" | `catalog-visitor-*` |
| Readiness check running (shared exam screen) | `readiness-check-running-*` |
| Readiness result: free (Premium prompt, locked list) and member (Start full exam) | `readiness-result-free-*`, `readiness-result-premium-*` |
| Full-exam result: member (study plan, AI tutor answer) and past buyer (locked tutor, locked plan, one prompt) | `exam-result-premium-*`, `exam-result-buyer-*` |
| Course page (Practice card) and course completion ("Are you SAA-C03 exam-ready?") | `course-page-visitor-*`, `course-complete-*` |
| Lesson Jobs tab with the Practice card | `lesson-jobs-tab-*` |
| Dashboard "Get certified" (latest score / start prompt) | `dashboard-free-*`, `dashboard-completer-*` |
| Job page "This role asks for SAA-C03" | `job-cert-link-*` |
| `/premium` mock test section, homepage tile | `premium-page-*`, `home-premium-tile-*` |
| Admin list ("Included in Premium", Past buyers) and pack page (Readiness checks tile, Access) | `admin-mock-tests-*`, `admin-mock-pack-*` |
| Sign-up returning to the pack page | `signup-return-*` |

## Notes and follow-ups

- Referral rewards still promise "free mock-test packs", but redeeming is refused while Premium is on (P2-37 removed
  pack sales and the redeem flow). The owner needs to decide what a referral credit earns now (e.g. Premium days).
- The study plan's lesson links are only as good as our catalogue: when no published lesson fits a domain the plan
  says "we'll link lessons here as our courses cover it". Linking a prep course to the certification (Paths &
  Certifications) also turns on the Practice cards on that course.
- An independent review by a different agent is still to run on this branch before it ships.
