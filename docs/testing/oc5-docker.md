# OC5 · Docker: Zero to Pro rebuilt (25 Dec 2026)

`docker-zero-to-pro` was an old course whose lessons all played YouTube videos. It has now been rebuilt the new way.
The owner approved this on 24 Dec ("Yeah, do it as quickly as possible") and on 25 Dec ("Yes to all").

- Content: wm-content #137 and #143.
- Import: rebuild_published (wm-lms #453, wm-content #103) with `--clear-progress`.
- Videos: renderer #131 (the shared CI lesson) and #134 (33 lessons).

## What changed

| | Before | After |
|---|---|---|
| Sections | 13 | 13 (old order kept; "CI/CD with Docker" keeps its title) |
| Lessons | 39, all YouTube | 39, all our own videos: 33 new `docker.*` lessons, 5 shared `core-containers.*` lessons and the shared CI lesson |
| Labs | 24 (YouTube walkthroughs) | 17 full written guides in a GitHub Codespace (dev container with Docker in Docker); the capstone lab is 120 min |
| Quizzes | 12 | 13 (130 questions) |
| Status, price | Published, ₹99 | Published, ₹99 (unchanged) |
| Enrolments | 619 (592 manual, 27 free; 27 orders, all ₹0) | 619, unchanged |

Everything is written fresh for December 2026:

- Tools: Docker Engine 29 (containerd image store), Compose v5, Buildx 0.39 and Desktop 4.96.
- Docker Hub pull limits (100 anonymous and 200 signed-in pulls per 6 h).
- Docker Hardened Images (free since Dec 2025) and Trivy 0.77.
- Current action versions (checkout@v7, setup-buildx@v4, login@v4, metadata@v6, build-push@v7).

The old Capstone Review was a screen recording. It is now a normal scripted lesson.

**The shared "Docker in CI with GitHub Actions" lesson** (`ee639cb2…`) is also linked from the GH-200, DevSecOps and CI/CD courses.

- It was rewritten and rendered first, keeping its lesson id, so all 4 courses play the new 268 s video.
- Its notes are replaced too. The importer never keys a keyless shared lesson, so `set_lesson_key` (wm-lms #494, runs 51722210925 dry and 51722319505 applied) gave it the key `docker.32`, and import 51722654129 replaced its notes. `find_text` (run 51722815683) shows the new notes on the lesson, which all 4 courses link.

## Checks

- **wm-content:**
  - `validate.py`: 0 errors, 0 warnings.
  - `curriculum check docker-zero-to-pro`: 0 problems.
  - Unit tests: 108 OK.
  - The docker.32 workflow passes actionlint.
- **Three independent reviews** (sections 1–4, 5–8 and 9–13) ran the labs on Docker 29.10.2. They found 7, 10 and 11 issues, and every one was fixed in both the library files and the answers.
  - The dev container keeps `"dockerDashComposeVersion": "none"` with `"moby": false`. This was checked against the `docker-in-docker:2` install script: the Compose v5 plugin comes from Docker's apt repository, and "none" stops the feature from copying a Compose v2 binary over it.
- **Banned words:** a scan for "dabeer", "subscribe", "YouTube", "link in the description" and "free course" found none in the lessons, labs, quizzes or renderer jobs.
- **Learner records before the import** (run 51695164302): 36 progress rows from 9 learners and 9 quiz attempts from 3 learners. There were no bookmarks, notes, ratings, posts or lab progress. Within the owner's rule ("Replace; tiny progress is fine").
- **Import:**
  - Dry run 51702621012, then the import 51705522818.
  - Results: 38 YouTube-only lessons, 24 labs and 12 quizzes removed; 33 new and 5 shared lessons, 17 labs and 13 quizzes added; the CI lesson kept; 36 progress rows and 9 attempts cleared.
  - Backup: `course-backups/docker-zero-to-pro-20261225T015735Z-047cd45125b9.json`.
- **Videos:**
  - Renderer #134 added 33 jobs, all with `course_title: ""` and the `kokoro:am_fenrir` voice.
  - `claim_video_lessons` (run 51707574578) claimed 33 lessons, and daily run 51707733255 finished 35/35 jobs.
  - The catalog shows 39/39 lessons as video, 62,900 s in total.
  - The 5 reused videos and the CI video were all published after the 22 Dec re-render cutoff, so no video names a course.
- **Price and status:** `set_course_price_and_publish docker-zero-to-pro 99 publish` (run 51711269561) reported "no change": still published at ₹99.
- **Live, signed out, with Playwright:**
  - None of the 59 pages checked has a youtube.com iframe: all 39 lesson pages, all 17 lab pages, and the CI lesson in GH-200, DevSecOps and CI/CD.
  - The course, lesson and lab pages on desktop 1440 and iPhone 13 have no horizontal scroll and 0 console errors.
  - The course page shows ₹99, 39 lessons, 17 labs, 13 quizzes and none of the banned words.
  - Screenshots: `docs/screenshots/oc5/`.
  - The hero styled the description's inline code with backticks, so the description now uses plain words (wm-content #143).
