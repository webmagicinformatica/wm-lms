# P9-21 Courses written with the Claude API: test report (13 Dec 2026)

Branch `claude/curriculum-importer` (this repo: generator, importer, course page) and
`claude/curriculum-generator` (wm-course-renderer: only the `hold` switch). Plan: BLUEPRINT v24 "9f · Courses
written with the Claude API". **No Anthropic API call was made** (no key yet) and
**nothing ran against production**.

## LMS importer `import_course_outline`

`backend/tests/test_import_course_outline_db.py` against a disposable migrated Postgres (`TEST_DATABASE_URL`),
Blob uploads faked, plus `test_import_course_outline_bundle.py` (no database, so it also runs in PR checks):
**6 passed**, no SQLAlchemy warnings (run with `-W error::sqlalchemy.exc.SAWarning`), no rows left behind.

| Test | What it proves |
|---|---|
| create, then re-run twice | new course is COMING_SOON with page copy; sections, lessons, labs in order; lengths from minutes; no quiz until its 10 questions exist; a "recorded" lesson is linked from its published course (same id), not copied; the key → id mapping is printed; re-runs keep every id, update notes in place, add the quiz after the lab, and never duplicate quizzes or labs |
| video lessons and published courses | a lesson with a video keeps type, video and length; a PUBLISHED course keeps its status; `--replace` on it is refused before any backup |
| `--replace` with learner progress | refused with the count ("1 lesson progress"), nothing backed up, nothing removed |
| `--replace` | `--dry-run` changes and uploads nothing; the real run uploads one JSON backup (`course-backups/<slug>-…`, with old sections, quiz questions and labs), removes the old section, its lessons, quiz and lab, keeps price and settings, and leaves exactly the bundle's structure |
| shared with another course | a lesson or lab also used by another course is never edited from the import (reported as "shared … left as they are") |
| bundle checks + committed pilot | the committed pilot bundle loads (12 sections, 62 lessons, 12 labs); duplicate titles, quizzes without 10 questions, repeated options and bad answer indexes are rejected before any database work |

Other checks:

