# CB41: Google Cloud Professional Cloud Architect Exam Prep (`google-cloud-professional-cloud-architect`)

This is the test report for the rebuilt Professional Cloud Architect course, its new mock pack and its launch (24 Dec 2026).
- Brief: `docs/briefs/cb41.md`.
- Plan: BLUEPRINT v82.
- Tracker: CB41-00…12.

## What shipped

- **Course:** 15 sections, 100 video lessons, 10 labs and 15 quizzes (150 questions).
  - It follows the current exam guide (v6.1), transcribed with its four case studies in wm-content `generator/inputs/exam-guides/google-cloud-professional-cloud-architect.md`. The guide has six sections, weighted 25 / 17.5 / 17.5 / 15 / 12.5 / 12.5%. The case studies are Altostrat Media, Cymbal Retail, EHR Healthcare and KnightMotives Automotive.
  - Prerequisite: `google-cloud-associate-cloud-engineer`.
  - **44 new lessons:**
    - `gcp-pca.01–.36`: a shared family owned by this course, registered in `generator/inputs/gcp-shared.md` (wm-content #93).
    - `google-cloud-professional-cloud-architect.01–.08`: the exam, reading a case study, one lesson per case study, and two final reviews.
  - **56 reused lessons** that already had videos: `gcp-core`, `gcp-ace`, `gcp-cdl`, `gcp-start`, `gcp-ops`, `gcp-iam`, `gcp-security`, `gcp-ai`, `core-exam`, `core-cicd`, and some Cloud DevOps Engineer lessons.
  - **Labs:** all run in Cloud Shell in the learner's own `pca-lab` project. Each lab lists its cost and ends with a clean-up. Topics:
    - the lab project, a budget and Cloud Shell;
    - a regional MIG with autohealing and autoscaling;
    - Cloud Run traffic splitting;
    - bucket retention, lifecycle and recovery;
    - a global load balancer with Cloud Armor in front of Cloud Run;
    - a Gemini model and a pre-built AI API;
    - CMEK and service account impersonation;
    - Sensitive Data Protection;
    - the Pub/Sub emulator, then Terraform;
    - an uptime check, an alert and an SLO.
- **Mock pack:** `mock-tests/google-cloud-professional-cloud-architect.json`, a new pack (none existed).
  - Two practice exams of 50 questions each, split by section weight (13/9/9/7/6/6).
  - Exam 1 has 10 case-study questions and exam 2 has 11 (the guide says 20–30%).
  - Each question has 1–3 references to the official docs. 105 links were checked and the 2 dead ones were dropped.
  - Linked to the course and imported with `import_mock_tests` (#406, run 51509967208), which also filled in the certification's details.
- **Cover:** `course_images/google-cloud-professional-cloud-architect.jpg` in the house style. The Google Cloud mark is in the centre, with Kubernetes, Gemini, BigQuery, globe, shield and database tiles. Nothing is drawn as a logo.
  - Set with `set_course_images --replace`, because the old Coming-soon course already had a cover.

| Section | Lessons | Labs |
|---|---:|---:|
| 1 Start here: the exam, the case studies and your lab project | 5 | 1 |
| 2 Designing for business and technical requirements | 8 | 0 |
| 3 Designing and provisioning compute | 9 | 2 |
| 4 Designing storage, databases and data processing | 8 | 1 |
| 5 Designing networks: VPC, hybrid connectivity and load balancing | 8 | 1 |
| 6 Planning migrations and the road ahead | 4 | 0 |
| 7 Designing AI and ML solutions on Google Cloud | 8 | 1 |
| 8 Designing for security | 14 | 1 |
| 9 Designing for compliance | 4 | 1 |
| 10 Analysing and defining technical processes | 5 | 0 |
| 11 Analysing and defining business processes | 4 | 0 |
| 12 Managing implementation | 7 | 1 |
| 13 Ensuring solution and operations excellence | 8 | 1 |
| 14 The four case studies | 4 | 0 |
| 15 Final review and exam readiness | 4 | 0 |

## Checks before import

- `python3 -m tools.curriculum check google-cloud-professional-cloud-architect`: 0 problems.
- `python3 tools/validate.py --renderer …`: 0 errors, 0 warnings.
- wm-content unit tests: 104 passed, 4 skipped.
- Every new lesson's narration is at least 550 words. Narration is English only.

## Independent reviews

Three agents that had not written the content reviewed it. Every finding was fixed, except the one noted.

- **Review A** (shared `gcp-pca.01–.19` and the 8 course lessons): 6 must-fix and 5 should-fix. Examples:
  - KnightMotives' cars are split by drivetrain (BEV vs hybrid and ICE), not by age.
  - BigQuery multi-region datasets don't survive the loss of a region on their own.
  - Dedicated Interconnect now has 400 Gbps circuits too.
  - AutoML Text has been shut down.
  - The EHR worked example used Migrate to Containers for apps that are already containerised.
- **Review B** (`gcp-pca.20–.36`, the 10 labs and the 15 quizzes): 3 must-fix and 12 should-fix. Examples:
  - The Gemini lab used `gemini-2.5-flash`, which retired on 20 Oct 2026; it now uses `gemini-3.8-flash`.
  - A log view filter used a field log views don't accept.
  - CSEK is deprecated for Compute Engine disks only.
  - Cloud HSM is FIPS 140-3 Level 3.
  - Autokey can also be enabled per project.
  - DORA's metric is now "change fail rate", and there is a fifth metric.
  - The KMS clean-up now removes the rotation schedule.
  - The Pub/Sub lab uses a virtual environment and retries its pull.
- **Mock accuracy review** (all 100 questions): no wrong answer keys. It found 4 must-fix and 8 should-fix:
  - Exam 1 had no case-study questions, so 10 were turned into case-study questions.
  - Three facts were tested in both exams: Autoclass, Spanner multi-region, and "build once, promote".
  - One prompt added details that aren't in the Cymbal case study.
  - One option said "Dataproc", which the library calls Managed Service for Apache Spark.
  - Four objective tags were wrong.
  - Not changed: some reference titles use old product names (such as "Vertex AI Search"). They mirror Google's own page titles.

## Import

- wm-content #97: the PR's import dry run, then the merge, imported the course as Coming soon. The first import on main hit 502s during a site deploy and passed when re-run.
- Learner records before the replace (CB41-01): 93 active enrolments (92 manual, 1 from a ₹0 order), no paid money and no progress. So the replace went ahead under the owner's rule.
- **Replace** (manual Import, one course):
  - Dry run: run 51509964193.
  - Import: run 51510301957.
  - The current structure was backed up to Blob first: `course-backups/google-cloud-professional-cloud-architect-20261224T043536Z-…json`.
  - Removed: 50 old lessons, 7 quizzes and 14 sections.
- Afterwards, `course_learner_records` reported 15 sections, 100 lessons, 15 quizzes and 10 labs. **Enrolments are still 93** (92 manual, 1 free).

## Videos

- Renderer #127 added 44 English job files, all with `course_title: ""`.
  - `validate-jobs --strict`: 0 problems in 44 files.
  - The slug was added to the end of `jobs/order.txt`.
- `claim_video_lessons` claimed 44 lessons. The `daily` workflow was dispatched by hand (limit 100), only when no run was waiting behind a running one.
- `daily` run 51512013961 (04:56–06:14 UTC) rendered all 44 new videos. `course_learner_records` then reported **100 of 100 lessons with a video**, with enrolments still 93.

### Stills of reused lessons (P10-41/42)

- The renderer never draws `course_title`. Most of the 56 reused job files still carry their first course's title; the stills confirm it isn't shown.
- All 56 reused jobs were rendered locally to stills (`RENDER_FAKE_VOICE=1 … --stills auto --no-voice`). Each pair shows a lesson's title card and its end card:
  - [`cb41-reused-stills-1.jpg`](screenshots/cb41-reused-stills-1.jpg)
  - [`cb41-reused-stills-2.jpg`](screenshots/cb41-reused-stills-2.jpg)
  - [`cb41-reused-stills-3.jpg`](screenshots/cb41-reused-stills-3.jpg)
  - [`cb41-reused-stills-4.jpg`](screenshots/cb41-reused-stills-4.jpg)
- **Title cards** show only the brand, the lesson title and its subtitle, some with a tool icon.
- **End cards** say "Thanks for learning with us / See you in the next lesson".
  - Seven reused Cloud DevOps lessons show a "Next: …" topic line instead, such as "monitoring and logging across many projects".
  - That line names a topic, not a course. It was left as it is, as in CB40.

## Live checks (Playwright, Chromium, logged out)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/google-cloud-professional-cloud-architect` | 200, Coming soon, "Notify me", 100 lessons (about 17 hr 31 min), labs, 150 quiz questions, "Practice for…"; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| `/certifications/google-cloud-professional-cloud-architect` | 200; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| `/mock-tests/google-cloud-professional-cloud-architect` | 200, 100 questions; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Coming soon, iPhone 13](screenshots/cb41/pre-iphone13-courses_google-cloud-professional-cloud-architect.jpg)

## Publishing

- `set_course_price_and_publish google-cloud-professional-cloud-architect 149 publish`:
  - The dry run showed ₹8,000 → ₹149 and Coming soon → Published.
  - `--apply` (run 51530061098) saved it. No launch announcements were sent.
- ₹149 follows the size rule: 100 lessons is "large" (over ~50).

## Live checks after publishing

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/google-cloud-professional-cloud-architect` | 200, ₹149, "Log in to enroll", "Free preview", 100 lessons · 10 labs · 15 quizzes, 93 enrolled, "Practice for…"; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| Lesson 1 (free preview) | 200; opens logged out; "Free preview"; video player (4:02); 0 errors | 390 = 390; 0 errors |
| Lab 1 (free preview) | 200; opens logged out; "Free preview"; 0 errors | 390 = 390; 0 errors |
| A paid lesson (Well-Architected Framework) | Redirects to `/login?next=…`; 0 errors | 390 = 390; 0 errors |
| `/mock-tests/google-cloud-professional-cloud-architect` | 200, 100 questions; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Published, iPhone 13](screenshots/cb41/post-iphone13-courses_google-cloud-professional-cloud-architect.jpg)
![Lesson 1, iPhone 13](screenshots/cb41/post-iphone13-courses_google-cloud-professional-cloud-architect_lessons_6c89396f-19cf-4c63-8954-cf923a57fb81.jpg)
![Lab 1, iPhone 13](screenshots/cb41/post-iphone13-courses_google-cloud-professional-cloud-architect_labs_7c2d2d74-6710-4108-bb74-38d3668fae68.jpg)

## Result

Published at ₹149: https://webmagicinformatica.com/courses/google-cloud-professional-cloud-architect
