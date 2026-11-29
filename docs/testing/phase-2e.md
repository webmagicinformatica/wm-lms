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
| `POST /api/mock-tests/{id}/order` | 401 | **409** "Mock tests are now included in Premium Career…" | 409 | 409 |
| `POST /api/mock-tests/{id}/redeem-credit` (after review) | 401 | 400 without a credit; 201 with one (pack unlocked as "purchased") | 409 (already has access) | 409 |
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

## Review fixes (second pass)

Same set-up (fresh `lms_p2e_scratch` copy of the local DB, SAA-C03 imported, fake OpenAI-compatible model on a local
port that counts calls, sleeps 1.5 s on tutor calls and answers prose to the study-plan prompt). Scratch DB dropped
afterwards.

| Finding | Fix | Check |
|---|---|---|
| 7-day rule bypass via abandoned, ungraded checks | `start_readiness` takes the per-learner advisory lock, grades every expired unsubmitted check first (emails after commit), and counts the 7 days from the latest `started_at` of any check; partial unique index `uq_mock_readiness_open (user_id, pack_id) WHERE submitted_at IS NULL`; IntegrityError → resume the winner. Pack status, result page and dashboard card use the same start-based date. | 6 concurrent starts → 6 × 201, **1** attempt. Deadline pushed into the past, start again → **409** "…again on 7 Dec 2026", the abandoned check graded (3 reviewed), still 1 row. |
| Tutor daily cap race | Slot taken before the AI call: under `lock_member`, count today's rows (placeholders included), insert a placeholder (`answer=''`) on the attempt/question key, commit; fill it after the call, delete it on failure; a pending row → 409; placeholders older than 3 min are cleared; `tutor_state` hides placeholders. | 40 concurrent questions → **30 × 200, 10 × 429, 30 AI calls, 30 rows, 0 placeholders left**. Same question × 3 at once → 200, 409, 409 and **1** AI call; asking again → 200 (saved answer). |
| Study plan re-calls the AI on every view after a failure | `mock_study_matches.matched_by` ('ai'/'keywords'); keyword fallback stored too; matched again at most once per 24 h; first match per pack under `pg_advisory_xact_lock(ns, pack)` with a re-read after the lock; upsert. | 4 concurrent + 3 sequential views with a prose-answering model → 7 × 200, **1** AI call, 4 rows `keywords`; rows aged 25 h → 1 more AI call. |
| Referral credits stranded | `redeem-credit` no longer refuses while Premium is on; pack API returns `referral_credits` for any learner without access; pack page shows **Unlock free with a referral credit** above Get Premium; referrals page and `referrals.py` say what a credit earns (one certification's full exams for good; AI tutor and study plan come with Premium). | Free learner with 2 referred sign-ups: button shown (desktop/phone), click → pack "You have these mock tests for good". |
| Results email one per day across all packs, unlocked | `sent_today` filtered by pack; check and claim under `lock_member`. Trigger description and docs say "one a day per exam", no queue. | Abandoned-then-graded check: `emailed_at` set. |
| Copy names exams that aren't live | Plan feature line and `/mock-tests` meta description say "in-demand cloud certifications". | Migration re-run. |
| Past buyers told they get the tutor and study plan | Those lines only when `premium_enabled && access in (null, premium, admin)`; past buyers see "The AI tutor and study plan come with Premium. See Premium". | Purchased view: lines absent, note shown. |
| `educationalCredentialAwarded` in Course JSON-LD | Removed; `about: {"@type": "Thing", name: <certification>}` instead. | tsc/eslint. |
| Re-import changes question ids | Questions updated in place by position (extras appended, ones past the new end deleted, count in the log); docs say not to reorder live files. | Re-import: md5 of all question ids unchanged, tutor rows kept (1 → 1). |
| Flags on the readiness check vanish | Flag button, "Flagged" stat and legend hidden when `kind="readiness"`. | Running check: no "Flag for review" (desktop/phone). |

Checks re-run: `npx tsc --noEmit` pass; eslint on changed files pass; `import app.main` pass; Alembic single head
`f5c9d3a7b1e2`, upgrade → downgrade → upgrade on a scratch DB pass (index and `matched_by` present). Playwright at
1280 and 390: `fix-pack-free-credit-*`, `fix-pack-purchased-*`, `fix-referrals-*`, `fix-readiness-no-flag-*`, 0 px
horizontal overflow, no page errors (the dev overlay's "1 issue" is the pre-existing AdSense hydration warning).

## Notes and follow-ups

- Referral credits: fixed after review so earned credits still unlock a pack while Premium is on. The owner still
  needs to decide what a credit should earn under Premium (keep packs, convert to Premium days, or stop new credits);
  this needs a "Waiting on you" item in the tracker.
- The study plan's lesson links are only as good as our catalogue: when no published lesson fits a domain the plan
  says "we'll link lessons here as our courses cover it". Linking a prep course to the certification (Paths &
  Certifications) also turns on the Practice cards on that course.
- An independent review by a different agent is still to run on this branch before it ships.

## Integration (release branch)

- Merged feature + four content branches with no conflicts; single alembic head `f5c9d3a7b1e2`; upgrade → downgrade → upgrade pass.
- All 8 pack files validate (879 questions); local import creates the missing certifications (CLF-C02, AZ-900, AZ-104, Terraform, CKAD here) — CKA and AI-901 attach to the certifications that already exist on the live site.
- Free learner at 390 px: `/mock-tests` and the SAA-C03 page show "Included in Premium" and the free readiness check, no ₹499, no horizontal scroll.
