# OC2 · AI for Beginners rebuilt the new way (25 Dec 2026)

`ai-for-beginners`, an old course that played YouTube videos, rebuilt the new way (owner, 24 Dec: "Yeah, do it as
quickly as possible"; 25 Dec: "Yes" to switching it, with everyone keeping access and the old progress resetting).
Content: wm-content #121 (outline script `generator/inputs/outlines/ai-for-beginners.py`). Import: rebuild_published
(wm-lms #453, wm-content #103). Renderer: #133.

## What changed

| | Before | After |
|---|---|---|
| Sections | 9 | 9 (old order kept) |
| Lessons | 38, all YouTube | 39, all with our own videos: 22 new course-only lessons rendered (Kokoro `am_fenrir`), 17 shared library lessons (`core-ai.01`–`.11`, `core-ai-risk.01/.02/.04/.07`, `python.31/.32`) |
| Labs | 17 | 19 full written guides (browser and free plans, Google Colab with a free Gemini key, one Codespace MCP lab; lab videos later) |
| Quizzes | 9 | 9 (90 questions) |
| Status, price | Published, ₹75 | Published, ₹75 (unchanged) |
| Enrolments | 85 (84 from ₹0 orders, 1 paid ₹75) | 85, unchanged |

Written in the session with three parallel writers (no API key), updated to December 2026: ChatGPT, Claude, Gemini
and Microsoft Copilot (thinking modes, deep research, custom assistants, NotebookLM), the `google-genai` SDK with
`gemini-3.8-flash` and `gemini-embedding-2`, and the MCP Python SDK 2.x (`MCPServer`, which replaced FastMCP).
No "dabeer.ai", "subscribe", "YouTube", "Instagram", "link in the description" or "free course" wording anywhere.

## Checks

- wm-content: `validate.py` 0 errors 0 warnings; `curriculum check ai-for-beginners` 0 problems; unit tests OK.
- Lab code: every notebook cell in labs 06-1 to 08-1 was run unchanged against google-genai 3.x with only the HTTP
  call stubbed (request building, structured output, embeddings, the RAG citation check and the manual tool loop
  all real SDK code); lab 08-2's MCP server was run with mcp 2.x through the Inspector CLI. No live Gemini call
  (no key), so model answers in the guides are illustrative.
- Three independent reviews (lessons 01–11; lessons 12–22 with labs 06–09; labs 01–05 with all quizzes). Main
  fixes: temporary chats are not a place for confidential data (lesson .02 and quiz 01); a missing `server.py` code
  block in the MCP lesson; thinking tokens and `thinking_level` in the Gemini examples; lesson and lab code made
  identical (function responses, `chunk_by_heading`); "Microsoft Copilot" never bare "Copilot"; a receipt total;
  a pandas date story that matched its code; quiz option lengths evened out (the right answer was the longest in
  58 of 90).
- Learner records before (run 51695156003), after import (51700258144) and after videos (51707474027): 39 lessons,
  `{'S3': 39}` (no YouTube), 9 quizzes, 19 labs, enrolments 85 unchanged.
- Import: dry run 51699764511, then import 51700159131 with replace + rebuild_published + clear_progress (backup
  `course-backups/ai-for-beginners-20261225T011532Z-….json`): 38 YouTube lessons, 17 labs and 9 quizzes removed;
  116 lesson progress rows and 32 quiz attempts backed up and cleared (owner approved).
- Videos: renderer #133 (22 jobs, `course_title: ""`, no banned wording), 22 lessons claimed (run 51702618698),
  daily run 51702774427: all 22 rendered. Opening and end stills of a new video: WebMagic title card and "Thanks
  for learning with us", no course name (`docs/screenshots/oc2/oc2-video-*.jpg`). The 17 reused videos were checked
  when their own courses shipped (P10-42).
- Price: `set_course_price_and_publish ai-for-beginners 75` dry run 51707749207: "no change" (already Published at
  ₹75), so no apply was needed.
- Live (signed out), Playwright: all 58 lesson and lab pages have no youtube.com iframe; course, lesson and lab
  pages on desktop 1440 and iPhone 13: no horizontal scroll, 0 console errors. Course page shows ₹75, 39 lessons,
  19 labs, 9 quizzes and none of the banned words. Screenshots: `docs/screenshots/oc2/`.
