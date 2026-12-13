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
