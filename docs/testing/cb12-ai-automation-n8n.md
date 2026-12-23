# CB12 AI Automation With n8n (No Code): test report (23 Dec 2026)

**What was built:** the whole `ai-automation-with-n8n` course in `wm-content`: 10 sections, 47 lessons, 22 labs and
10 quizzes (100 questions). Each lesson has `lesson.md` notes and an English `video.json`. There is no Hindi
narration (owner decision) and no mock-test pack (not an exam course).
- **Audience:** non-programmers. Labs run at no cost in the learner's own n8n: self-hosted in Docker (n8n 3.x is
  Docker-only) or the n8n Cloud 14-day trial. Every lab that needs an API key says which key, how to keep it in
  n8n credentials and out of shared or exported workflows, and how to delete it afterwards.
- **Lessons:** 13 are reused from the library (`core-ai.02/.03/.05/.06/.07/.08/.09/.10/.12`,
  `core-ai-risk.01/.02/.07`, `core-security.06`) and 34 belong to this course only.
- **Labs:** 22 short labs. Across them the learner builds one AI request desk: a form, cleaning and checks,
  routing, a Google Sheets log, AI triage and extraction, a daily digest, an AI agent with tools and memory, RAG over
  their own documents, human approval, guardrails, an error workflow and an evaluation test set.
- **Facts:** checked against the n8n docs (read 22–23 Dec 2026, n8n 3.x): removed legacy nodes, autosave and
  Publish, Agents in Preview, Guardrails, human review for tools, MCP, evaluations, data tables, `N8N_WEBHOOK_URL`.

**Written in the session with subagents, no Anthropic API** (owner, 22 Dec: "use claude code usage"). One subagent
per section wrote the notes, English video scripts, labs and quiz in the generator's formats, and each item was saved
through the generator's own checks (`ContentRun.check()` / `save()`). No paid Curriculum run was started.

