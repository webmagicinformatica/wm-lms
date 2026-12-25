# CB49 Observability: Prometheus, Grafana and OpenTelemetry: test report (25 Dec 2026)

**Result:** published 25 Dec 2026 at ₹149: https://webmagicinformatica.com/courses/observability-prometheus-grafana-opentelemetry

**What was built:** the whole course `observability-prometheus-grafana-opentelemetry` in `wm-content`, replacing an
empty Coming-soon shell (`course_learner_records`, run 51726335214: no sections, enrolments, orders or learner
records, so nothing to replace or retire).

- **Size:** 16 sections, 58 lessons, 24 hands-on labs and 16 quizzes (160 questions). Not an exam course, so there is
  no mock pack.
- **New lessons (26):** the shared family `obs.01`–`obs.23` (registry `generator/inputs/obs-shared.md`) and three
  course-only lessons, `observability-prometheus-grafana-opentelemetry.01`–`.03`. Each has `lesson.md` notes and an
  English `video.json`.
- **Reused lessons (32), listed by key:** `core-obs.01`–`.07`, 21 `obs-prometheus.*` lessons and `obs-grafana.01`–`.02`
  (all from the PCA course), and `cloudnative.10` (from KCNA). They keep their existing videos.
- **What it teaches (releases read 25 Dec 2026):**
  - Prometheus 3.17 and Alertmanager 0.35, with PromQL, recording and alerting rules, and rule unit tests.
  - Grafana 13.4: provisioned data sources, dashboards as code, and Grafana Alerting.
  - The OpenTelemetry Collector (contrib 0.167) and OpenTelemetry Python 1.46:
    - batching in each exporter's `sending_queue`, since the `batch` processor is deprecated;
    - the `otlp_grpc` and `otlp_http` exporter names;
    - tail sampling.
  - Tempo 3.1 and TraceQL, including TraceQL metrics.
  - Loki 3.7 with Alloy 1.23 (Promtail reached end of life in March 2026), and OTLP logs with structured metadata.
  - Correlation: exemplars, trace to logs ("Related logs"), and logs to traces.
  - Pyroscope 2.5 profiling.
  - Kubernetes with kube-prometheus-stack 96 and the OpenTelemetry Operator 0.165.
  - Cardinality and Mimir 3.2, SLOs with multi-window burn-rate alerts, an investigation, and a capstone.
- **Labs:** one `obs-lab/` folder grows lab by lab, in Docker Compose in a Codespace or on the learner's computer.
  - **App:** a Flask shop that calls an inventory service, with a load generator.
  - **Stack:** Prometheus, Alertmanager and a webhook receiver, Grafana, the Collector, Tempo, Loki and Alloy,
    Pyroscope and Mimir.
  - **Kubernetes:** two labs (13-1, 13-2) run the same app in a kind cluster.
  - **Capstone (16-1):** a 13-check `check.sh`, a rebuild from nothing, a runbook annotation tested with promtool, a
    timed fault hunt and a README, published to GitHub.

**Written in this Claude session, not with the API key** (brief): no paid Curriculum run and no `mock` stage.
- Answers were written in the generator's own formats and saved with `tools/ingest_answers.py`, which runs the
  generator's checks.
- At most one subagent ran at a time: one helped revise the Collector lessons, one wrote the quizzes, two reviewed
  and one balanced quiz option lengths.

