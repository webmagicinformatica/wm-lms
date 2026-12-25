# OC1 · Prompting for Professionals rebuilt the new way (25 Dec 2026)

`ai-at-work-prompting-for-professionals`, an old course that played YouTube videos, rebuilt the new way (owner,
24 Dec: "Yeah, do it as quickly as possible"; 25 Dec: "Yes to all"). Content: wm-content #117. Import:
`rebuild_published` (wm-lms #453, wm-content #103). Videos: renderer #132.

## What changed

| | Before | After |
|---|---|---|
| Sections | 3 | 3 (old order kept: the method; six roles; your prompt kit) |
| Lessons | 12, all YouTube | 18 new course-only lessons, all with our own videos (S3), Kokoro `am_fenrir` |
| Labs | 4 | 8 full written guides with made-up practice material (no lab videos) |
| Quizzes | 3 | 3 (30 questions) |
| Status, price | Published, ₹59 | Published, ₹59 (unchanged) |
| Enrolments | 5 (all ₹0 orders) | 5, unchanged |

Everything was written fresh in the session (three writing agents, the old course used only as read-only scope),
updated to December 2026: thinking, research and agent modes, file uploads, memory, temporary chats, custom
instructions, projects and custom assistants (GPTs, Gems, Microsoft 365 Copilot agents), described qualitatively
with "check the current help pages" because menus and plans change often. No model versions, prices or plan limits.

## Checks

- wm-content: `validate.py` 0 errors 0 warnings; `curriculum check` 0 problems; unit tests OK; every lesson passed
  `ingest_answers.py` (renderer `validate-jobs --strict` and style checks).
- Three independent reviews, every finding fixed:
  - **Labs and quizzes, 15 findings:** a "good output" example that broke its own rule; a report with a
    contradictory lead time; a model summary with unsupported filler; recurring names changing roles; a fallback for
    assistants without custom instructions; a banned word and two weak quiz distractors.
  - **Lessons 1–8, 15 findings:** fast mode wrongly said to have no sources; an example that inferred a due date the
    notes don't give; vendor-guidance attributions removed; fake statistics replaced with placeholders; uneven
    tool slide.
  - **Lessons 9–18, 18 findings:** "AI" and "IT" pronunciation in `say` lines; narration facts not in the notes
    removed or added to the notes; slide and notes mismatches; temporary-chat behaviour hedged by product.
  - "Northwind Traders" (a vendor's sample company) was replaced by invented names.
- Wording: no "dabeer", "subscribe", "YouTube", "Instagram", "link in the description" or "free course" in any lesson,
  lab, quiz, course file or renderer job (scanned before the renderer PR and on every live page).
- Learner records before (run 51695201833) and after (runs 51700267388, 51702236943): 5 enrolments unchanged;
  after: 3 sections, 18 lessons `{'S3': 18}`, 3 quizzes, 8 labs.
- Import: dry run 51699311655, import 51699997046 (backup first; 12 YouTube lessons, 3 quizzes, 4 labs and 2
  progress rows removed). The import was dispatched by the parent session: this session's permission check stopped the
  destructive step.
- Videos: 18 jobs (`course_title: ""`), 18 claimed (run 51700942237), one `daily` run (51701091369, 20 jobs
  succeeded); every lesson has its video.
- `set_course_price_and_publish ai-at-work-prompting-for-professionals 59 publish` dry run (51702368484): "no change"
  (already Published at ₹59 with free previews), so no `--apply` and no launch email.
- Live (signed out), Playwright: all 26 lesson and lab pages have no youtube.com iframe, no banned words and 0 console
  errors; course, lesson and lab pages on desktop 1440 and iPhone 13: no horizontal scroll, 0 console errors; lesson 1
  (free preview) plays our video (4:09, chapters, captions). Screenshots: `docs/screenshots/oc1/`.

## Notes

- Before the videos were rendered, a lesson with no video shows as a normal "Reading" page with its full notes, which
  doesn't look broken; the render finished about 25 minutes after the import.
