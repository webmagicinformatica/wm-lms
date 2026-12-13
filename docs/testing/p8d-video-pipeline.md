# Testing: Phase 8d video pipeline API and settings card

Date: 13 Dec 2026. Branch `claude/autopilot-youtube-1797137298`.

| Check | Result |
|---|---|
| `alembic upgrade head`, `downgrade -1`, `upgrade head` (migration `a7d3e9b5c1f8`, after `f3c9e5a7b2d4`) | ok; `alembic check` shows only older, unrelated drift |
| `python -c "import app.main"` | ok |
| `tests/test_video_pipeline_db.py` (4 tests, Postgres 16) | 4 passed, run 4 times |
| Studio suites: `test_course_studio_db`, `test_course_ai_db`, `test_path_ai_db` + pipeline | 17 passed |
| Full backend suite with `TEST_DATABASE_URL` | 66 passed, 5 failed: `test_premium_autopay_db.py` imports `httpx` (not installed; the repo uses `httpx2`), fails the same without this change |
| Full backend suite without a database | 49 passed, 22 skipped |
| Frontend `npx tsc --noEmit`, `npx eslint src` | clean |
| `API_URL=http://127.0.0.1:9 npx next build` | ok |
| Real backend + `next start`, Playwright at 1366 and 375 px | no horizontal scroll, no console errors |

What the DB tests cover:

- Token: no token configured, missing header, wrong token, empty header → 401 `Bad pipeline token`; a new token
  replaces the old one at once; revoked → 401; only the sha256 and a 4-character hint are stored; admin-only routes.
- Priority list: unknown course → 422, duplicates dropped, omitted keeps the list, `[]` clears it.
- Claim: priority course first, then coming soon (oldest first), then published; short text, lessons with a video and
  archived courses skipped; 1-based section/lesson index, prev/next titles across sections, 30,000-character cap,
  `course_url`; a lesson locked by another transaction is skipped (SKIP LOCKED), not waited for; claimed lessons are
  not returned again; release (404 when never claimed) makes it claimable; a claim older than 7 days lapses; two
  concurrent claims on one course return disjoint lessons covering all of them.
- Upload and attach: SAS links for `video-pipeline/{lesson}/{upload}.mp4/.vtt` with a 3 h expiry; Blob attach only
  with the latest upload_id; type/provider/duration set; learner `captions_url` and `video_url` signed; strict name
  checks (wrong lesson, query string, other extension, extra path, other container/host, upper-case UUID); a re-render
  deletes the earlier Blob files (a missing one is ignored); YouTube id validated; YouTube attach deletes the Blob copy;
  409 `This lesson already has a video.` on upload/attach once a non-pipeline video is there, and on a hand-added
  video; YouTube attach on a never-claimed lesson creates the row; Blob attach without an upload → 409.
- Outline: empty courses list (plain-text description, tags, category; not published or non-empty courses); 422s on
  every limit; 404; 201 creates sections/lessons/links in order with even link orders, sanitised HTML, durations and
  the course's instructor; description set only when empty; 409 on a non-empty or published course; `/status` and the
  admin `pipeline-status` numbers agree and move as expected.

UI walk-through (Playwright, real backend): token badge "Set · …abcd", Generate → confirm dialog warning that the old
token stops working → token shown once with the two save instructions (stays visible after the page refreshes),
Revoke → confirm → "Not set"; Progress tiles; Courses first: add from the select, move up, Save order → saved through
the settings PUT with the other settings unchanged.

Screenshots: `docs/screenshots/p8d-video-pipeline/` (card, confirm, token at desktop and phone; order at phone).

Not done here: an independent review by a different agent (left to the orchestrating session).
