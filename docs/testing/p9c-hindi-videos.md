# P9c Hindi videos: test report (13 Dec 2026)

Branch `claude/hindi-video-tracks`, PR #160; renderer side in wm-course-renderer #9.

| Check | Result |
|---|---|
| Backend import | pass |
| Alembic upgrade → downgrade -1 → upgrade (`c3f7a1d9e5b2`) | pass |
| `tests/test_video_pipeline_db.py` (6, new: `test_language_tracks_upload_attach_and_lesson_content`: token, unknown language 404, 409 before the English pipeline video and on a lesson with someone else's video, stale upload_id, missing upload, attach, signed links in `video_tracks`, re-render replaces and deletes old files, English files never deleted) | 6 pass |
| `tsc --noEmit`, `eslint src` | clean |
| Renderer `npm run check` (33 tests, 44 job files incl. the Hindi one) | pass |
| Player in Chromium with two test videos (60 s and 90 s, chapters 0–20/20–60 and 0–30/30–90) | Language menu shows English / हिन्दी; at 0:40 (half of "Main") switching lands at 1:00 (half of "Main" in Hindi); choice stored in `wm-player-lang`; after reload the Hindi video loads |
| Phone (iPhone 13 viewport) | control bar fits (EN button between chapters and CC), no horizontal scroll |

The Hindi sample of Azure Foundation lesson 001 was rendered on GitHub as a dry run for the owner's review.
