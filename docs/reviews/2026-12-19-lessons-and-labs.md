# How lessons and labs are made: review and improvements (19 Dec 2026)

Scope: `wm-lms` at `cc757ee` and `wm-course-renderer` at `0eedb42`. Two read-throughs of the code, checked against
live data (pipeline status, GitHub runs, `state/published.json`). File references are `path:line`.

## 1. How it works today

### Lessons (text + video)

```
tools/curriculum (Anthropic API, curriculum.yml)  ──PR──▶  data/outlines/<slug>.json
        │                                                  │
        │ assign-ids                                       ▼
        ▼                                   import_course_outline (Actions → "Run a course setup script")
renderer PR: jobs/<course>/<nnn>-<lesson_id>.json   creates COMING_SOON course, sections, lessons (HTML), 10-question
             (+ <nnn>-<id>.hi.json for Hindi)       quiz per section, labs placed after their lesson
        │
        │ claim_video_lessons (admin script) ── lessons must be claimed before upload (7-day hold)
        ▼
daily.yml (01:17 UTC, 30/day): render (Kokoro voice, Chromium frames, ffmpeg) → upload mp4 + vtt + chapters.vtt to
Blob through /api/video-pipeline → attach → state/published.json. Hindi tracks after English.
        │
        ▼
Learner: our own player (chapters, captions, EN/हि switch, resume). Videos are private Blob files, 6-hour signed links.
```

- **Live numbers (19 Dec):**
  - 8 courses have scripts and videos: Azure Foundation plus 7 GitHub/DevOps courses.
  - 471 lesson videos are in Blob, 42 of them with Hindi. None are on YouTube.
  - All 8 courses are still **coming soon**, waiting for their labs (Y-33).
- **The daily render has been idle since 15 Dec.** Every script has a video, so each morning's run renders nothing.
  The pace is set by writing, which is stopped at the Anthropic spend limit (Y-32, P9-20/21/26), not by rendering.
- **Other ways a lesson gets made:**
  - the manual editor;
  - the AI course studio (built, switched off);
  - the pipeline outline endpoint (used once, for Azure Foundation);
  - `update_azure_foundation`;
  - older `create_*_prep` scripts.

### Labs

```
Lab guide (HTML in Lab.description) ← import_course_outline / update_azure_foundation / editor
Recording VM (webmagic-prod-vm01, P9-31): records the portal, blurs, uploads proxy.mp4 + script.json (+ script.hi.json)
        to private Blob lab-recordings/<course>/<lab>/
renderer lab-render.yml (manual dispatch, per lab): needs a hand-written labs/<course>/<lab>/cards.js
        → Kokoro narration → ffmpeg (screen spans + cards + logo overlay) → review/<lab>/run-<n>/
        → if lab_id given: publish.js → /api/video-pipeline/labs/{id}/upload|attach (EN + HI)
Learner: lab page with video, guide, resources; Docker labs also have a browser simulator.
```

- **Scale:** 217 short labs exist across the GitHub courses, and Azure Foundation has 42. **Three** of them have
  cards in the renderer so far.
- **No completion or checking:** a learner can't mark a lab done, and labs don't count toward progress or
  certificates (`services/certificate.py:44-48`). How labs are verified (P8-00c) was never decided.

## 2. What works well

- One renderer makes lessons, Hindi and labs, on free GitHub runners, with no Azure AI credit.
- Videos are private, with signed links that expire. Captions, chapters and Hindi are built in.
- Failed lessons stay pending and retry the next day. Secrets and links are masked in the public logs.
- Job files are checked (`validate-jobs`), and there are 35 pipeline tests.

## 3. Improvements, ranked

### Do now (risk to content or security)

| # | Problem | Evidence | Fix |
|---|---|---|---|
| 1 | **Lesson and lab HTML is stored and shown as-is.** Nothing cleans it on the manual editor, the importer or the Azure script. Only the studio and outline paths clean it. Four different converters exist. | `content.py:205-213`, `text-lesson.tsx:53-57` ("no sanitization pipeline exists yet"), `import_course_outline.py:556,590,684`, `update_azure_foundation.py:159` | One `clean_lesson_html()` (nh3 allowlist), applied on every write path, plus a one-off script that cleans what is stored now. |
| 2 | **Renaming a lab deletes it, and its recorded video with it.** The Azure script matches labs by **title** and deletes any title that isn't in `labs.json`. The importer also matches by title. | `update_azure_foundation.py:114-127`, `import_course_outline.py:528-600` | Match by the stable `key` already in the data (store it on Lab and Lesson). Never delete a lab that has a video: report it instead. |
| 3 | **The database tests never run on PRs.** The CI job starts Postgres but doesn't set `TEST_DATABASE_URL`, so every `*_db.py` suite is skipped: pipeline, importer, Azure script, studio. | `.github/workflows/pr-checks.yml:151`, `backend/tests/conftest.py:10` | Set `TEST_DATABASE_URL`, run the migrations, and fail if any DB test is skipped. |
| 4 | **The internal VM hostname is in public commit history.** 10 renderer commits carry `webmagic-prod-vm01…internal.cloudapp.net` in their trailers. It isn't a secret, but it maps our network. | `git log` in the renderer (e.g. `c9c5b50`, `7cf69ef`) | Stop the VM from writing it (git config on the VM). Rewriting the public history needs a force-push: owner's choice. |
| 5 | **Lab recording runs on the production subscription.** If the credit runs out there, Azure stops the website too. | HANDOFF "Azure lab recording" | Put a budget alert on the VM's resource group and stop the VM by schedule. Better: a separate subscription. |