**PRs:**
- wm-content #159 (the course, the outline script, labs and quizzes; #150 earlier added the `obs.*` registry).
- wm-course-renderer #138 (the shared sync PR: 26 new job files, `jobs/order.txt`).
- wm-lms #518 (plan at BLUEPRINT v96, tracker, cover, stills) and this report.

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer` | **0 errors, 0 warnings**, before and after the review fixes |
| `python3 -m tools.curriculum check observability-prometheus-grafana-opentelemetry` | 0 problems |
| Unit tests (`unittest discover -s tools/tests`) | OK (4 skipped) |
| `ingest_answers.py` checks on every lesson, lab guide and quiz | all ok |
| CI on #159 ("Library checks", "Import to the site" dry run) | green |

## Labs: how they were tested

- **Compose labs (01-1 to 12-2, 14-1 to 16-1):** every command was run in the build sandbox against the pinned images.
  - **Files:** after each lab, the guide's files (the "Create" and "Replace the whole of" blocks) were extracted into a
    copy of the previous state and diffed against the running `obs-lab/`. After the review fixes, extracting all 24
    guides in order gives the tested folder exactly. The one exception is by design: 15-2's planted fault is removed
    by hand at the end of that lab.
  - **Measured on the stack:**
    - checkout error ratio by route;
    - orders per item (27–30 a minute);
    - exemplars resolving in Tempo (slow requests 31 of 31);
    - fast burn pending at about 7 minutes and firing at about 9, clearing about 5 minutes after the fix;
    - the planted fault (only `book` over 3 s, a 503 from the shop's 3 s timeout);
    - `ShopTargetDown` firing in about 45 s.
- **Capstone `check.sh`:** 13 of 13 on the running stack, and 13 of 13 within 100 s after `docker compose down -v` and a
  rebuild. Stopping inventory gives 12 passed and 1 failed. With a wrong `GRAFANA_AUTH`, the two Grafana checks fail as
  they should.
- **Kubernetes labs (13-1, 13-2):** kind can't run in the build sandbox (cgroup v1, then a runc error), so both labs
  were run end to end on a GitHub runner, in a temporary job that was removed before merge.
  - **Versions:** kind 0.33 (node 1.37), kubectl 1.38, Helm 4.3, kube-prometheus-stack 96.9.5, cert-manager 1.22 and
    Operator 0.165.
  - **The run:** the shop target UP through the ServiceMonitor, the PrometheusRule loaded, Python auto-instrumentation
    injected by the Operator, and 332 spans with `k8s.*` attributes. No RBAC errors (last run 51739918397).
- **Collector configs:** every Collector YAML in lessons and labs was validated with `otelcol-contrib validate`
  (0.167).

## Reviews (two independent agents, split by sections)

**Sections 1–8** (lessons, labs 01-1 to 08-2, quizzes 01–08): 5 must-fix, 10 should-fix and nits. All fixed, or
answered with a reason:
- **Wrong traffic numbers, now measured on the stack:**
  - 04-1 now splits the error ratio by route: checkout fails about 4%, while the shop overall is about 2%;
  - 05-1: orders per item are 20–30 a minute, and the in-flight maximum reaches 1 for both services;
  - 03-1: the TSDB top-series names;
  - the load generator's rate.
- **Failed-span grep (08-2):** it now anchors on `Status message : out of stock`, so it shows the `reserve_stock` span
  (checked on the stack).
- **obs.07:** the code scene was missing `OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf`.
- **The kind labs' place:** "the last two labs use kind" became "the two Kubernetes labs".
- **Grafana:** "Firing (the Alerting state)" is now used everywhere. The API contact point gets
  `X-Disable-Provenance`, so it can be deleted in the UI.
- **Quizzes:** too many correct options were the shortest; see "Quiz balance" below.
- **Answered, not changed:**
  - 22 reused lessons keep their "Exam tips" heading. They are shared with the PCA exam course, and 1,646 library
    lessons use that heading.
  - The span naming in obs.06 differs from lab 08-2. Both are valid, and the lesson is shared.

**Sections 9–16** (lessons, labs 09-1 to 16-1, quizzes 09–16): 2 must-fix, 11 should-fix and nits:
- **13-1:** in kind the load generator calls only `/checkout`, so the shop's error ratio is about 0.04, not 0.02.
- **obs.17 and obs.23:** the trace-to-logs button is **Related logs** in Grafana 13.4 (was "Logs for this span").
- **Lessons:**
  - `k8sattributes` is now `k8s_attributes`, with the old name noted (obs.09, .10, .20).
  - The course lesson .02 now matches the labs: both burn-rate alerts page, logs are structured OTLP records, and with
    inventory stopped it is the shop's client call that fails.
  - obs.23's contradiction is gone; obs.16 says "events"; obs.17's quiz answer adds OTLP.
- **Labs, part 1:**
  - 15-1 explains its `for` durations, gives the outage timing as seven to nine minutes, and says the budget panel
    goes below zero.
  - 10-1 and 15-2 describe TraceQL metrics as Grafana 13.4.1 shows them, checked in the UI: no separate Metrics
    switch; a query ending in `rate()` draws a graph, with **Metrics Options** for step and type.
  - 13-1 and 13-2 stop the port forwards before `docker compose start`.
- **Labs, part 2:**
  - `check.sh` takes `GRAFANA_AUTH`.
  - Loki retention now has the compactor with `retention_enabled` (checked live).
  - 09-2 runs `promtool check config` before recreating Prometheus.
  - The lab plans (`meta.json`) for 09-1, 09-2, 13-1, 13-2, 15-1 and 16-1 now match their guides.
- **Answered, not changed:**
  - The `instance` label really is the service instance id; the distro sets it, checked on the stack.
  - The panel title "Latency p95 (seconds)" already existed before 15-1.
  - The Collector deprecation versions in obs.09 (batch removal planned in v0.177.0, exporter batching on by default
    from v0.171.0) are from the Collector's own deprecation notice.
  - obs-prometheus.36's "about five minutes" timing nit is left: the lesson is shared, its video is live in the PCA
    course, and changing the script would re-render it.

**Quiz balance:** after the reviews, the correct option was the shortest (or tied for shortest) in 102 of 160
questions. A separate pass lengthened correct options or tightened distractors:
- The correct option is now strictly shortest in 22 questions and tied in 14.
- It is never the longest, and never 8 or more characters shorter than every distractor.
- No question has more than one defensible answer.

## Import

- **Import dry run on #159:** `would update`, with:
  - 16 sections and 26 new lessons;
  - 32 lessons shared with another course by key;
  - 24 labs and 16 quizzes (160 questions);
  - 2 free previews.
- **Import on merge (run 51745536042):** `updated` with the same counts. The live course page showed **Coming soon**,
  58 lessons and 24 labs, with no console errors.
- **Renderer sync:** wm-course-renderer #138 added 26 English job files.
  - In all of them, `course_title` is `""` and there is no `hold`.
  - The slug was added at the end of `jobs/order.txt`.
  - Renderer CI passed: job-files, sample and no-internal-hosts.
  - Merged.
- **Claims:** `claim_video_lessons observability-prometheus-grafana-opentelemetry` (run 51746859176) claimed 26 lessons.

## Every video names no course (P10-41/42, CB49-07)

- **New jobs:** 26, all with `course_title: ""`. Narration and scene text name no course, and the shared `obs.*`
  lessons say nothing like "in this course".
- **Reused jobs (32):** each has exactly one job, 31 in the PCA folder and one in the KCNA folder. `course_title` is
  `""` in all 32.
  - A search for course names (`this course`, `PCA`, `KCNA`, `exam prep`, `Zero to Pro`) matched only `course_slug`,
    `course_url` and the YouTube description. The renderer doesn't draw those (renderer #86).
- **Stills:** the title (2 s) and end (last second) stills of all 32 reused jobs were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills <t> --no-voice`.
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle; some also show the official
    Prometheus or OpenTelemetry logo.
  - End cards say "Thanks for learning with us" and "See you in the next lesson".
  - No course name appears.

  ![Reused lessons, stills 1](screenshots/cb49-reused-stills-1.jpg)
  ![Reused lessons, stills 2](screenshots/cb49-reused-stills-2.jpg)
  ![Reused lessons, stills 3](screenshots/cb49-reused-stills-3.jpg)

