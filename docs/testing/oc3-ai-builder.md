# OC3 · AI Builder rebuilt (25 Dec 2026)

`ai-builder` (AI Builder: From AI Demo to Real Product) was an old course whose 60 lessons all played YouTube videos.
It has now been rebuilt the new way. The owner approved this on 24 Dec ("Yeah, do it as quickly as possible") and on
25 Dec ("Yes to all", which included #453).

- Content: wm-content #147 (lessons, labs, quizzes), #103 (the import option).
- Import: `rebuild_published` (wm-lms #453) with `--clear-progress`.
- Videos: renderer #135 (57 lessons).

## What changed

| | Before | After |
|---|---|---|
| Sections | 12 | 12 (same topic and roughly the same order) |
| Lessons | 60, all YouTube | 60, all our own videos: 57 new `ai-builder.*` lessons and 3 shared library lessons (`core-ai.12`, `core-ai-risk.04`, `core-ai.11`) |
| Labs | 46 (YouTube walkthroughs) | 22 full written guides that build one project, a support copilot for the fictional store TrailMart, in a GitHub Codespace with local models (Ollama); three capstones |
| Quizzes | 11 | 12 (120 questions) |
| Status, price | Published, ₹99 | Published, ₹99 (unchanged) |
| Enrolments | 23 (all from ₹0 orders) | 24 (one new paid order on 25 Dec), all kept |

Everything is written fresh for December 2026: the Claude 5 family and current GPT and Gemini models (named as
examples, no prices quoted), structured outputs in strict mode, RAG with hybrid search and reranking, evals and CI
gates, workflows and agents with approvals and budgets, MCP (2026-07-28 revision, Python SDK 2.x with `MCPServer`)
and Agent Skills, document extraction, FastAPI and Docker, Amazon ECS Express Mode and Google Cloud Run, OpenTelemetry
GenAI tracing with Jaeger v2, prompt-injection defence, the EU AI Act (Article 50 transparency since 2 Aug 2026) and
India's DPDP Rules, open models and LoRA fine-tuning on a Colab GPU.

## Checks

- **wm-content:** `validate.py --renderer` 0 errors and 0 warnings; `curriculum check ai-builder` 0 problems; unit
  tests 108 OK.
- **Labs:** every lab's code was built and run in a scratch repo against local models (qwen2.5 1.5B and 0.5B,
  nomic-embed-text, qwen2.5vl 3B for the optional vision step), and the guides quote real output. Exceptions,
  stated in the guides: the cloud deploy (09-3, needs the learner's AWS or Google Cloud account) and the Colab GPU
  screens (11-2) were checked against the official docs; the LoRA notebook ran on CPU through 5 of 6 training steps;
  the 11-1 model comparison was checked against a stand-in server; 12-1 and 12-2 are project briefs.
- **Three independent reviews** (sections 1–4, 5–8 and 9–12) found 23, 21 and 26 issues. Every one was fixed, except
  that the shared lesson `core-ai.12` keeps its own "Exam tips" section (shared lessons are written once for every
  course that uses them).
- **Banned words:** a scan for "dabeer", "subscribe", "YouTube", "this channel", "link in the description", "Instagram"
  and "free course" found none in the lessons, labs, quizzes or video scripts. The course's writer notes in the
  library were reworded so they don't name them either.
- **Learner records before the import** (run 51556275730): 9 progress rows from 4 learners; no bookmarks, notes,
  ratings, community posts, quiz attempts or lab progress. Within the owner's rule ("Replace; tiny progress is fine").
- **Import** (manual runs of "Import to the site" on the content branch, so the import on merge had nothing to change):
  - Dry run 51713039056, then the import 51713200006.
  - Results: 60 YouTube-only lessons, 46 labs and 11 quizzes removed; 57 new and 3 shared lessons, 22 labs and 12
    quizzes added; 12 progress rows cleared.
  - Backup: `course-backups/ai-builder-20261225T025818Z-4bb44c6589a8.json` (it keeps the YouTube links).
  - After (run 51713364505): Published, ₹99, 12 sections, 60 lessons, 12 quizzes, 22 labs, 24 active enrolments.
- **Videos:**
  - Renderer #135 added 57 jobs, all with `course_title: ""` and the `kokoro:am_fenrir` voice; `ai-builder` is last
    in `jobs/order.txt`.
  - `claim_video_lessons` (run 51714361543) claimed 57 lessons; daily run 51714588823 (no other daily run was waiting)
    rendered them all.
  - The catalog shows 60/60 lessons as video, 92,912 s in total.
  - The 3 shared videos were published on 22 Dec at 19:40 UTC, after the renderer stopped drawing course titles
    (renderer #80, 17:32 UTC), so no video names a course. Their jobs also have `course_title: ""`.
- **Price and status:** `set_course_price_and_publish ai-builder 99 publish` dry run (51719239369), then `--apply`
  (51719429014): "no change", still Published at ₹99.
- **Live, signed out, with Playwright:**
  - The course page, all 60 lesson links and all 22 lab links (83 pages): no youtube.com iframe or embed and none of
    the banned words. Signed out, the 2 free-preview lessons open with our own player; the other lessons and the
    labs open the sign-in page. The catalog API lists `youtube_url: null` for all 60 lessons, and the only video host
    is our Blob storage.
  - The course, a lesson and a lab link on desktop 1440 and iPhone 13: no horizontal scroll and 0 console errors.
  - The course page shows ₹99, 60 video lessons, 22 labs and 12 quizzes (120 questions).
  - Screenshots: `docs/screenshots/oc3/`.
