# Testing: Phase 8d video pipeline API and settings card

Date: 13 Dec 2026. Branch `claude/autopilot-youtube-1797137298`.

| Check | Result |
|---|---|
| `alembic upgrade head`, `downgrade -1`, `upgrade head` (migration `a7d3e9b5c1f8`, after `f3c9e5a7b2d4`) | ok; `alembic check` shows only older, unrelated drift |
| `python -c "import app.main"` | ok |
| `tests/test_video_pipeline_db.py` (5 tests, Postgres 16) | 5 passed, run 3 times |
| Studio suites: `test_course_studio_db`, `test_course_ai_db`, `test_path_ai_db` + pipeline | 18 passed |
| Full backend suite with `TEST_DATABASE_URL` | 67 passed, 5 failed: `test_premium_autopay_db.py` imports `httpx` (not installed; the repo uses `httpx2`), fails the same without this change |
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
- Upload and attach: SAS links for `video-pipeline/{lesson}/{upload}.mp4/.vtt` with a 2 h expiry; Blob attach only
  with the latest upload_id; type/provider/duration set; learner `captions_url` and `video_url` signed; strict name
  checks (wrong lesson, query string, other extension, extra path, other container/host, upper-case UUID); a re-render
  deletes the earlier Blob files (a missing one is ignored); YouTube id validated; YouTube attach deletes the Blob copy;
  409 `This lesson already has a video.` on upload/attach once a non-pipeline video is there, and on a hand-added
  video; no claim → upload, Blob and YouTube attach all 409.
- Outline: empty courses list (plain-text description, tags, category; not published or non-empty courses); 422s on
  every limit; 404; 201 creates sections/lessons/links in order with even link orders, sanitised HTML, durations and
  the course's instructor; description set only when empty; 409 on a non-empty or published course; `/status` and the
  admin `pipeline-status` numbers agree and move as expected.

Review fixes (M1–M4, L5–L7, L9), each with tests:

- Upload and Blob attach need a live claim and a lesson used only in coming-soon/draft/published courses; YouTube
  attach needs a "claimed" or "blob" row (released, lapsed, missing claims and archived/orphan lessons → 409).
- Blob attach checks the .mp4 (missing, empty, wrong content type → 409 "The video wasn't uploaded.", lesson
  unchanged); read links force `rsct=video/mp4` / `text/vtt`.
- The pipeline's own Blob video is replaceable only within 3 days of attaching (or while claimed): upload and Blob
  attach → 409 after that. The one switch to YouTube works at any age; a second YouTube attach → 409. A lesson with
  a video is never claimed again.
- Claims skip lessons also used in an archived course; a renewed claim clears upload_id; a new upload deletes the
  previous unattached upload's files but never a file a lesson's video still points at; write links last 2 h;
  outlines over 300 lessons → 422.

UI walk-through (Playwright, real backend): token badge "Set · …abcd", Generate → confirm dialog warning that the old
token stops working → token shown once with the two save instructions (stays visible after the page refreshes),
Revoke → confirm → "Not set"; Progress tiles; Courses first: add from the select, move up, Save order → saved through
the settings PUT with the other settings unchanged.

Screenshots: `docs/screenshots/p8d-video-pipeline/` (card, confirm, token at desktop and phone; order at phone).

Not done here: an independent review by a different agent (left to the orchestrating session).