- Backend import (`import app.main`) OK. Backend suite as CI runs it (no database): 50 passed, 31 skipped. On the
  test database: all pass except 5 in `test_premium_autopay_db.py` (`ModuleNotFoundError: httpx` in this
  machine's venv; unrelated).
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

## Curriculum generator (`tools/curriculum`, moved here from the renderer)

- `python3 -m unittest discover -s tools/tests -t .`: **32 tests OK** against a checkout of the renderer's `main`
  (outline validity, sample parser, keys and reuse, cost maths, quiz rules and rebalance, job assembly +
  `validate-jobs --strict`, style checks, bundle written to the importer's folder and identical to the committed
  file, assign-ids (held jobs; refuses without a named renderer checkout), a wrong `--renderer` path, dry run
  without the SDK, the no-key stop, identical cached prompt prefix, report, a faked API run with one retry).
  Without a renderer checkout the 6 validator/bundle tests skip and the prompt tests use a stand-in script guide.
  PR checks get a new "Curriculum generator" job that checks the renderer out read-only and runs them all.
- Pilot from this repo, no key: `check` 0 problems; `content --dry-run` = 85 calls (61 lessons, 12 quizzes, 12
  labs), ≈ US$20.91 (≈ US$10.46 with `--batch`); without the key a real run stops with the clear message;
  `build-lms-bundle` reproduces the committed importer file.
- Earlier, from the renderer: `assign-ids --dry-run` made one read-only GET to the public catalog API (61 lessons
  not in the LMS yet, nothing written).

## Renderer (wm-course-renderer #12)

- Only the `hold` switch: `npm run check` 34/34 (new test: a held job is skipped by the daily plan, `only` still
  renders it, a non-boolean hold is rejected).

## Independent review

Second agent (Claude Opus 5.5, 13 Dec 2026), on both PRs. Read the importer, the workflow, the generator's API
calls (checked against the Claude API skill docs and the `anthropic==2.20.0` wheel: `beta.messages.stream` takes
`fallbacks="default"` + `output_config`; batches can't take `fallbacks`, and the code doesn't send it there),
the course page and the renderer change. Fixed on the branches:

| Severity | Finding | Fix |
|---|---|---|
| Must | `--replace` did not check `lesson_video_tracks` (ON DELETE CASCADE): a Hindi video attached to an old lesson would have been deleted silently | Added to the learner/record check ("lesson video tracks"); test |
| Must | Backup was partial: listed fields only; lesson/quiz/lab resources (deleted by the ORM cascade) and video tracks were not in it | Backup now holds every column of the course, sections, links, lessons, questions, quizzes, labs and attachments, plus lesson/quiz/lab resources and video tracks; test |
| Should | Race: a note or video track created between the check and the delete would cascade away | Rows to remove are locked (`SELECT ... FOR UPDATE`) before the check, so a concurrent insert waits and then fails on its FK |
| Should | Removing lessons that have a video was silent | Logged as a warning with their titles (visible in `--dry-run`) |
| Should | `removal_plan` used the default quiz title while the import uses the bundle's `quiz.title` | Both use the bundle's title |
| Should | A re-imported quiz that had more than 10 questions kept the extra old ones | Extras removed when the quiz has no attempts, else a warning; test |
| Should | `validate-jobs` (the public renderer's code) ran with `ANTHROPIC_API_KEY` in its environment | Key removed from the subprocess env |
| Should (renderer #12) | A held English job's Hindi file was still rendered once the English video was in Blob (e.g. after an `only` sample run) | Lang files are skipped while the lesson's English job is held; test; README |

Checked and fine: the backup is uploaded before any deletion and a failed upload aborts with nothing changed
(test); the whole run is one transaction (`--dry-run` rolls back); PUBLISHED courses refuse `--replace`; lessons,
quizzes and labs also used by another course are only unlinked, never edited or deleted; every FK to
lessons/sections/quizzes/labs in `app/models` is covered (progress, bookmarks, notes, ratings, community posts,
quiz attempts, achievements, reference-doc attachments, video pipeline rows, video tracks; studio rows are
`SET NULL`, resources go with their item and are in the backup). Workflow: inputs reach `run:` only through
`env` and are validated; the key is only in the env of the outline/content steps and is `''` on dry runs;
`workflow_dispatch` only (no `pull_request_target`); permissions are `contents`/`pull-requests: write`, needed for
the push and PR. Cost maths match $4/$20, cache read $0.20, cache write $5 (1.25x), batch 50%. Frontend: server
component, `tsc --noEmit` and `eslint` clean.

Re-run after the fixes: importer DB + bundle tests **8 passed** (Postgres 16, `TEST_DATABASE_URL`); tools tests
**32 OK, none skipped** (renderer checkout + `markdown` installed); backend import OK; renderer `npm run check`
**35/35**. No API calls were made.

Left for the owner:
- The PR the workflow opens is created with `GITHUB_TOKEN`, so the "PR checks" workflow does not run on it
  automatically (GitHub rule), and the repository must allow Actions to create pull requests (Settings > Actions >
  General). Re-run checks by pushing an empty commit or closing/reopening the PR.
- Pilot (`devops-continuous-integration-and-deployment`, 266 enrollments): run `--replace --dry-run` first. If
  any learner has progress, notes, bookmarks or quiz attempts on the old lessons, `--replace` refuses (by design);
  decide then whether to keep those lessons. Removed lessons that have a video are listed as warnings.
- When the fallback model serves a call, `usage.json` prices it at Opus 5.5 rates (the model name is logged).

## Known limits

- Matching is by title: renaming a section or lesson in a later bundle adds a new one (the old one stays and is
  reported; `--replace` removes it if no learner record points at it).
- A quiz whose questions were edited in the course editor is overwritten by the next import of the same section.
