# CB7: Prometheus Certified Associate (PCA) Exam Prep: test report

Course: https://webmagicinformatica.com/courses/prometheus-certified-associate-pca-exam-prep
(slug `prometheus-certified-associate-pca-exam-prep`). Built 22–23 Dec 2026 in one session, published 23 Dec at ₹149.

## What was built

- **Exam research:** the official CNCF PCA curriculum and the Linux Foundation exam page, transcribed to wm-content
  `generator/inputs/exam-guides/`. Five domains: Observability Concepts 18%, Prometheus Fundamentals 20%, PromQL 28%,
  Instrumentation and Exporters 16%, Alerting & Dashboarding 18%. 60 questions, 90 minutes, 75% to pass.
- **Course:** 12 sections, 61 lessons: 47 new shared lessons (`core-obs.01-08`, `obs-prometheus.01-37`,
  `obs-grafana.01-02`), 8 course-only lessons and 6 reused `core-exam` lessons. It also has 12 section quizzes
  (120 questions) and 10 labs on one local Docker Compose stack: Prometheus 3.17, node exporter 1.13, Grafana 13,
  a small instrumented Python app, blackbox exporter 0.30, Pushgateway 1.11 and Alertmanager 0.35.
- **Mock tests:** two 60-question practice exams by domain weight (11/12/17/10/10).
- **No API keys** (owner, 22 Dec: "use Claude Code usage"). Subagents in the session wrote every item in the
  generator's formats. The new `tools/ingest_answers.py` saved each one through the generator's own checks
  (wm-content #31).

## Checks before import

| Check | Result |
|---|---|
| `tools/validate.py --renderer` | 0 errors, 0 warnings |
| `tools.curriculum check` (renderer `validate-jobs --strict`, quiz and lab checks) | 0 problems |
| `build-bundle` | 12 sections, 61 lessons with notes, 12 quizzes (120 questions), 10 full lab guides |
| wm-content unit tests | 107 run, OK (4 skipped) |
| Mock pack against the site's `mock_import.validate` | valid |
| Import dry run on wm-content #31 | would create (Coming soon): 55 new lessons, 6 shared by key, 10 labs, 12 quizzes |

## Independent reviews (agents that didn't write the content)

All findings were fixed, re-saved and re-checked.

- **Sections 1–6** were checked against a running Prometheus 3.17 and promtool. 14 items fixed:
  - Retention is now taught through the config file (`storage.tsdb.retention`); the old flags are deprecated in 3.17.
  - A wrong claim that `topk(3, rate(...))` keeps the metric name was corrected.
  - Exam tags were removed from the shared videos' YouTube metadata.
  - One quiz explanation was corrected.
- **Sections 7–12** were checked with promtool, amtool and Alertmanager route tests. 4 lessons and 6 quizzes fixed:
  - Which operators drop the metric name.
  - A counter-reset demo that used a counter which doesn't reset.
  - The "Rule health" page name.
  - The earliest-expiring certificate wording.
  - A quiz ratio query that always returned 1.
  - Correct answers that gave themselves away by length.
- **Labs:** a tester ran all 10 labs in order, for real, in Docker with the pinned images, and drove Grafana 13's UI.
  - 4 labs passed as written.
  - 6 were corrected:
    - Expected promtool warnings.
    - A series count.
    - A filesystem query that returns nothing in a container.
    - Older series without the `owner` label.
    - Alertmanager's "Info" button.
    - The Grafana 13 panel and variable editors and the export dialog.
  - **Not tested here** because of the sandbox's TLS proxy: the `pip install` inside the compose build and the
    `https://prometheus.io` probe. Both were checked by a workaround and should work in a Codespace.
- **Mock pack:** two independent reviews, one per exam. They found no wrong keys. Several questions were replaced or
  reworded, and all 59 reference links returned 200.

## Import, videos and publishing (23 Dec)

- wm-content #31 merged at 04:27 UTC, and the import created the course as Coming soon. That was after the owner made
  the repos public: GitHub Actions had been blocked for private repos by billing from about 02:42 to 04:20 UTC.
- wm-lms #270 added the cover image and the mock pack. After it deployed, `set_course_images` and `import_mock_tests`
  ran ("PCA › Practice Exam 1: 60 questions", "Practice Exam 2: 60 questions"), creating the certification and
  linking the course.
- Renderer sync PR #89 added 55 jobs. `claim_video_lessons` claimed 55 lessons, and hand-dispatched daily runs
  published all 55 videos by about 09:40 UTC. One job was cancelled by a runner stop and re-rendered in the next run.
- **Renderer issue found:** a daily run dispatched while another was rendering planned from old state and
  re-rendered the same lessons. I cancelled my duplicate run and reported it; it was fixed in renderer #93 (a queued
  run plans from main's tip when it starts).
- `set_course_price_and_publish prometheus-certified-associate-pca-exam-prep 149 publish`:
  - Dry run, then `--apply` at 09:45 UTC: ₹149, PUBLISHED, 1 launch announcement (waitlist email and push).
  - Lesson 1 and lab 1 became free previews.

## Live check (Playwright, Chromium, logged out, after publishing)

Desktop 1440×900 and iPhone 13 (390 wide):

| Page | Desktop | iPhone 13 |
|---|---|---|
| Course page | 200, no horizontal scroll, no console errors | 200, no horizontal scroll, no console errors |
| Lesson 1 (free preview) | 200, no horizontal scroll, no console errors | 200, no horizontal scroll, no console errors |
| Lab 1 (free preview) | 200, no horizontal scroll, no console errors | 200, no horizontal scroll, no console errors |
| `/mock-tests/prometheus-certified-associate` | 200, no horizontal scroll, no console errors | 200, no horizontal scroll, no console errors |

- The course page shows the new cover and "Buy just this course ₹149". The sidebar lists 61 video lessons
  (4 hr 35 min), 10 guided hands-on labs and 12 quizzes (120 questions). No Coming soon label remains.
- The same checks also passed before publishing, on the Coming-soon course page and the mock-test page.

Screenshots in `docs/testing/screenshots/`: `cb7-{course,lesson,lab,mock}-{desktop,phone}.png`.

## Open for the owner

- The writing "node exporter" (rather than `node_exporter`) is used across the course; the reviewers left it as is.
- The mock-test pages were checked logged out only (no learner test login).
