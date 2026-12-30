# Course chats: shared brief (owner request, 30 Dec 2026)

The owner asked for **one chat per live course** so each course has its own place for work. This brief is what every
course chat reads first; its own prompt adds the course's details. The repo docs are the source of truth:
`CLAUDE.md`, `docs/HANDOFF.md`, `docs/BLUEPRINT.md` ("Decisions agreed"), `docs/TRACKER.md`. Read only the parts
about your course unless a task needs more.

## How the owner wants to work

- Plain, very short, simple language. Clear done and pending lists when asked for "status".
- Decisions are simple questions with options and a recommendation (AskUserQuestion); record answers in BLUEPRINT
  "Decisions agreed" and the tracker.
- Work autonomously once given a task; owner-only items go to "Waiting on you".
- Merge without asking: docs-only PRs, wm-content content PRs, renderer job PRs, mock packs and covers. Site code
  (frontend/, backend/app outside scripts/data, workflows), payments and login need the owner's OK.

## Standing decisions

- Courses are written in-session (no Anthropic API key for writing). Our own rendered videos; YouTube is never used
  for lessons. **No video names a course** (22 Dec).
- Prices: ₹99 small, ₹129 medium, ₹149 large. Publish only when every lesson has its video and live checks pass.
  Never change a price or publish state without the owner.
- Existing learners on a rebuilt course keep access; ask first if real money was paid or more than about 10 learners
  have real progress.
- Never change a lesson or lab key a course already uses (wm-content rule).
- **Labs (owner, 30 Dec):** every lab and lab video starts with the big picture (what we build, architecture and
  request flow, which part each lab builds), explains why each component is needed, and ends by showing the running
  result (hit the URL, walk the whole flow, evidence in each component), then clean-up.
- Never put secrets in code, commits or chat; the repos are public. Learner and payment data: counts only.
- Never touch the lab recording VM. Never force-push the renderer. Don't pre-queue renderer daily runs.

## Repos

- `webmagicinformatica/wm-lms`: the site (this repo).
- `webmagicinformatica/wm-content`: lessons, labs, quizzes, course files (`courses/<slug>.yaml`), Import to site.
- `webmagicinformatica/wm-course-renderer`: video renderer (daily workflow, jobs).
- Live API: https://api.webmagicinformatica.com/api (curl; Cloudflare blocks Python's default user agent).

## Sessions that own shared work: don't duplicate, coordinate by send_message

- Lab test runs, all courses: `session_017hpswejsim6zNLqnbEZWTu` (results in `docs/testing/lab-test-results.json`).
- Lab videos, all courses (owner picks the course and the time): `session_017hpswahpaRt7DhAS6jytH7`.
- Lab page UI: `session_017hpsweNkxy2vRrJ8kivHzQ`.
- More labs, exam sets and capstones (77 labs approved): `session_017hpswbKipxuhj6tgm15LWo`.
- Website improvements: `session_017hpswawQthp1wKXSnnQSYz`.
- Orchestrator (parent of the course chats): the session that created you (`@parent`).

## What a course chat does when it starts

1. Read this brief and your course's rows in the tracker, BLUEPRINT and `docs/testing/`.
2. A quick **read-only** check of the live course: lessons, labs, quizzes, videos (every lesson has one?), price,
   mock test card, any open tracker items for it.
3. Reply in your own chat with a 5–8 line status (done / open) and the top 1–3 suggested next steps.
4. Then **wait for the owner's instructions.** Make no changes and start no renders until asked. Don't message the
   parent unless something is broken on the live site.
