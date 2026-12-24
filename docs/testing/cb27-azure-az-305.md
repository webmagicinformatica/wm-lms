# CB27 Azure Solutions Architect Expert (AZ-305) Exam Prep: test report (23 Dec 2026)

**What was built:** the course `microsoft-azure-architect-design` in `wm-content`, replacing the old 51-lesson
course of the same slug. There was no AZ-305 mock-test pack, so a new one was made.

- **Size:** 15 sections, 70 lessons (about 5 hr 43 min of video), 9 labs and 15 quizzes (150 questions).
  - Each new lesson has `lesson.md` notes and an English `video.json`. There is no Hindi narration.
- **Lessons:**
  - 58 lessons belong to this course only (`microsoft-azure-architect-design.01`–`.58`).
  - 6 new shared Azure design lessons, `az-arch.01`–`.06`, written course-neutral and registered in
    `generator/inputs/azure-shared.md` (wm-content #55). Keys were coordinated with CB26 (`az-admin`), CB28
    (`az-devops`) and CB30 (`az-core`).
  - 6 lessons reused from the library: `core-exam.01/.02/.04/.06/.07/.08`. Their text and videos are unchanged.
- **Labs:** 9 labs in the learner's own Azure subscription (portal and Azure CLI in Cloud Shell). Each states its cost
  and ends with clean-up. Sections 3, 8, 10, 11, 13 and 15 have no lab.
- **Exam source:** Microsoft's AZ-305 study guide ("skills measured as of 17 April 2026"), the exam page and the
  certification page, read on 23 Dec 2026.
  - The four domains weigh 25–30, 20–25, 15–20 and 30–35 %. The pass mark is 700, and the certification needs
    Azure Administrator Associate (AZ-104).
  - Transcribed to `generator/inputs/exam-guides/microsoft-azure-architect-design.md`. Current-state notes on
    retirements and renames are in `generator/inputs/research/microsoft-azure-architect-design.md`.
- **Current facts taught:**
  - Identity: Microsoft Entra External ID instead of Azure AD B2C for new customers, and Cloud Sync first for new
    hybrid deployments.
  - Compute and caching: Azure Managed Redis (Azure Cache for Redis is retiring), and Functions Flex Consumption
    (Linux Consumption is retiring).
  - Networking: private subnets by default for new virtual networks, the retired Basic Load Balancer and Basic
    public IPs, and Front Door Standard/Premium.
  - Data: Microsoft Fabric for new analytics (with mirroring), Azure DocumentDB (formerly Cosmos DB for MongoDB
    vCore), and elastic clusters in PostgreSQL flexible server (Cosmos DB for PostgreSQL is closed to new projects).
  - Operations: Resiliency (formerly Azure Business Continuity Center) and the Azure Monitor Agent.

**Written in the session, not by the Claude API.**
- There's no API key. The lessons, quizzes, labs and mock questions were written against the generator's dry-run
  prompts, with at most one subagent at a time.
- Everything was saved with `tools/ingest_answers.py`, which runs the same `check` and `save` code as the API path.
- No paid Curriculum or `mock` run was started.

**PRs:**
- wm-lms:
  - #330 (plan, BLUEPRINT v64) and #340 (replace decision, v68);
  - #345 (`clear_progress` also clears quiz attempts); #358 (bare video claims) was closed as a duplicate of CB30's #357;
  - #346 (mock pack);
  - this report.
- wm-content: #55 (shared keys), #63 (course and mock pack).
- wm-course-renderer: #109 (sync PR, 64 new jobs).

## Checks before import

- `python3 tools/validate.py --renderer …`: 0 errors, 0 warnings.
- `python3 -m tools.curriculum check microsoft-azure-architect-design`: 0 problems.
- `python3 -m unittest discover -s tools/tests -t .`: OK (4 skipped).
- **Two independent content reviews**, split by sections. All findings were fixed, re-checked and committed.
  - Sections 1–7: 20 findings. The 3 high ones:
    - immutable storage and point-in-time restore can't share an account;
    - blob soft delete does keep overwritten data;
    - Cosmos DB for PostgreSQL is closed to new projects.

    The rest included the Azure DocumentDB rename, Entra admin center paths, and lab 06-1's database never
    auto-pausing in a failover group.
  - Sections 8–15: 22 findings. The 5 high ones:
    - lab 09-1's soft-delete query index;
    - object replication blocks customer-managed failover;
    - MySQL backup retention is 1–35 days;
    - lesson 51's data-plane role;
    - the Resiliency rename.

    The rest included Service Bus zones (not Premium-only), the "failover group" name, Front Door origin lockdown,
    and Functions Dedicated-plan zone redundancy.
- **Import dry run** on wm-content #63: would update in place, with 64 new lessons, 6 shared by key, 15 new
  quizzes and 9 new labs. The old 15 sections were left in place.

## Mock-test pack

- **Pack:** `azure-solutions-architect-expert-az-305`, two practice exams of 50 questions.
  - The domain split per exam is 14 / 11 / 9 / 16, matching the guide weights. Each exam takes 100 minutes, and
    the pass mark is 70 %.
  - About 1 in 6 questions are "Choose two."
- **Checks:** every domain part passed `ingest_answers.py --mock`, which checks:
  - option counts and the correct-answer count;
  - "clearly longest" correct options;
  - no prompt repeated across the two exams;
  - reference hosts.
- **Links:** 116 reference links were checked, and none was dropped.
- **Independent accuracy review:** no wrong answer keys, and 15 findings, all fixed. The 3 high ones:
  - the enhanced VM backup policy's minimum interval is 4 hours;
  - multi-user authorization's Resource Guard can be in the same tenant;
  - CAF migration-strategy terms (rearchitect, not refactor).
- **Import:** imported with `import_mock_tests` (run 51403163116). The course page links the pack.

## Learner records and the replace

**Before** (`course_learner_records`, run 51351660082):
- The course was Coming soon at ₹8,000, with 15 sections, 51 old lessons (none with a video, none shared),
  8 quizzes and no labs.
- 317 enrolments (316 manual, 1 free).
- 1 order (PAID/FREE, ₹0).
- 1 lesson-progress row and 1 quiz attempt, from one learner.

**Owner decision** (23 Dec, BLUEPRINT v68, CB27-03a): "Replace; tiny progress is fine". The standing rule for
course builds is to stop only if real money was paid or more than about 10 learners have progress.

**The replace:**
- The first dry run with `replace` and `clear_progress` (run 51396842591) was refused on the quiz attempt.
  `clear_progress` was extended to back up and clear quiz attempts (#345, which merged with #344's bookmark
  clearing).
- The second dry run (run 51436282527) was refused on 51 video-pipeline rows. These were bare claims that
  `claim_video_lessons` had put on the old lessons. A claim with no upload and no YouTube id no longer blocks a
  replace and goes with its lesson (#357).
- **Dry run** (run 51483510201), after #357 (CB30's same fix) merged in place of my #358, which was closed as a
  duplicate:
  - back up first;
  - remove 51 old lessons, 8 quizzes and 15 sections;
  - clear 1 lesson-progress row and 1 quiz attempt;
  - keep all 70 lessons with video.
- **For real** (run 51483694061): the same changes. The backup went to
  `course-backups/microsoft-azure-architect-design-20261224T013542Z-eaccd2a9e391.json`.
- **After** (`course_learner_records`, run 51483838209):
  - 15 sections, 70 lessons (all with video), 15 quizzes and 9 labs;
  - 6 lessons also linked from another course;
  - **enrolments still 317** (316 manual, 1 free), and the same ₹0 order;
  - 1 lesson-progress row (a new lesson) and no quiz attempts.

## Every video names no course (P10-41/42)

- **New jobs:** all 64 job files for this course on renderer `main` have `course_title: ""`. The renderer never
  draws a course name.
- **Reused jobs:** the 6 reused `core-exam` jobs still carry `course_title: "GitHub Foundations (GH-900) Exam
  Prep"` in their job files. That field is never drawn.
  - All 6 videos were rendered on 23 Dec (05:29 and 06:10 UTC). That is after the re-render cutoff of 22 Dec
    17:28 UTC, so they were made by the renderer that ignores the field.
- **Stills of the opening and end of all 6 reused jobs**, made with the current renderer:
  - title cards show only "WebMagic Informatica", the lesson title and its subtitle;
  - end cards say "Thanks for learning with us";
  - no course name appears.
- **Narration search** of the 6 reused scripts found no course or exam names, no "in this course" and no "next
  lesson".

![Reused lessons: opening and end stills](screenshots/cb27-reused-stills.jpg)

## Videos

- Renderer #109 was merged: 64 English jobs, with the slug added at the end of `jobs/order.txt`.
- `claim_video_lessons` ran (run 51399378970).
- `daily` runs started by other sessions picked the jobs up in order, so I dispatched none myself (queue rule):
  - run 51412997892 made 61 videos;
  - run 51425412619 made the last 3.
  - All 64 succeeded.
- `course_learner_records` (run 51438788907) shows all 70 new lessons with video. Enrolments are still 317.

## Live checks

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| course page (Coming soon, before the replace) | 200; scroll width 1440 = 1440; 0 console errors; links the AZ-305 pack | 390 = 390; 0 errors |
| course page (published) | 200; 1440 = 1440; 0 errors; shows ₹149, 70 video lessons (5 hr 43 min), 9 labs, 15 quizzes (150 questions), the AZ-305 pack card | 390 = 390; 0 errors |
| free-preview lesson 1 (logged out) | 200; the video player loads (4:49); 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| free-preview lab (section 2, governance baseline) | 200; guide renders with CLI blocks; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Course published, desktop](screenshots/cb27-post-course-desktop.png)
![Course published, iPhone 13](screenshots/cb27-post-course-iphone13.png)
![Free preview lesson, iPhone 13](screenshots/cb27-post-lessons-iphone13.png)
![Free preview lab, iPhone 13](screenshots/cb27-post-labs-iphone13.png)

![Course page before publishing, desktop](screenshots/cb27-pre-course-desktop.png)
![Course page before publishing, iPhone 13](screenshots/cb27-pre-course-iphone13.png)

## Publishing

- **Price by size:** 70 lessons is a large course, so ₹149.
- `set_course_price_and_publish microsoft-azure-architect-design 149 publish`: a dry run (run 51483967425), then
  `--apply` (run 51484092182). The price went from ₹8,000 to ₹149 and the status from COMING_SOON to PUBLISHED.
  0 launch announcements were sent.
- **Live URL:** https://webmagicinformatica.com/courses/microsoft-azure-architect-design
- **Mock pack:** https://webmagicinformatica.com/mock-tests/azure-solutions-architect-expert-az-305