## Renders

- Renderer #138 synced the 26 new jobs; `claim_video_lessons` (run 51746859176) claimed 26.
- I dispatched `daily` (limit 100) only when no run was queued or pending, and never used `only`.
  - My first dispatch (51746929628) was replaced by another session's dispatch, as GitHub keeps one pending run per
    group.
  - Run 51749571082 picked all 26 of this course's jobs and published **26 of 26** (07:47–08:02 UTC, 25 Dec).
  - I queued one more run (51751089026) behind it, under the rule.
- **The 32 reused lessons:** their videos were re-rendered after the global re-render cutoff (22 Dec 17:28 UTC), in
  runs 51270911287, 51275094259, 51279729509, 51287397446 and 51468950022.
- **Totals:** the renderer's `state/published.json` has a video for all **58 of 58** lesson ids, every one made after
  the cutoff. That is 4 hr 26 min in total, of which 2 hr 2 min is new; the course page shows "58 video lessons
  (4 hr 27 min)".
- **Spot check:** the opening and end stills of two new videos (the stack overview and kube-prometheus-stack) show
  the brand, the title and the end card, with no course name.

  ![New lessons, stills](screenshots/cb49-new-stills.jpg)

## Cover

- A new house-style cover from `docs/design/course-images/render.js`.
  - **Centre:** the Grafana mark.
  - **Tiles:** Prometheus, OpenTelemetry, Kubernetes, Docker, Python and a chart glyph. All are Simple Icons marks or
    the file's own glyph; none is drawn by hand.
