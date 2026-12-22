# AI course studio (Phase 8)

Admin → Courses → **New course with AI**: type a topic, approve an outline, and the LMS writes the lessons,
quizzes, lab guides and narration scripts, then renders narrated videos on GitHub Actions. Everything lands
as a **draft course**; nothing publishes itself. Plan and decisions: `BLUEPRINT.md` → Phase 8. Items:
`TRACKER.md` → Phase 8.

## Decisions this is built on (owner, 12–13 Dec 2026)

- Text runs only on models the **Azure credit** pays for: `gpt-5-5` (GPT-5.5, main) and `gpt-4.1-mini`
  (light), both deployments on the Azure OpenAI resource `webmagic-ai`, reached through the existing
  Admin → AI Models connection. No card spend, no Claude.
- Course generation has its own **spend stop** in the LMS: default ₹5,000 per billing period (the credit renews
  on the **10th**), plus a daily stop (default ₹1,500). The website must never lose its share of the credit.
- Narration: **Kokoro `am_fenrir`** (free, CPU). Video: scene templates rendered by headless Chromium + ffmpeg
  on GitHub Actions in the **public** repo `webmagicinformatica/wm-course-renderer` (engine code only).
- Branding in videos: **WebMagic Informatica**. YouTube channel: **dabeer.ai** (uploads come later, Phase 8B-3).
- Style rules come from the owner's course repo (`dab8106/dabeer-ai-course`: `CLAUDE.md`, `briefs/script-brief.md`,
  `docs/explainer-video-playbook.md`): classroom not promo, calm, no "!", varied openings, no lesson/module
  numbers on screen or in narration, ~145 spoken words a minute, concept-lesson shape.

## How it works

```
Admin: topic, audience, level, lessons, minutes, notes
  └─ outline step (gpt-5-5) ──► outline JSON (sections → items: lesson | lab, each with goals)
Admin edits / approves outline
  └─ draft Course + Sections + Lessons (TEXT) + Quizzes created
     └─ per item, one step at a time (worker loop, state in DB, survives restarts):
        lesson: script (gpt-5-5) → review+fix (gpt-5-5) → scene plan (gpt-5-5) → reading text (light)
                → quiz (light) → write into the Lesson / Quiz rows
        lab:    lab guide (gpt-5-5) → review (gpt-5-5) → Lesson (TEXT) with the guide
Admin: Render videos (per lesson or all) ──► GitHub workflow_dispatch(render_id)
  runner ─ GET /api/course-studio/render/{id}/job (HMAC) ─► script + scene plan + branding + upload SAS
  runner ─ Kokoro → timeline → Chromium frames → ffmpeg mix → PUT MP4 + WebVTT captions to Blob
  runner ─ POST /api/course-studio/render/{id}/callback (HMAC) ─► lesson becomes a VIDEO lesson
```

Every AI call is logged with its tokens and cost (`ai_usage_log`); before each call the worker checks the
daily and period stops and pauses the job ("Paused: monthly AI limit reached") instead of failing.

## Data model (migration `course_studio`)

- `course_studio_settings` (one row): `enabled`, `provider_id` (FK `ai_providers`, null = active provider),
  `main_model` (default `gpt-5-5`), `light_model` (default `gpt-4.1-mini`), `period_cap_inr` (5000),
  `daily_cap_inr` (1500), `billing_day` (10), `usd_inr` (90), `prices` JSON
  `{model: {"in": usd_per_1M, "cached_in": ..., "out": ...}}` (defaults: gpt-5-5 5/0.5/30, gpt-4.1-mini
  0.4/0.1/1.6), `brand_name` ("WebMagic Informatica"), `style_notes` (text the admin can add to every
  prompt), render: `render_repo` ("webmagicinformatica/wm-course-renderer"), `render_workflow`
  ("render.yml"), `encrypted_github_token`, `encrypted_render_secret`, `render_enabled`.
- `course_gen_jobs`: topic, audience, level, target_lessons, target_minutes, notes, `status`
  (`outlining`, `outline_ready`, `building`, `paused`, `done`, `failed`, `cancelled`), `outline` JSON,
  `course_id` (set on approve), `error`, `pause_reason`, cost/tokens totals, `created_by`, timestamps.
- `course_gen_items`: `job_id`, `section_index`, `position`, `kind` (`lesson` | `lab`), `title`, `goals`,
  `step` (next step to run), `status` (`queued`, `running`, `done`, `failed`), `attempts`, outputs
  (`script` JSON, `scene_plan` JSON, `body_md`, `quiz` JSON, `lab_md`, `review_notes`), `lesson_id`,
  `quiz_id`, render fields (`render_status`: `none`/`queued`/`rendering`/`done`/`failed`, `render_id`,
  `video_blob`, `captions_blob`, `video_seconds`, `render_error`, `youtube_video_id`), cost/tokens.
- `ai_usage_log`: `created_at`, `purpose`, `model`, `input_tokens`, `cached_tokens`, `output_tokens`,
  `cost_inr`, `job_id`, `item_id`.

