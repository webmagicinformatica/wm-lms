# P9-30 Lab walkthrough videos: test report (15 Dec 2026)

Branch `feat/lab-videos`. Pipeline endpoints for lab videos (English + Hindi tracks), learner playback on the lab
page, admin note in the lab editor. Spec: `docs/course-studio.md` "Lab videos (P9-30)".

| Check | Result |
|---|---|
| Backend import (`python -c "import app.main"`) | pass |
| One Alembic head; upgrade → downgrade -1 → upgrade (`d8b3f6a2c9e4`) on a fresh Postgres 16 database | pass |
| `tests/test_video_pipeline_db.py` (8; new `test_lab_videos_upload_attach_replace_and_tracks` and `test_lesson_form_save_keeps_own_blob_video`) | 8 pass (after the review fixes) |
| Full backend suite with `TEST_DATABASE_URL` (after the review fixes) | 83 pass, 5 fail: all in `test_premium_autopay_db.py`, `ModuleNotFoundError: httpx` in the local venv (unrelated to this change; CI installs it) |
| `tsc --noEmit`, `eslint src` | clean |
| Playwright, real backend + `next dev`, Blob requests served from local test files | see below |

The new test covers: token required; 404 unknown lab and unknown language; 409 on a lab with a YouTube video, a lab
also attached to an archived course and a lab in no course; Hindi before English refused; upload links point at
`video-pipeline/labs/<lab>/<upload>.{mp4,vtt,chapters.vtt}`; a newer link cleans up the older one; stale
`upload_id` and a non-mp4 upload refused; `{source: "youtube"}` refused (422), `{source: "blob", …}` accepted;
attach sets provider S3, URL and duration; a re-render in the window deletes the old three files but never the one
still playing; Hindi upload/attach/replace with clean-up and the English files untouched; `LabPublicRead.from_lab`
gives signed video, captions, chapters and the Hindi track, a YouTube lab passes through with none; the admin PATCH
with the URL unchanged keeps provider S3 and the exact duration; `GET /api/content/labs/{id}` lists
`video_languages: ["hi"]`; after 3 days the English video can't be replaced but the Hindi track can; once an admin
clears the URL in the lab form, its pipeline files and Hindi track are deleted and the pipeline can upload again; a
fresh attach on a lab with no video drops tracks left from an earlier recording; an S3 lab pointing at a lesson
pipeline blob, a course studio render or another lab's walkthrough is returned unsigned, with no captions, chapters
or tracks. `test_lesson_form_save_keeps_own_blob_video`: the lesson form saved with an unchanged pipeline URL keeps
provider S3 and the exact duration; a real duration change, a new URL and YouTube lessons behave as before.

## Screenshots (`docs/screenshots/p9-30/`)

A published course with a preview lab whose video and Hindi track are pipeline Blob URLs (60 s test video, captions
and three chapters).

| File | What it shows |
|---|---|
| `lab-desktop-1440.png` / `-full.png` | Lab page at 1440×900: the site's player (chapter marks, current chapter, EN, CC, speed, PiP, fullscreen), title row with Theatre, the guided-lab note and the written steps below. `scrollWidth` = `clientWidth` = 1440. |
| `lab-desktop-1440-language-menu.png` | The language menu: English / हिन्दी. |
| `lab-iphone13.png` / `-full.png` | iPhone 13: phone control layout, steps below the video; `scrollWidth` = `clientWidth` = 390 (the long command scrolls inside its code block). |

No page errors in either run; the `<video>` loaded the signed `video-pipeline/labs/…` URL with a captions track.

## Review

An independent review found no must-fix. Its findings and the fixes (second commit round):

| Finding | Fix |
|---|---|
| `LabPublicRead.from_lab` signed any of our Blob videos on an S3 lab, so an instructor could point a preview lab at a paid lesson's video and hand out a working link | Labs sign video, captions, chapters and tracks only when the URL is that lab's own `video-pipeline/labs/<lab id>/…mp4`; anything else is returned unsigned, as before this branch. Tested with a lesson pipeline blob, a studio render and another lab's walkthrough. |
| An old Hindi track could play next to a new English recording | Clearing or changing a lab's video in the lab form deletes its tracks (and, through the safe clean-up, the old English and Hindi files); a pipeline attach on a lab with no video drops leftover tracks. Re-renders in the 3-day window keep the Hindi track, like lessons. |
| The lesson form re-sent provider YOUTUBE and whole minutes, which broke signed links on pipeline and studio lesson videos | `PATCH /api/content/lessons/{id}` keeps an unchanged S3 video's URL, provider and exact duration (`_keep_own_lesson_video`). |
| An admin save could race a pipeline attach | Lesson and lab PATCH lock the row (`FOR UPDATE`), like the pipeline. |

Blob clean-up moved to `services/video_pipeline.delete_unused_blobs` (shared by the pipeline routes and the lab
form); it still skips any file a lesson, lab or track uses.
