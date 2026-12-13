# P8-25 Site video player: test report (13 Dec 2026)

Branch `claude/site-video-player`. Backend (chapters links) and frontend (the player in
`frontend/src/components/lesson-viewer/video-player/`).

## Static checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | pass |
| `npx eslint` on the changed frontend files | pass (0 problems) |
| `npx next build` | pass |
| `.venv/bin/python -c "import app.main"` | pass |
| `ruff` on the changed backend files | no new findings (the files' existing findings are unchanged) |
| Migrations | none needed (no model change) |

## Backend tests (local Postgres 16)

| Suite | Result |
|---|---|
| `tests/test_video_pipeline_db.py` | 5 passed |
| `-k "studio or pipeline or catalog or course"` | 33 passed |

New assertions: `/upload` returns `chapters_put_url` for `video-pipeline/<lesson>/<upload>.chapters.vtt` (write SAS);
`LessonPublicRead.chapters_url` and `playable_chapters_url` sign `<same name>.chapters.vtt` (read SAS, served as
`text/vtt`) for pipeline and course studio videos, and are None for YouTube lessons and for every disallowed URL;
the chapters blob is deleted together with the mp4 and vtt when an upload is replaced, when a Blob video is
replaced, and when the lesson switches to YouTube.

## Browser tests (Playwright, Chromium, deviceScaleFactor 2)

A temporary harness page rendered the real `VideoPlayer` with the lesson page's frame class against a local
40-second H.264/AAC test MP4 (colour bars, sine tone, burnt-in timecode), a 3-cue captions VTT and a 4-chapter VTT,
on `next dev` with a stub API. The harness and media were removed from the branch afterwards.
**71 of 71 checks passed.**

Desktop 1366×768:

- Big centre play before the first play; playback starts on click.
- No native controls; `controlsList="nodownload"`; the context menu is prevented on the video.
- Captions are drawn by the player (cue visible); C toggles them; the CC button reflects the state.
- Controls hide after about 2.5 s without movement while playing.
- Shortcuts with the player focused: K and Space play/pause, L +10 s, J −10 s, → +5 s (the lesson's next-lesson
  arrow did not fire), ← −5 s, ↑/↓ volume ±10 %, M mute/unmute, Shift+> / Shift+< speed.
- Seek bar: `aria-valuetext` ("… seconds of 40 seconds"), the hover tooltip shows the chapter title and time,
  click seeks to 50 %, drag seeks to 75 %, Home on the slider goes to 0. The current chapter name shows next to the
  time.
- Speed menu: 6 options, sets 1.5×, opens with focus on the checked item, ↓ + Enter picks the next speed, Esc
  closes.
- Chapters: 3 marks on the bar (the first chapter at 0:00 has no mark), the menu lists 4 chapters, and picking one
  jumps to 0:08.
- Desktop tooltips show the shortcut hint (e.g. Full screen `f`).
- F puts the wrapper (not the bare video) in fullscreen with the watermark inside it; F exits.
- Resume: the position is saved as `wm-video-resume:<lessonId>`; after a reload the video is at 0:20 with the
  "Resumed at 0:20 · Start over" chip; Start over seeks to 0 and clears the key; a saved 3 s (under 5 s) or 35 s
  (within the last 10 s of 40 s) is not restored.
- The end dispatches `wm:video-ended` and shows a Replay button.
- Watermark: the email at opacity 0.16, `pointer-events: none`, at a new position after about 20 s. With reduced
  motion it has no transition (it jumps).
- Fallbacks: a chapters URL that 404s shows no ticks or Chapters button; no email shows no watermark; no captions
  URL shows no CC button; no page errors.
- No horizontal scroll; no console errors.

Phone (iPhone 13 descriptor at 375×812) and 320 px:

- No horizontal scroll at 375 or 320; every control fits inside the player at 320.
- Every visible player button is at least 40×40 px.
- Tapping the big play starts playback; a tap toggles the controls.
- Double-tap on the right third skips +10 s with the ripple; on the left third −10 s.
- The chapters menu stays inside the player (it scrolls, with a sticky heading).
- Media Session metadata: the title is the lesson title and the artist is the course title.
- No console errors.

## Screenshots (`docs/screenshots/p8e-video-player/`)

| File | Shows |
|---|---|
| `desktop-controls-captions.png` | Controls visible, captions on, chapter name by the time |
| `desktop-speed-menu.png` | Speed menu open |
| `desktop-chapters-menu.png` | Chapters menu open, chapter marks on the bar |
| `desktop-resume-chip.png` | "Resumed at 0:20 · Start over" |
| `desktop-fullscreen.png` | Fullscreen wrapper |
| `desktop-watermark.png` | Watermark after it moved |
| `phone-before-play.png` | Phone, before the first play |
| `phone-controls.png` | Phone controls (centre play/±10, bottom bar) |
| `phone-double-tap.png` | Double-tap ripple |
| `phone-chapters-menu.png` | Phone chapters menu |
| `phone-320.png` | 320 px wide |

## Not verified / known limits

- Not tested against real Azure Blob SAS links, or on a deployed lesson page with a signed-in learner (the harness
  rendered the same component with the same props). The chapters `fetch` and the captions track need the Blob CORS
  rule (GET from the site origin), which HANDOFF says was checked for captions on 13 Dec.
- Not tested on real iOS Safari or Android. On iPhone, fullscreen falls back to the video's native fullscreen
  (Safari doesn't allow element fullscreen there). In that mode, and in picture-in-picture, the browser draws the
  video, so the watermark and our captions overlay don't show; native captions are switched on instead.
- Picture-in-picture was only checked for button presence (headless Chromium can't open a PiP window). Media Session
  action handlers were set but not triggered from a lock screen.
- The watermark and no-download measures deter casual sharing; they aren't DRM.