### Do next (reliability and speed)

| # | Problem | Fix |
|---|---|---|
| 6 | **Render state can drift from the LMS, permanently.** A lost state commit leads to a re-render, the LMS answers 409, and the lesson is recorded `skipped` with no Blob. Its Hindi track is then blocked for good (`jobs.js:161,177,261`). | A `reconcile` step that asks the LMS which lessons have video and fixes `published.json`, run before each plan. |
| 7 | **No way to re-render a published lesson.** Fixing a script means a manual LMS edit and a manual state edit (it happened for the 9 lessons). | A `rerender` input (job paths): the LMS replaces the pipeline's own video at any age, and the old blobs are deleted. |
| 8 | **Claims don't fit the flow.** Scripts are assigned ahead of time, but uploads need a 7-day claim, so a manual `claim_video_lessons` run is needed and lapsed claims fail quietly (P9-27). | Let the pipeline token upload to any lesson that has no video and is in a work course. Drop claims from the daily path. |
| 9 | **Labs have no state, no schema and no retries.** Nothing records which run was published to which lab. `publish.js` uses plain `fetch` with no retry and prints error bodies unredacted. `lab-render` and `lab-publish` can run on the same lab at once. | `state/labs.json` like the lessons; a schema check for `script.json`; reuse `net.request` and `clean()`; one concurrency group per lab. |
| 10 | **Every lab needs a hand-written `cards.js`** (217 + 42 labs, 3 done). The next lab's title is hardcoded in each one. | Generate the cards from the lab's data: title, prerequisites, recap, and the next lab taken from course order. Keep `cards.js` only for overrides. |
| 11 | **Publishing has no readiness check.** One click publishes a course with empty lessons, missing videos or empty lab guides. | A "Ready to publish" checklist in the editor (text, video, quiz per section, lab guide, cover, SEO) that blocks Publish for non-admins and warns admins. |
| 12 | **Labs can't be completed, and don't count.** | Decide P8-00c (below), then add `LabProgress` and include labs in course progress and certificates. |
| 13 | **Kokoro still downloads from Hugging Face** for daily, render and CI. Labs moved to a Blob copy after a 429. | Use the same Blob copy everywhere. |

### Later (clean-up)

- **Remove dead YouTube code** in both repos:
  - the renderer's `youtube.js` and `youtube-auth.js`, the required `youtube` block in every job file (`jobs.js:49-68`), and about 8 tests;
  - LMS YouTube attach and the `youtube` status;
  - the "On YouTube" stat on the pipeline card.
- **Merge the duplicate code:**
  - in the renderer, upload/attach (×3), VTT timestamps (×3), caption chunking (×2), audio mix (×2), the logo (×2), voice lists (×2);
  - in the LMS, lab placement and quiz upserts (×2).
- **Studio:** studio renders get no chapters file (404 on every play). Either add chapters, or retire the studio render path, since the pipeline replaced it.
- **Coming-soon pages** leak signed caption, chapter and Hindi links (`schemas/course.py:506-514`). Preview lessons of draft courses open to anyone (`access.py:214`).
- **CI and docs:**
  - CI skips `totp.test.js` and the lab code. `validate-jobs` runs without `--strict`. The 45-minute sample render runs even on PRs that only add job files.
  - Out of date: the TRACKER header ("Phase 8e, 13 Dec") and Resume notes; `course-studio.md` and the renderer README/script guide still describe YouTube; the renderer README has no lab section; the importer docstring names the wrong repo.
  - Rows to close as superseded: Y-28, P9-19, P8-00c/P8-07 vs P9-28..31.
- **Admin UX:**
  - The lesson form says "YouTube URL" and always saves YOUTUBE (`actions.ts:71,104`), so a pasted Blob link won't play.
  - The pipeline card has no per-course or per-lesson status, and doesn't cover labs or Hindi.

## 4. Decisions needed from the owner

1. **Lab completion (P8-00c):** a "Mark done" button, a short check quiz after each lab, or nothing (labs stay optional).
2. **Lab recording subscription:** keep it on production with a budget alert and auto-stop, or move it to a separate subscription.
3. **Public history:** leave the VM hostname in the renderer's history, or rewrite it (force-push to `main`).
4. **AI course studio:** keep it (switched off), or retire it now that Claude writes and GitHub renders.
5. **Writing the remaining ~50 courses:** wait for the Anthropic limit (Y-32), or have the scheduled Claude session write them (P8-21).