## Script format (shared with the renderer)

`script` follows the course repo's `script.json` (`docs/explainer-video-playbook.md` §4):
`{"id","title","subtitle","lines":[{"id","scene","emo","text","cap"?,"say"?,"pre"?,"post"?}]}`.
`scene_plan`: `{"scenes":[{"id","template","title"?,"items"?:[...],"code"?,"cues":[{"line","keyword","action"}]}]}`
with templates `title`, `bullets`, `diagram`, `code`, `compare`, `quiz`, `recap`, `outro`. The renderer
validates both and falls back to `bullets` for anything it doesn't know.

## Render API (runner ↔ LMS)

- Host: `https://api.webmagicinformatica.com` (the website host doesn't proxy `/api`).
- Auth: header `X-Render-Signature: hex(HMAC-SHA256(render_secret, METHOD + "\n" + render_id + "\n" + ("job" |
  "callback") + "\n" + unix_ts + "\n" + sha256_hex(body)))` and `X-Render-Timestamp`. A signature fits one request
  only (method, endpoint, body), and is rejected if older than 10 minutes. The same secret is the repo secret
  `RENDER_SHARED_SECRET` in `wm-course-renderer`. The workflow input is only the `render_id` (a UUID).
- `GET /api/course-studio/render/{render_id}/job` → `{lesson_title, course_title, brand, script, scene_plan,
  voice: "kokoro:am_fenrir", upload: {video_put_url, captions_put_url}}` (write-only SAS, 6 h).
- `POST /api/course-studio/render/{render_id}/callback` `{status: "rendering"|"done"|"failed", seconds?,
  error?, run_url?}`. On `done` the lesson becomes `VIDEO` with `video_provider = S3` pointing at the blob;
  playback uses a short-lived read SAS, signed only for `course-studio/…/<uuid>.mp4` blobs.
- Renders that don't report back within 150 minutes are marked failed by the worker's sweep.

## Owner setup (one time)

1. Admin → AI Models: the Azure connection to `webmagic-ai` stays active (it already is). The studio uses the
   same key with the deployment names above.
2. For videos: a fine-grained GitHub token for `wm-course-renderer` with **Actions: read and write**, pasted in
   Course studio settings (stored encrypted). The render secret is generated by the LMS and shown once to
   paste as the repo secret `RENDER_SHARED_SECRET`.

## Course editor integration (8b)

Admin only, and only when the studio is on. All routes are under `/api/admin/course-studio`. Migration
`e2b8d4f6a1c3` (down `d9e3b7a1c5f2`).

### Data

- `course_gen_jobs.kind`: `course` (from a topic, as before), `section` (Add section with AI) or `editor` (one
  per course, holding actions started in the editor; created already approved, status `building`/`done`).
- `course_gen_jobs.section_id`: for `section` jobs, the section created when the first lesson is written.
- `course_gen_items.mode`: `create` (placeholder lesson, as before), `fill` (existing lesson, full write),
  `video` (existing lesson text → script → review → scene plan → render) or `improve` (proposal only).
- `course_gen_items.proposal_md`: the Improve proposal, kept until the admin keeps or discards it.
- **One item per lesson.** An action on a lesson reuses the most recent item with that `lesson_id` in any job
  of the course (so script, scene plan and video stay together). If there is none, it creates one in the
  course's editor job. It is refused (409) while that item is `running`, or when it's queued for another mode.
- **Steps:**
  - `create` / `fill`: script, review_fix, scene_plan, body_md, quiz, write.
  - `video`: script_from_text, review_fix, scene_plan, render. The render step dispatches when rendering is set
    up; otherwise it finishes with render_status `none` and a note.
  - `improve`: improve, done.
- **Context for an existing lesson** comes from the database: course title, its section's title, the titles
  of the lessons before and after, and the current lesson text as plain text (HTML stripped, cut to about
  6,000 words).
- **`section` jobs:**
  - The outline is one section (same Outline shape, `sections` of length 1). The prompt lists the course's
    existing section and lesson titles so it doesn't repeat them.
  - On approve, items are created with `lesson_id = null`. `step_write` creates the Section (appended at the
    end) on first write, and each Lesson plus SectionLesson (order = item position) when that lesson is
    written. So a published course never shows empty lessons.
- **"Empty" lesson:** no `video_url`, no images, video, embeds, code blocks or tables, and the text of
  `body_content` with tags stripped is under 200 characters. Fill checks this again before its first AI step
  and before writing; if the lesson has content by then, the item fails ("This lesson has content now; use
  Improve instead").
- **Improve** is refused (409) when the lesson has images, video or embeds, or more than 6,000 words, since
  Keep replaces the whole body. Links reach the model as `[text](url)`.
- A `running` item is never reused (409). If the course's editor job is paused by an admin, new actions get
  409 "AI work on this course is paused; resume it first". A cancelled editor job is left as it is and a new
  one is made.

### API

```
GET  /courses/{course_id}/ai
  → { enabled, render_enabled,
      lessons: { "<lesson_id>": LessonAI },
      active: { items_total, items_done, items_failed, items_running, cost_inr, paused_reason|null,
                job_ids: [uuid] },            # jobs of this course still outlining/building/paused
      section_jobs: [ { id, status, brief, outline|null, error|null, cost_inr } ],   # not done/cancelled
      empty_lesson_ids: [uuid],
      estimate_inr: { fill_per_lesson, video_per_lesson, improve_per_lesson } }
LessonAI = { item_id, job_id, kind, mode, status, paused, step, error, render_status, render_error,
             render_run_url, video_seconds, has_proposal, cost_inr, updated_at }
# kind: lesson | quiz | lab. status "stopped": queued in a cancelled or stopped job, so it will never run and
# the lesson isn't locked (any action moves it to the editor job). paused: "admin" | "limit" | null, the item's
# job's pause; only "admin" refuses new actions.

POST /courses/{course_id}/lessons/{lesson_id}/ai   { action: "write"|"improve"|"video", feedback?: str }
  → LessonAI           # write = fill mode; 409 with a readable detail when not allowed
GET  /courses/{course_id}/lessons/{lesson_id}/ai/proposal   → { html, current_html, notes|null }
  # both html and current_html are sanitised (current_html with clean_rich_html)
POST /courses/{course_id}/lessons/{lesson_id}/ai/proposal/keep     → LessonAI   # writes sanitized HTML
POST /courses/{course_id}/lessons/{lesson_id}/ai/proposal/discard  → LessonAI
POST /courses/{course_id}/ai/fill-empty   { limit?: int (1–100, default 50) }
                                          → { queued: int, lesson_ids: [uuid], remaining: int }
                                          # remaining = empty lessons still left unqueued
POST /courses/{course_id}/ai/sections     { brief: str (3–500), lessons: 2–12, include_lab: bool,
                                            minutes?: 3–20 }  → JobDetail (kind "section", status "outlining")
# Section outline edit/approve and pause/resume/cancel reuse /jobs/{id}/outline, /approve, /pause, /resume, /cancel.
```

`JobDetail` and `JobListItem` gain `kind`. Creating a course from a topic (`POST /jobs`) is unchanged.

### UI

- **New course** (`/instructor/courses/new`): two cards, **Blank course** (the current form) and **Start with
  AI** (the topic form, admin and studio on only).
  - Starting goes to `/instructor/courses/new/ai/{job_id}`, which shows the outline status, the outline editor
    and Approve. Approve opens the course editor's Curriculum tab.
- **Course editor, Curriculum tab:**
  - A progress banner (done/total, spend, Pause/Resume) refreshes while work is running.
  - The tree shows a badge per lesson (writing, queued, video rendering, proposal ready, failed).
  - Actions above the tree: **Fill N empty lessons with AI** (confirm with the estimate) and **Add section
    with AI** (opens `?item=ai-section`).
  - Lesson pane, **AI** panel: Write with AI (empty lessons), Improve (note → proposal → Keep/Discard with a
    side-by-side or stacked preview), Make video / Re-render (with a warning when a video exists), status,
    error and retry, and a link to the item page (script, review notes, scene plan).
- **Removed:** the Courses → AI course studio tab, the studio job list and the "New course with AI" buttons,
  which now point to New course → Start with AI. Settings → AI course studio is the old settings page.
  `/admin/course-studio` redirects to settings. `/admin/course-studio/{id}` redirects to the course editor
  (or to the new-course AI page while the outline isn't approved). The item page stays.

## Paths and certifications (8c)

Admin only, studio on. Under `/api/admin/course-studio/paths`. Migration `f3c9e5a7b2d4` (down `e2b8d4f6a1c3`).
Table `ai_path_proposals`: id, kind (`path`|`certification`), action (`build`|`improve`|`domains`),
target_id (null for build until applied), goal, audience, level, status
(`queued`|`running`|`ready`|`failed`|`applied`|`discarded`), error, proposal JSON, cost_inr, created_by,
created_at, updated_at.

The studio worker runs queued proposals: one main-model call each, through `studio_call` (same limits and usage
log, purpose `path_build` / `path_improve` / `cert_domains`).

- **Course matching:** the prompt gets every PUBLISHED or COMING_SOON course (plus the target's own courses) as
  `{id, title, status, short description, section titles}` (courses have no level). For `domains`, it also gets
  lesson ids and titles for the track's own courses and the 5 others whose titles best match the exam (at most
  400 lesson titles in all). Any course or lesson id in the reply that isn't in that list is dropped.
- **Descriptions** are written as Markdown (the improve prompt sends the current description as plain text) and
  saved as HTML through `markdown_to_html`. The admin create/PATCH routes for paths and certifications also clean
  `description` with nh3 (`app/core/rich_text.py`, the tags the rich-text editor produces).
- **Spend stops:** a proposal held by a stop stays `queued` with the reason in `error` ("Paused: …") and is tried
  again at most once a minute. A reply that can't be used is retried; after 3 attempts the status is `failed`.
  `cost_inr` includes calls that were billed but cut off or refused.

```
POST /proposals  { kind, action, goal?: str, audience?: str, level?: str, target_id?: uuid }
  # build needs goal; improve and domains need target_id (domains: certification only)  → Proposal
GET  /proposals/{id} → Proposal
GET  /proposals?target_id=&kind=&action= → [Proposal]   (latest first, last 20)
Proposal = { id, kind, action, target_id, goal, status, error, cost_inr, created_at, proposal|null }

proposal (build) = { title, description, audience, prerequisites, outcomes: [str], faqs: [{question, answer}],
  courses: [{course_id, title, stage, reason}],
  missing: [{title, reason, stage, level, after_course_id|null, job_id|null, course_id|null}],
  # course_id: set when that missing course's job is approved before the proposal is applied
  certification?: { exam_duration, exam_questions, exam_fee, exam_delivery, official_url,
                    exam_domains: [{name, weight}] } }        # certification only
  # certifications have no audience/prerequisites/outcomes: "" and [] for them
proposal (improve) = { fields: { description?, audience?, prerequisites?, outcomes?, faqs? },   # never empty values;
  # certification: description and faqs only
  order: [{course_id, title, stage}], gaps: [{title, reason}] }
proposal (domains) = { source_url|null, domains: [{ name, weight, covered_by: [{course_id, course_title,
  lesson_id|null, lesson_title|null}], uncovered: bool }] }

POST /proposals/{id}/apply  { keep?: [field names], order?: bool, course_ids?: [uuid], copy?: Copy }  → { kind, target_id }
  # keep left out = every field. Build field names: description, audience, prerequisites, outcomes, faqs,
  #   certification (exam facts + domains); the title is always used.
  # build: creates a DRAFT path (kind TECHNOLOGY) / certification with the kept copy and the chosen courses;
  #   course_ids sets which courses and their order (stages from the proposal, or copy.stages);
  #   courses already made from "missing" entries are added after their after_course_id
  # improve: updates only the kept fields; with order=true the suggested courses come first in the suggested
  #   order and stages (new ones added), courses it leaves out stay after them (nothing is removed)
  # domains: writes exam_domains [{name, weight_percent, course_id}] (course_id: the one already on file for
  #   that name, else the first covering course in the track); facts_checked_on is not set; 409 with no domains
Copy (build only; the review screen's edits) = { title?, description?: Markdown or plain text, audience?,
  prerequisites?, outcomes?: [str], faqs?: [{question, answer}],
  certification?: { exam_duration?, exam_questions?, exam_fee?, exam_delivery?, official_url?,
                    exam_domains?: [{name, weight}] },        # merged over the proposal's facts
  stages?: { "<course_id>": "stage" } }
  # given values replace the proposal's and are saved even if not in keep
POST /proposals/{id}/discard   → Proposal   # 409 when running, applied or discarded
POST /proposals/{id}/missing/{index}/course   → { job_id }   # same job_id when called again
  # starts a studio course job (topic = title, audience/level from the proposal) linked to the
  # path/certification; when that job is approved its new draft course is appended to the path at the
  # suggested stage, after after_course_id (job.link JSON {kind, target_id|null, stage, after_course_id,
  # proposal_id, missing_index})
# Creating a proposal or a missing course returns 409 while the studio is switched off.
```

**UI** (in the existing editors under Learning → Paths & Certifications):
- **New path / new certification:** a **Start with AI** card with the goal, audience and level. The proposal
  review shows editable copy, a course list with stages (tick to include, drag or arrows to order), and missing
  courses, each with **Create with AI**. **Create** saves a draft and opens the normal editor.
- **Existing path or certification:** an **Improve with AI** panel with a field-by-field current vs suggested
  view, **Keep** per field, the suggested order and gaps.
- **Certification:** an **Exam domains** panel with **Map with AI** showing each domain, its weight, the covering
  course or lesson (links into the course editor) and uncovered domains. Each uncovered domain has **Add section
  with AI** on a chosen course (opens 8b).

## Video pipeline (8d)

An external pipeline gives text-only lessons a narrated video without touching the Azure credit: a daily scheduled
Claude session claims lessons and writes scripts (committed to `wm-course-renderer` as jobs), a daily GitHub Actions
run renders them, uploads the MP4 + WebVTT to Blob through write links from the LMS, attaches them, and (once YouTube
is set up) uploads to YouTube and switches the lesson over. **No AI calls anywhere in the LMS side.** It works whether
or not the studio's `enabled` setting is on.

What the token can do, exactly: claim lessons that have no video and are used only in coming-soon, draft or published
courses; upload and attach a video to a lesson it holds a live claim on; re-render its own Blob video for 3 days after
attaching it, and switch that Blob video to YouTube once, at any age; list empty coming-soon/draft courses and import an outline into
one. It can't publish anything, change course status, or touch a lesson whose video someone else added. A video is
attached to the **lesson**, so it shows everywhere that lesson is used (the claim skips lessons that are also used
in an archived course).

Code: `app/api/routes/video_pipeline.py` (pipeline API), `app/services/video_pipeline.py` (token, queue, claims,
counts), admin routes in `app/api/routes/course_studio.py`, UI `frontend/src/components/admin/course-studio/video-pipeline-card.tsx`
(Settings → AI course studio → Video pipeline). Tests: `backend/tests/test_video_pipeline_db.py`.

### Data (migration `a7d3e9b5c1f8`)

- `course_studio_settings`: `pipeline_token_hash` (sha256 hex of the token; the token itself is never stored),
  `pipeline_token_hint` (its last 4 characters), `pipeline_course_ids` (JSON list of course UUID strings, priority
  order, default `[]`).
- `video_pipeline_lessons`: `lesson_id` (PK, FK `lessons` ON DELETE CASCADE), `claimed_at`, `status`
  (`claimed` | `blob` | `youtube` | `released`), `upload_id` (latest Blob upload, nullable), `youtube_id`,
  `attached_at`, `updated_at`.

### Auth

- Header `X-Pipeline-Token: wmp_…`. The LMS compares `sha256(token)` with the stored hash (`hmac.compare_digest`).
  Missing header, wrong token or no token configured → `401 {"detail": "Bad pipeline token"}`.
- Admin: `POST /api/admin/course-studio/pipeline-token` → `{token}` (shown once; replaces any old token at once),
  `DELETE` same path → 204 (revoked). `GET /api/admin/course-studio/settings` adds `has_pipeline_token`,
  `pipeline_token_hint` (read-only) and `pipeline_course_ids`; `PUT` accepts `pipeline_course_ids` (omitted or null keeps
  the saved list; duplicates dropped; an id that isn't a course → 422).
- `GET /api/admin/course-studio/pipeline-status` (admin): the same five numbers as `/status` plus
  `courses: [{id, title, status, remaining_lessons}]` (every coming-soon/draft/published course, queue order).
- Rate limits (per client IP, per hour): 3000 across the API; claim 120, release/upload/attach 600, courses/empty 120,
  outline 60, status 600. Over the limit → 429 with `Retry-After`.

### API (prefix `/api/video-pipeline`, all need the token)

```
POST /claim                       body {limit?: 1–50 = 10, course_id?: uuid}   (body optional)
  → 200 {lessons: [{lesson_id, title, course_id, course_title, course_slug, course_url,
                    section_title, section_index, lesson_index, text, prev_title, next_title}]}
  - Eligible: the lesson sits (SectionLesson → Section) in a COMING_SOON, DRAFT or PUBLISHED course (never ARCHIVED),
    has no video_url, its body has ≥ 200 characters of plain text (html_to_text), and it isn't claimed: no row,
    status "released", or claimed_at older than 7 days. Lessons also linked to a course outside those three statuses
    (e.g. ARCHIVED) are skipped.
  - Order: courses in pipeline_course_ids order first; then COMING_SOON, DRAFT, PUBLISHED, each by created_at;
    within a course by section order, then lesson order. A lesson used in several courses comes once (first place).
  - course_url = {FRONTEND_BASE_URL}/courses/{slug} (https://webmagicinformatica.com in production).
  - section_index and lesson_index are 1-based (lesson_index counts lessons only, within its section).
  - text: plain text (links as [text](url), code fenced with ```), at most 30,000 characters.
  - prev_title / next_title: neighbouring lessons in the same course across sections, null at the ends.
  - Each returned lesson gets a row (status "claimed", claimed_at now, upload_id cleared). Concurrency-safe: lesson rows are locked
    FOR UPDATE SKIP LOCKED and the claim is an upsert whose WHERE re-checks the hold, so two claims never return the
    same lesson. Fewer than `limit` (or []) means nothing else is eligible right now.

POST /lessons/{lesson_id}/release → 200 {released: true}
  - 404 if the lesson doesn't exist or was never claimed; 409 if its pipeline video is attached and still on the lesson.

Claim rules for upload and attach ("live claim" = row status "claimed" with claimed_at in the last 7 days):
  - No video on the lesson: upload and Blob attach need a live claim and the lesson used only in coming-soon, draft
    or published courses; YouTube attach needs row status "claimed" or "blob". Otherwise 409 "Claim this lesson
    first: …" or 409 "This lesson isn't only in coming-soon, draft or published courses, …".
  - The lesson's video is its own pipeline Blob: a new upload or Blob attach only while the row was attached within
    the last 3 days, or is still a live claim; otherwise 409 "…attached more than 3 days ago…". The YouTube attach
    that replaces it is allowed at any age, once: after it the row is `youtube` and further attaches get 409.
  - Any other video: 409 "This lesson already has a video."

POST /lessons/{lesson_id}/upload  → 200 {upload_id, video_put_url, captions_put_url, chapters_put_url, expires_at}
  - Write-only SAS links (2 h) for video-pipeline/{lesson_id}/{upload_id}.mp4, .vtt and .chapters.vtt (chapters
    optional: a WebVTT file with one cue per chapter, the title on the line after the timing). PUT each file with
    header `x-ms-blob-type: BlockBlob` (and `x-ms-blob-content-type: video/mp4` / `text/vtt`).
  - 404 unknown lesson; 409 per the claim rules above. Stores upload_id; the previous upload's files are deleted
    after the commit unless a lesson's video still points at them.
  - 503 if Blob storage isn't configured on the LMS.

POST /lessons/{lesson_id}/attach  → 200 {attached: true, video_url}
  body {source: "blob", upload_id, duration_seconds?: 1–36000}
    - upload_id must equal the latest one from /upload (else 409). The .mp4 must exist, be non-empty and have content
      type video/mp4 (else 409 "The video wasn't uploaded."). Sets type VIDEO, video_provider S3,
      video_url = bare Blob URL of the .mp4 (learners get a signed link, captions from the .vtt). Status "blob".
      An earlier pipeline Blob upload it replaces is deleted (mp4, captions and chapters).
  body {source: "youtube", youtube_id: ^[A-Za-z0-9_-]{11}$, duration_seconds?: 1–36000}
    - Sets type VIDEO, video_provider YOUTUBE, video_url = https://www.youtube.com/watch?v={id}. Status "youtube".
      Deletes this lesson's pipeline Blob mp4 + vtt + chapters.vtt (current video and latest upload; missing blobs
      ignored).
      Needs a row with status "claimed" or "blob" (so never on an unclaimed lesson).
  - Both: 404 unknown lesson; 409 per the claim rules above; duration_seconds kept when omitted; 422 on a bad body.
  - The video goes on the lesson itself, so it shows in every course that uses the lesson.
  - Blob files are only ever deleted when no lesson's video_url still points at them.

GET /courses/empty → 200 [{course_id, title, slug, status, description (plain text), who_this_is_for,
                            prerequisites, learning_outcomes, tags: [names], category: name | null}]
  - COMING_SOON or DRAFT courses with zero sections, oldest first.

POST /courses/{course_id}/outline → 201 {sections: [{id, title, lesson_ids: [...]}]}
  body {sections: 1–40 × {title ≤ 200, lessons: 1–40 × {title ≤ 200, body_markdown ≤ 60000, minutes?: 1–120}},
        description_markdown?: ≤ 20000}   (at most 300 lessons in total, else 422)
  - 404 unknown course; 409 unless the course is COMING_SOON or DRAFT and has zero sections.
  - One transaction: Section (order 0, 1, …), Lesson (type TEXT, instructor = the course's instructor,
    body = markdown_to_html(body_markdown), sanitised; duration_seconds = minutes × 60 or null) and SectionLesson
    (order 0, 2, 4, … leaving odd slots for quizzes), in the order given. Titles are trimmed.
  - The course description is set from description_markdown (as safe HTML) only if it is empty now.

GET /status → 200 {claimed, attached_blob, attached_youtube, remaining_lessons, empty_courses}
  - claimed: rows "claimed" within the last 7 days; attached_*: rows "blob" / "youtube"; remaining_lessons: lessons
    eligible for /claim now; empty_courses: as /courses/empty.
```

### Captions and playback

`storage.playable_video_url` / `playable_captions_url` sign (read SAS, 6 h, served type forced to `video/mp4` /
`text/vtt`) both `course-studio/{uuid}/{uuid}/{uuid}.mp4`
and `video-pipeline/{uuid}/{uuid}.mp4` in our own container, unsigned URLs only (lower-case UUIDs, exact pattern);
captions are the same name with `.vtt`, and `playable_chapters_url` signs the same name with `.chapters.vtt`
(`storage.chapters_blob_name`). Anything else (YouTube, other hosts, other paths) is returned unchanged / no
captions / no chapters. `LessonPublicRead` carries `captions_url` and `chapters_url` (None unless `video_provider`
is S3). There is no existence check per request: a lesson without a chapters file gets a link that 404s, and the
player then shows no chapters. Fetching the chapters file and loading captions (`crossOrigin="anonymous"`) both need
the Blob container's CORS to allow GET from the site's origin.

### Other languages (9c, Hindi)

`lesson_video_tracks` holds other-language versions of a lesson's video (unique per lesson and `lang`; `VIDEO_TRACK_LANGS`
in `models/course.py` lists the languages, today `hi`). English stays `Lesson.video_url`.

| Endpoint (pipeline token) | Rules |
|---|---|
| `POST /api/video-pipeline/lessons/{id}/tracks/{lang}/upload` | 404 for an unknown language. 409 unless the lesson's own video is its pipeline Blob upload and it is only in courses the pipeline works on. Returns the same `UploadOut` as the English upload (`video-pipeline/<lesson>/<upload>.mp4`, `.vtt`, `.chapters.vtt`); an earlier unused link's files are deleted. No claim needed. |
| `POST …/tracks/{lang}/attach` `{upload_id, duration_seconds}` | 409 unless `upload_id` is the track's latest and the `.mp4` was uploaded as video/mp4. Replaces an earlier Hindi video and deletes its files; the English video is never touched. |

`LessonPublicRead.video_tracks` lists `{lang, label, video_url, captions_url, chapters_url, duration_seconds}` with
signed links, only when the lesson's own video is one of our Blob videos. The renderer side (script files, voice,
planner) is in the renderer's README, "Hindi narration".

### Lab videos (P9-30)

Recorded lab walkthroughs (Azure Foundation first, English and Hindi) go on the **lab** through the same token,
rate limits and Blob rules as lessons. Code: the "lab walkthrough videos" part of `app/api/routes/video_pipeline.py`;
tests `test_lab_videos_upload_attach_replace_and_tracks` in `backend/tests/test_video_pipeline_db.py`.

**No claim for labs.** Lessons are claimed because the pipeline picks them from a queue and gets their text to write
a script. Labs are never picked by the LMS: the renderer's job files name each lab by id (from the course's catalog
`labs[].id`), and the rules below stop it from touching any video someone else set. The lab row is locked
(`FOR UPDATE`) during upload and attach, and attach must name the latest `upload_id`, so two runs can't mix files.

Data (migration `d8b3f6a2c9e4`): `video_pipeline_labs` (`lab_id` PK → `labs` ON DELETE CASCADE, `upload_id`,
`attached_at`, `updated_at`) and `lab_video_tracks` (same columns as `lesson_video_tracks`, unique `lab_id`+`lang`).
Blobs: `video-pipeline/labs/{lab_id}/{upload_id}.mp4` with `.vtt` and `.chapters.vtt`; `storage.playable_*_url`
signs this pattern too.

```
POST /labs/{lab_id}/upload  → 200 UploadOut {upload_id, video_put_url, captions_put_url, chapters_put_url, expires_at}
POST /labs/{lab_id}/attach  body {upload_id, duration_seconds?: 1–36000, source?: "blob"} → 200 {attached: true, video_url}
POST /labs/{lab_id}/tracks/{lang}/upload  → 200 UploadOut
POST /labs/{lab_id}/tracks/{lang}/attach  body {upload_id, duration_seconds?} → 200 {attached: true, video_url}
```

- 404 unknown lab (or language). 409 "This lab already has a video." when its video isn't its own pipeline upload;
  409 "…attached more than 3 days ago…" when it is but the 3-day replace window has passed (an admin clears the
  URL in the lab editor to let the pipeline record it again); 409 "This lab isn't attached only to coming-soon,
  draft or published courses…" when it is in no course, or also in an archived one.
- Attach: the `.mp4` must exist as `video/mp4` (else 409 "The video wasn't uploaded."); sets `video_provider` S3,
  `video_url` = bare Blob URL, `duration_seconds` when sent. A replaced upload's three files are deleted; files any
  lesson, lab or track still points at are never deleted. YouTube attach isn't offered for labs.
- Tracks: 409 until the lab's own video is its pipeline upload ("the English video comes first"); replaceable at
  any time; the English video is never touched.
- Learners: `GET /api/labs/{id}/content` (after `authorize_lab_access`: preview, or enrolled/pass/admin) returns
  the signed `video_url`, `captions_url`, `chapters_url` and `video_tracks`, like `LessonPublicRead`, but only when
  the URL is the lab's **own** `video-pipeline/labs/<lab id>/…mp4` (any other URL is returned unsigned, so a lab
  can't be used to hand out links to a paid lesson's video).
- Stale tracks: a pipeline attach on a lab with no video, and clearing or changing the URL in the lab form, delete
  the lab's tracks (and the old files, through `services/video_pipeline.delete_unused_blobs`). The catalog's
  lab list never carries a video. The lab page passes them to `VideoEmbed` (resume key `lab-<id>`).
- Admin: `LabRead` adds `video_languages` (e.g. `["hi"]`); the lab form shows "Walkthrough from the video pipeline,
  in English and Hindi" under the URL. `PATCH /api/content/labs/{id}` with the same URL keeps provider S3 and the
  exact duration (the form sends YOUTUBE and whole minutes); `PATCH /api/content/lessons/{id}` does the same for a
  lesson's S3 video (pipeline or studio). Both lock the row like the pipeline does.

## Video player (8e)

Our own Blob videos play in the site's player (`frontend/src/components/lesson-viewer/video-player/`); YouTube
links keep the YouTube iframe. `VideoEmbed` (`video-embed.tsx`) is still the entry point and picks the player for
`https://…/*.mp4|webm` URLs. The lesson page passes `captionsUrl`, `chaptersUrl`, `lessonId`, the lesson and course
titles; the lab page passes the same, from the lab's content (resume key `lab-<id>`, P9-30). With `languages` (the lesson's
`video_tracks`) the player shows an **EN / हि** button: switching maps the position by chapter (`mapPosition`: same
chapter, same share of it; without chapters, the same share of the video), remembers the choice
(`wm-player-lang`) and keeps a resume point per language (`wm-video-resume:<id>:hi`).

| File | What it does |
|---|---|
| `video-player.tsx` | The player: state, video events, shortcuts, gestures, Media Session, resume, captions overlay, control bar. |
| `seek-bar.tsx` | ARIA slider: played and buffered ranges, chapter marks, hover/drag tooltip (time + chapter). |
| `menu.tsx` | The speed, chapters and language popup menus (`role="menu"`, arrow keys, Esc). |
| `vtt.ts` | Time formatting and the WebVTT chapters parser. |
| `icons.tsx` | Control icons. |

- **Controls:** play/pause, ±10 s, volume + mute (wide players), time and current chapter, chapters menu, captions
  on/off, speed (0.75–2×), picture-in-picture (where `document.pictureInPictureEnabled`), fullscreen on the wrapper
  (iPhone falls back to the video's own fullscreen). They hide after 2.5 s without movement while playing.
- **Layout:** the wrapper is a size container. Under 42rem of player width (phones) the play/±10 buttons move to
  the middle and the volume slider is hidden; captions hide while those centre buttons show.
- **Shortcuts** (player focused or fullscreen, never just hovered; captured before the lesson's ←/→ navigation): Space/K,
  J/L ±10 s, ←/→ ±5 s, ↑/↓ volume, F, C, M, Shift+< / Shift+> speed, Shift+N next item (VP-01). On the seek bar also Home/End/PageUp/PageDown.
- **Phones:** tap shows/hides controls, double-tap the left/right third skips ∓10 s with a ripple.
- **Resume:** `localStorage["wm-video-resume:<lessonId>"]` (whole seconds), saved every 5 s, on pause and when the
  page hides. Not restored under 5 s or within the last 10 s; cleared at the end and by **Start over**. Speed,
  volume, mute and captions on/off are remembered across lessons (`wm-player-*`). Captions start **off** until the
  learner turns them on (owner, 13 Dec); the renderer no longer draws captions into the picture.
- **Refresh-safe:** the first signed URLs are kept for the lesson, so a `router.refresh()` (e.g. marking the
  lesson done) doesn't restart playback; new URLs are taken only when the file path changes or after an error.
- **Errors:** an expired link (SAS `se=` passed) shows "This video link has expired" with **Reload**
  (`router.refresh()`, then back to the last position); other load errors show **Try again**.
- **End:** fires `VIDEO_ENDED_EVENT` on `window` (Complete & continue listens), then shows a Replay button.
- **Chapters:** fetched from `chaptersUrl` and parsed by `parseChapters`; a failed fetch or empty file shows no
  chapter UI.
- **Captions:** the `<track>` is kept in `hidden` mode and its active cues are drawn by the player (styled, scales
  with the player, shows in fullscreen). In iPhone native fullscreen the track is switched to `showing` instead.
- **Download:** `controlsList="nodownload"`, no context menu on the video, and links that expire. There is no
  watermark: it was built and then removed at the owner's request (13 Dec).

- **Next item (VP-01):** `next` prop (`PlayerNext` from `lib/curriculum.ts` `playerNext()`, the page's next
  curriculum item; null on the last). Wide players: a Next button after ±10 s; phone-sized: a "Next" pill top right
  while the controls show; Shift+N. "Up next" card top right in the last 15 s (past half way) and at the end, with
  a polite screen-reader announcement. Locked (not enrolled, not a free preview) shows a lock and "Enroll to unlock".
  Going next writes `sessionStorage["wm-player-next"]` (`href`, `at`, `fullscreen`); the next page's player reads it
  once (10 s, same path), autoplays and, if it was in element full screen, calls `requestFullscreen()` (works while
  the click or key press is still a live user activation, 5 s in Chromium/Firefox); refused → "Continue in full
  screen" button for 8 s. The next href is prefetched once in full screen or when the card shows. iPhone (native
  video full screen only): on `ended` with a next item the player calls `webkitExitFullscreen()`; Media Session
  `nexttrack` goes next, registered only after `ended` (on iPhone it would replace the ±10 s lock-screen buttons). Going next doesn't mark the lesson done.

### Owner setup

1. Settings → AI course studio → Video pipeline → **Generate token**. Save it as the GitHub secret
   `LMS_PIPELINE_TOKEN` in `webmagicinformatica/wm-course-renderer`, and in Claude's credential form (host
   `api.webmagicinformatica.com`, header `X-Pipeline-Token`).
2. Optionally pick the courses that go first ("Courses first" → Save order).
3. **Revoke** stops the pipeline at once; videos already on lessons stay.
