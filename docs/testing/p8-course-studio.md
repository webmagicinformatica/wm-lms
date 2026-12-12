# Phase 8 · AI course studio: test report (13 Dec 2026)

Branch `claude/quirky-euler-qohurr`. The backend and admin UI were built by two agents. A third agent did an
independent review, and after the fixes the same reviewer re-checked them. The renderer lives in the public repo
`webmagicinformatica/wm-course-renderer`.

## Live end-to-end run (real Azure GPT-5.5 on the credit)

Topic "Docker fundamentals: containers from zero", 3 items (2 lessons of 6 minutes, 1 lab), on a local copy of
the stack.

| Step | Cost | Notes |
|---|---:|---|
| Outline | ₹2.88 | about 15 s |
| Lesson 1 "The problem containers solve" | ₹27.40 | 986-word script (~6.8 min), Indian examples, review notes |
| Lesson 2 "How Docker runs an application" | ₹25.84 | |
| Lab "Run and manage a simple container" | ₹16.75 | |
| **Whole job** | **₹72.87** | 212 s from approval to done |

That works out to about ₹1,000 for a 30-lesson course, so roughly five such courses fit under the default ₹5,000
period limit.

**Video.** Lesson 1 was rendered with the renderer engine:
- 410 s (6 min 50 s) of 1080p30 H.264/AAC video, 19 MB, plus `.vtt` and `.srt` captions.
- The voice is Kokoro `am_fenrir`. Loudness is −20 dB mean and −4 dB peak.
- It rendered in 4 min 25 s on 4 CPUs.
- I checked frames by eye: branding, caption bar, bullets, compare cards and the diagram all look right. See
  `video-frame-*.png`.

The renderer's first GitHub Actions run (CI) passed.

## Checks

| Check | Result |
|---|---|
| Backend import (`app.main`) | ok |
| Migration `d9e3b7a1c5f2`: upgrade → downgrade → upgrade on fresh DBs | ok (run by the reviewer and after the `render_started_at` change) |
| Course-studio tests (unit + DB, against Postgres 16) | 23 passed |
| Full backend suite (`pytest -q tests`, no DB) | 49 passed, 8 skipped |
| Frontend `tsc --noEmit`, `eslint src`, `next build` | clean |
| HMAC: Node (renderer) and Python (LMS) give the same signature | identical |
| Real-stack Playwright (uvicorn + `next start` on the live job), studio / job / item / settings at 1366 and 375 px | all 200, no horizontal scroll, no console errors (after the fix below) |

Screenshots: `docs/screenshots/p8-course-studio/`.

**Found by the real-stack run.** The item page crashed on real quizzes, because the studio stores options under
`data.options` (the quiz model's shape) while the page expected flat `options`. Fixed with `quizQuestionsOf()`.
The mock-API screenshots hadn't caught it.

## Independent review: findings and fixes

| # | Finding | Fix |
|---|---|---|
| H1 | Model Markdown was stored in the HTML lesson body: unreadable, and any HTML in it went live | `course_studio/html.py`: markdown-it with raw HTML off, then nh3 allowlist; test with `<img onerror>`, `<script>` and `javascript:` |
| H2 | The renderer defaulted to the website host, which doesn't proxy `/api`, so renders would hang as "queued" | Default `https://api.webmagicinformatica.com`; the worker's sweep fails renders silent for 150 min |
| M3 | A double click on Approve could build the course twice | Job row locked (`FOR UPDATE`) in every state-changing route |
| M4 | Any S3 lesson URL in the container got a read link (backups, certificates) | Only `course-studio/<uuid>/<uuid>/<uuid>.mp4` is signed; tested |
| M5 | `crossOrigin` video needs Blob CORS GET | Verified with `az` (GET/HEAD from the site origins); documented in HANDOFF |
| M6 | Timed-out or 5xx calls weren't counted; SDK retries hidden | `max_retries=0`; `maybe_billed` errors logged at worst case "(no reply)"; tested |
| M7 | Pause/resume flicker near a limit | Auto-resume only after a minute paused |
| M8 | Regenerating a rendered lesson left a mismatched video | Render status becomes **Video outdated**; Render videos picks it up |
| M9 | Adding to a published course showed empty lessons | Draft courses only (form and API, at create and approve); tested |
| L10/L11 | Signature didn't bind method/endpoint/body; non-ASCII header caused a 500 | Signature over `METHOD\nid\naction\nts\nsha256(body)`; hex check first; tested |
| L12 | Item stuck "running" until restart | Sweep re-queues it (one loop only, held by an advisory lock) |
| L13 | DB transaction open during AI calls | Commit before each call |
| L14 | Double render dispatch | Refused while a render is in flight |
| L15 | Deleting a job while its outline is written logs a spurious error | Known, harmless |
| L16 | SAS links signed with the account key | Known; user-delegation SAS later |

**Re-check by the same reviewer.** All fixes are confirmed. Two follow-ups were fixed:
- The worker now checks that its lock connection is alive before each step; a database restart drops the lock.
- The callback refuses bodies over 64 KB before reading them.

Restarting the API shows the advisory lock held by one loop.

## Not checked here

- **A real GitHub Actions render against production.** This needs the owner's setup: the GitHub token, the render
  secret and turning rendering on (see "Waiting on you").
- **Captions playback through Blob on the live site.** CORS is configured, but the first real render is the test.
- **Docker image build.** There's no Docker daemon here, so the deploy is the first real build. The new
  dependency, `markdown-it-py`, is pure Python.