- It was set with `set_course_images observability-prometheus-grafana-opentelemetry --replace` (run 51748472527: "cover
  set"). The course had an older cover, so `--replace` was needed.

## Tool logos on the course page

The course page lists nine tools.
- **With logos (6):** Prometheus, Kubernetes, Alertmanager, Docker Compose, OpenTelemetry and Grafana.
- **A letter "G" instead of a logo (3):** **Grafana Loki**, **Grafana Tempo** and **Grafana Alloy**. These were
  reported to the parent session; adding tool icons is site work (`set_tool_icons`).

## Live check (Playwright, Chromium, logged out)

Run on 25 Dec after publishing.
- **Publish:** `set_course_price_and_publish observability-prometheus-grafana-opentelemetry 149 publish`. Dry run
  51752629167, then `--apply` in run 51752816148: price 0.00 → ₹149, Coming soon → Published, one launch announcement
  sent.
- **Free previews:** lesson 1 and lab 1. The `set_free_previews` dry run (51752954691) found nothing left to change.
  Both open while logged out.

| Page | Desktop 1440 | iPhone 13 |
| --- | --- | --- |
| Course `/courses/observability-prometheus-grafana-opentelemetry` | 200, scroll 1440/1440, 0 console errors | 200, 390/390, 0 errors |
| Lesson 1 (free preview) | 200, 1440/1440, video loaded (readyState 4), 0 errors | 200, 390/390, video loaded, 0 errors |
| Lab 1 (free preview) | 200, 1440/1440, 0 errors | 200, 390/390, 0 errors |

The course page shows:
- ₹149 and the new cover;
- 58 video lessons (4 hr 27 min);
- 24 guided hands-on labs;
- 16 quizzes (160 questions).

The first load straight after publishing still showed Coming soon from the page cache. It was correct a minute later.

![Course, desktop](screenshots/cb49-live-course-desktop.jpg)
![Course, phone](screenshots/cb49-live-course-phone.jpg)
![Lesson, desktop](screenshots/cb49-live-lesson-desktop.jpg)
![Lesson, phone](screenshots/cb49-live-lesson-phone.jpg)
![Lab, desktop](screenshots/cb49-live-lab-desktop.jpg)
![Lab, phone](screenshots/cb49-live-lab-phone.jpg)

## Left for the owner (Admin)

- Category is not set (Admin only); SEO fields are the defaults.
- The three Grafana tools above have no logo yet.
