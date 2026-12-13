# P9c Hindi videos: test report (13 Dec 2026)

Branch `claude/hindi-video-tracks`, PR #160; renderer side in wm-course-renderer #9.

| Check | Result |
|---|---|
| Backend import | pass |
| Alembic upgrade → downgrade -1 → upgrade (`c3f7a1d9e5b2`) | pass |
| `tests/test_video_pipeline_db.py` (6, new: `test_language_tracks_upload_attach_and_lesson_content`: token, unknown language 404, 409 before the English pipeline video and on a lesson with someone else's video, stale upload_id, missing upload, attach, signed links in `video_tracks`, re-render replaces and deletes old files, English files never deleted) | 6 pass (re-run after the review fixes, with `test_premium_courses_db.py`: 8 pass) |
| `tsc --noEmit`, `eslint src` | clean |
| Renderer `npm run check` (33 tests, 44 job files incl. the Hindi one) | pass |
| Player in Chromium with two test videos (60 s and 90 s, chapters 0–20/20–60 and 0–30/30–90) | Language menu shows English / हिन्दी; at 0:40 (half of "Main") switching lands at 1:00 (half of "Main" in Hindi); choice stored in `wm-player-lang`; after reload the Hindi video loads |
| Phone (iPhone 13 viewport) | control bar fits (EN button between chapters and CC), no horizontal scroll |

The Hindi sample of Azure Foundation lesson 001 was rendered on GitHub as a dry run for the owner's review.

## Independent review

A separate agent reviewed the diff and found no security hole: tracks are only listed for preview lessons or after
`authorize_lesson_access`. What it found, and what was done:

| Finding | Fix |
|---|---|
| A remembered Hindi choice could lose the Hindi resume point (English metadata loaded and "resumed" before hydration) | With other languages, the video file is set only after hydration; resume is tracked per language key (`resumedFor`) |
| A link renewal during a language switch restarted at 0:00 | `reload()` keeps a pending switch position (`restoreAt ??=`) |
| Resume key followed the requested language, not the one playing | `posKey` uses `active.lang` |
| Blob clean-up only checked lesson videos | `_delete_blobs` also skips files a language track uses |
| ORM delete relied on loading the tracks | `passive_deletes=True` (the FK cascades) |
| Quick switch before play could reuse a stale mapped time | cleared in that branch |
| हिन्दी / हि read with an English voice by screen readers | `lang` attribute on the button label and menu item |
| No claim / 3-day lock for Hindi | intended, recorded in BLUEPRINT 9c |

Re-checked in Chromium (60 s / 90 s test videos): stored Hindi choice opens Hindi at its own saved 0:50; switching to
English before play resumes English at its own 0:20; switching while at 0:33.5 in English lands at 0:50.2 in Hindi
(same share of chapter 2). `tsc` and `eslint` clean.
