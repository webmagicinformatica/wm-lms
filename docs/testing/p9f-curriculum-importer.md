# P9-21 Courses written with the Claude API: test report (13 Dec 2026)

Branch `claude/curriculum-importer` (this repo) and `claude/curriculum-generator` (wm-course-renderer). Plan:
BLUEPRINT v23 "9f · Courses written with the Claude API". **No Anthropic API call was made** (no key yet) and
**nothing ran against production**.

## LMS importer `import_course_outline`

`backend/tests/test_import_course_outline_db.py`, against a disposable migrated Postgres (`TEST_DATABASE_URL`),
Blob uploads faked: **6 passed**, no SQLAlchemy warnings (run with `-W error::sqlalchemy.exc.SAWarning`), no rows
left behind.

| Test | What it proves |
|---|---|
| create, then re-run twice | new course is COMING_SOON with page copy; sections, lessons, labs in order; lengths from minutes; no quiz until its 10 questions exist; a "recorded" lesson is linked from its published course (same id), not copied; the key → id mapping is printed; re-runs keep every id, update notes in place, add the quiz after the lab, and never duplicate quizzes or labs |
| video lessons and published courses | a lesson with a video keeps type, video and length; a PUBLISHED course keeps its status; `--replace` on it is refused before any backup |
| `--replace` with learner progress | refused with the count ("1 lesson progress"), nothing backed up, nothing removed |
| `--replace` | `--dry-run` changes and uploads nothing; the real run uploads one JSON backup (`course-backups/<slug>-…`, with old sections, quiz questions and labs), removes the old section, its lessons, quiz and lab, keeps price and settings, and leaves exactly the bundle's structure |
| shared with another course | a lesson or lab also used by another course is never edited from the import (reported as "shared … left as they are") |
| bundle checks + committed pilot | the committed pilot bundle loads (12 sections, 62 lessons, 12 labs); duplicate titles, quizzes without 10 questions, repeated options and bad answer indexes are rejected before any database work |

Other checks:

- Backend import (`import app.main`) OK. Full backend suite on the test database: 76 passed; the 5 failures are
  `test_premium_autopay_db.py`, `ModuleNotFoundError: httpx` in this machine's venv (unrelated, same on `main`).
- Frontend `tsc --noEmit` and `eslint` on the course page: clean.
- Pilot on a **local** copy of the database: `--dry-run`, then a real import, then a re-run (idempotent: "12 labs
  updated, 62 lessons updated", nothing new). The local copy of Docker: Zero to Pro lacks the recorded "Docker in
  CI" lesson, so the importer warned and added it as a new lesson; on the live site it is expected to link.
- Workflow allowlist: `import_course_outline` added to the `options` list and the `case` line of
  `run-course-script.yml`; `devops-continuous-integration-and-deployment --dry-run --replace` passes the args check.

## Coming-soon course page

The page already listed every section with lessons, quizzes and labs for a coming-soon course. Added: a strip with
what the course will include (sections and lessons, planned length, labs, quizzes and questions), each lesson's
and lab's length in the outline, a per-section summary ("5 lessons · 1 lab"; "6 items" on phones), and the sidebar
counts planned lessons ("62 lessons (about 6 hr 4 min)") instead of "readings". Quiz counts appear once quizzes
are written (the pilot outline has none yet).

Playwright (Chromium) on the imported pilot, desktop 1440 × 900 and iPhone 13, every section expanded:
scrollWidth = clientWidth (1440 / 390), **no horizontal scroll**; 74 rows (62 lessons + 12 labs). A published
course (Docker: Zero to Pro) checked the same way: no planned strip, no horizontal scroll.

Screenshots: `docs/screenshots/p9f-curriculum/` (`coming-soon-desktop-top`, `-desktop-planned`,
`-desktop-outline`, `-phone-top`, `-phone-outline`).

## Renderer (wm-course-renderer, `claude/curriculum-generator`)

- `npm run check` green: job tests 34/34 (new: a job with `"hold": true` is skipped by the daily plan) and
  `test/test_curriculum.py` 29 tests (outline validity, sample parser, keys and reuse, cost maths, quiz rules and
  rebalance, job assembly + `validate-jobs --strict`, style checks, bundle, assign-ids, dry run without the SDK,
  the no-key stop, identical cached prompt prefix, report, and a faked API run with one retry).
- Dry runs (no key): pilot content = 85 calls (61 lessons, 12 quizzes, 12 labs), ≈ US$20.91, ≈ US$10.46 with the
  Batch API. Without a key a real run stops with a clear message.
- `assign-ids --dry-run` on the pilot made one read-only GET to the public catalog API: 61 lessons not in the LMS
  yet, nothing written.

## Independent review

Not done inside this build (single agent). To do before merge: a second agent reviews the importer (`--replace`
guard and backup) and the workflow's secret handling.

## Known limits

- Matching is by title: renaming a section or lesson in a later bundle adds a new one (the old one stays and is
  reported; `--replace` removes it if no learner record points at it).
- A quiz whose questions were edited in the course editor is overwritten by the next import of the same section.
