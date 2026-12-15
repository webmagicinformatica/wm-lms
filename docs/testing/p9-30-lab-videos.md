# P9-30 Lab walkthrough videos: test report (15 Dec 2026)

Branch `feat/lab-videos`. Pipeline endpoints for lab videos (English + Hindi tracks), learner playback on the lab
page, admin note in the lab editor. Spec: `docs/course-studio.md` "Lab videos (P9-30)".

| Check | Result |
|---|---|
| Backend import (`python -c "import app.main"`) | pass |
| One Alembic head; upgrade → downgrade -1 → upgrade (`d8b3f6a2c9e4`) on a fresh Postgres 16 database | pass |
| `tests/test_video_pipeline_db.py` (7; new `test_lab_videos_upload_attach_replace_and_tracks`) | 7 pass |
| Full backend suite with `TEST_DATABASE_URL` (after rebasing on main) | 82 pass, 5 fail: all in `test_premium_autopay_db.py`, `ModuleNotFoundError: httpx` in the local venv (unrelated to this change; CI installs it) |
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
clears the URL the pipeline can upload again.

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

No separate reviewer agent was available in this build session. A self-review of the diff covered access (the
video only comes from `/api/labs/{id}/content` after `authorize_lab_access`; the catalog lab list never carries it),
Blob safety (only the exact `video-pipeline/labs/<uuid>/<uuid>.mp4` pattern is signed; clean-up checks lessons,
labs and both track tables), and the ORM delete of a lab (FK cascades, `passive_deletes`). An independent review is
still to be done before merging.