**PRs:**
- wm-lms: #247 (plan, BLUEPRINT v42), #273 (tracker), #292 (this report).
- wm-content: #21 (course).
- wm-course-renderer: #90 (34 new English jobs and `jobs/order.txt`), #92 (`core-security.06` job: `course_title: ""`).

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py` (with renderer `validate-jobs --strict`) | **0 errors, 0 warnings**, before and after the review fixes and after merging main |
| `python3 -m tools.curriculum check ai-automation-with-n8n` | 0 problems |
| Bundle | 10 sections, 47 lessons (all with notes), 10 quizzes (100 questions), 22 labs (all full guides) |
| CI on #21 ("Library checks", "Import to the site" dry run) | green |

## Import

- **Before:** the live course was an empty Coming-soon shell (0 sections, 0 enrolments). Nothing was replaced.
- **Import on merge (run 51247520516):** `updated`: 10 sections new, 34 lessons new, 13 lessons shared with another
  course (by key), 22 labs new, 10 quizzes new, 100 questions; 34 lesson keys and 22 lab keys set. The course stays
  **Coming soon**. The live catalogue shows 47 lessons, 22 labs and 10 quizzes.
- **Renderer sync (run 51247629300):** wm-course-renderer #90 added 34 English job files and no Hindi. Renderer CI
  passed (job-files, no-internal-hosts, sample) and the PR was merged.
- **Claims:** `claim_video_lessons ai-automation-with-n8n` (run 51248472995) claimed 34 lessons for 7 days.

## Every video names this course or no course (P10-41/42)

- `rerender_video_lessons --course ai-automation-with-n8n` dry run (run 51249185904) lists the 13 reused lesson ids
  the course links. For `core-security.06` it is `cad975bd…`, the DevSecOps job.
- 12 of the 13 reused jobs already had `course_title: ""`. The `core-security.06` job named "DevSecOps: Secure the
  Pipeline"; renderer #92 set it to `""`.
- **No re-render was needed:**
  - The renderer accepts `course_title` but never draws it (`src/job.js`, since renderer #80).
  - All 13 reused videos were published after the `state/rerender.json` cutoff (22 Dec, 17:28 UTC), so all of them
    were made by that renderer:
    - `core-security.06` and `core-ai.06` at 23:12.
    - Six GH-300 jobs at 22:19.
    - The three AWS jobs at 19:40.
    - `core-ai-risk.02` at 17:36.
- **Narration:** a search of the 13 jobs' narration and scene text for
  `this course|DevSecOps|GH-\d+|Copilot|exam prep|next section|AIF-C01` found nothing. The only "exam" matches are
  "example" and an "open-book exam" analogy.

## Videos

- **New lessons (34):** all rendered in the shared `daily` queue, dispatched by hand under the queue rule (no
  dispatch while a run was in progress or waiting).
  - Run 51279729509 published 9; it was then cancelled by another session to make way for a limit-100 run.
  - Run 51287397446 (limit 100) published the other 25.
  - Every one is in `state/published.json` as a Blob upload, with 153 minutes of new video in all.
- **Check from the site:** `claim_video_lessons ai-automation-with-n8n` (run 51297669152) claims **0** lessons, so no
  lesson of the course is without its video.
- **Reused lessons (13):** they already had videos (see above), so none was re-rendered.

## Independent reviews and fixes

Two agents reviewed the course, one for sections 1–5 and one for 6–10; neither wrote the content. They checked facts
against the n8n docs, ran each lab's steps against the node names and menus in the docs, and checked node names
across the chained labs, product names for the logo matching (P10-45) and the quizzes. Every finding was fixed in #21.

**Sections 1–5**

| Area | Finding | Outcome |
|---|---|---|
| Lesson 02 | "over 400 integrations" isn't in the docs | fixed: "hundreds of built-in integrations" (notes, narration, caption, meta) |
| Lab 02-3, lesson 09 | The publish dialog always has a version-name field. Naming versions in history is Cloud Pro/Enterprise and self-hosted Business/Enterprise only. Community keeps 24 h of history | fixed: plan rule, the 24 h limit, and how to download a version |
| Labs 03-1, 03-2, 04-2, 05-1 | Generic node names instead of the lab's (`Form`, `Clean fields`, `Long enough`, `Route by topic`, `Save request`); `$('Edit Fields')` expressions | fixed throughout |
| Labs 03-2, 04-2, 05-1 | Two triggers after 03-1, so "Execute workflow" asks which one | fixed: "choose `Form`"; 04-2 re-submits and pins a request |
| Lab 05-1 | Removing the Switch left `Notify technical` reading empty fields | fixed: points at `$('Clean fields')`; extractor `output` mappings listed |
| Lab 05-2 | Telegram digest had no Parse Mode (a `*` or `_` can break Markdown); the text filter on `received_at` wasn't explained | fixed: Parse Mode HTML; one line on ISO text sorting |
| Lab 03-3 | India (IN) returns 204: "no holiday items" was too specific | fixed: "no holiday data" |
| Lesson 07 | `??` also applies to null | fixed |
| Lesson 14 | Notes 1,173 words | trimmed to 1,100 |
| Videos 05, 06, 11, 14 | "Sheet"/"Gemini" in scene items (logo matching needs full names) | fixed: "Google Sheets", "Google Gemini" |
| Quiz 05 | The right answer was the longest in 5 of 10 questions | fixed: answers shortened |
| Labs 03-2, 05-1 | Over 900 words | trimmed |

**Sections 6–10**

| Area | Finding | Outcome |
|---|---|---|
| Lab 09-1 | Used `$('On form submission')` and capitalised field names, unlike lab 02-1. The operation is Row → Insert, not "Insert row". The Text Classifier still sent the unmasked message to the model | fixed: `$('Form').item.json.*`; Row → Insert; the classifier now reads the masked text; a hint if PII detection misses the number format |
| Lab 10-2 | Said an error workflow runs without being published. The docs say the Error Trigger workflow must be published and doesn't run for manual runs | fixed, matching lab 08-2 |
| Lab 10-1 | Menu name "Download" | fixed: **Export JSON** (older menus: Download) |
| Lab 08-3, lesson 28 | Edition limits for evaluations were worded loosely; the docs call them "light evaluations", not "simple" | fixed: the docs' exact rules |
| Lesson 32 | The Postgres 18 Compose example had no `PGDATA` and mounted the wrong folder | fixed in the notes and the code scene |
| Lesson 31 | Said self-hosted n8n has no execution charge; paid self-hosted plans have an execution quota | fixed: "the free Community Edition has no execution quota" |
| Lesson 24 | Instance-level MCP isn't limited to "published" workflows; the client field is labelled "SSE Endpoint" in the docs; custom MCP servers were given a version number | fixed |
| Lesson 21 | "Sheets", "Teams" in scene items | fixed: Google Sheets, Microsoft Teams |
| Lessons 23, 24, 29 | Notes too long (1,383, 1,264 and 1,152 words) | trimmed to about 1,130–1,160 by `wc` (counting tables and code) |
| Lab 07-2 | `N8N_SSRF_ALLOWED_HOSTNAMES=localhost` as the fix if SSRF protection is on | checked: correct (off by default; allowed hosts override the block list) |

## Live check (Playwright, Chromium, logged out)

**Before publishing** (Coming soon), at desktop 1440×900 and iPhone 13:
- **Course page:** 200, "Coming soon" badge, "Notify me", the new copy and counts.
- **Lesson and lab:** opened logged out, they redirect to `/login?next=…` as they should.
- **No horizontal scroll** (1440/1440 and 390/390) and **no console errors**.

Screenshots: `cb12-pre-course-{desktop,phone}.png`.

## Published

- **Dry run** (run 51297812196): price 0.00 → 129 INR; COMING_SOON → PUBLISHED; one launch announcement (waitlist
  email and push).
- **`--apply`** (run 51298393064): saved, 1 launch announcement sent.
- **Live** at https://webmagicinformatica.com/courses/ai-automation-with-n8n:
  - ₹129 one-time, or with Premium.
  - "47 video lessons (3 hr 35 min)", 22 guided hands-on labs, 10 quizzes (100 questions).
  - Skills: Docker, n8n, Google Gemini, Google Sheets, Gmail, Slack.

**Playwright, logged out, desktop 1440×900 and iPhone 13:**
- **Course page:** 200 with the price and "Log in to enroll".
- **A lesson and a lab:** they redirect to `/login?next=…` as they should.
- **No horizontal scroll** (1440/1440 and 390/390) and **no console errors** on any of the six pages.
- **Not checked:** the lesson and lab pages from inside, because there is no learner test login.
- **No free previews are ticked yet.** Suggested to the owner: the first lesson ("What workflow automation is, and
  where AI fits") and the first lab.

Screenshots: `cb12-live-{course,lesson,lab}-{desktop,phone}.png`.
