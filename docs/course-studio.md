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
