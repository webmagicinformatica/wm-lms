# CB40: Google Cloud Associate Cloud Engineer Exam Prep (`google-cloud-associate-cloud-engineer`)

This is the test report for the rebuilt Associate Cloud Engineer course, its new mock pack and its launch (24 Dec 2026).
- Brief: `docs/briefs/cb40.md`.
- Plan: BLUEPRINT v78.
- Tracker: CB40-00…12.

## What shipped

- **Course:** 17 sections, 88 video lessons, 14 labs and 17 quizzes (170 questions).
  - It follows the current exam guide, transcribed in wm-content `generator/inputs/exam-guides/google-cloud-associate-cloud-engineer.md`. The guide has four domains: setting up a cloud solution environment (~20%), planning and implementing (~30%), ensuring successful operation (~30%), and configuring access and security (~20%).
  - Prerequisite: `google-cloud-foundation`.
  - **26 new lessons:**
    - `gcp-ace.01–.23`: a shared family owned by this course, registered in `generator/inputs/gcp-shared.md` (wm-content #84).
    - `google-cloud-associate-cloud-engineer.01–.03`: the exam, a domain-by-domain review, and scenario practice.
  - **62 reused lessons:**
    - 35 of CB38's `gcp-core.*` (wm-content #86).
    - 27 that already had videos: `gcp-start`, `gcp-ops`, `gcp-iam`, `gcp-security`, `gcp-ai`, `k8s-core`, `core-exam`, plus some Cloud DevOps Engineer and Agentic Architect lessons.
  - **Labs:** all run in Cloud Shell in the learner's own project, on a free trial. Topics:
    - gcloud configurations and budgets;
    - quotas, Cloud Asset Inventory and billing export;
    - VMs with snapshot schedules and images;
    - regional MIGs with rolling updates and Spot templates;
    - an Autopilot cluster plus a Standard cluster with node pools and HPA;
    - Cloud Run with a Cloud Storage–triggered function;
    - Cloud Storage lifecycle and signed URLs;
    - Cloud SQL backup and restore, and BigQuery dry runs;
    - a VPC with network firewall policies and Connectivity Tests;
    - Terraform;
    - the Ops Agent, Data Access logs, sinks and Observability Analytics;
    - alerting and uptime checks;
    - custom roles and Policy Troubleshooter.
  - Every lab ends with a clean-up.
- **Mock pack:** `mock-tests/google-cloud-associate-cloud-engineer.json`, a new pack.
  - Two practice exams of 50 questions each, split by domain weight (10/15/15/10).
  - Each question has 1–3 references to the official docs; all 105 reference links resolve.
  - The pack is linked to the course and imported with `import_mock_tests` (#391, run 51497867613), which also filled in the certification's details.
- **Cover:** `course_images/google-cloud-associate-cloud-engineer.jpg` in the house style, with the Google Cloud mark in the centre and Kubernetes, Terraform, Cloud Storage, BigQuery, terminal and shield tiles. Nothing is drawn as a logo.
  - Set with `set_course_images --replace` (run 51498122316). The old Coming-soon course already had a cover, so `--replace` was needed.

| Section | Lessons | Labs |
|---|---:|---:|
| 1 Start here: the exam, your lab project and gcloud | 5 | 1 |
| 2 Resource hierarchy, identities and organization policies | 5 | 0 |
| 3 APIs, quotas, inventory and billing | 6 | 1 |
| 4 Compute Engine: VMs, disks, images and access | 5 | 1 |
| 5 Scaling VMs, Spot VMs, VM Manager, GPUs and TPUs | 6 | 1 |
| 6 Google Kubernetes Engine: clusters and apps | 7 | 1 |
| 7 Operating GKE: node pools, stateful apps and autoscaling | 4 | 1 |
| 8 Serverless: Cloud Run, Cloud Run functions and events | 2 | 1 |
| 9 AI workloads, notebooks and developer environments | 5 | 0 |
| 10 Storage: Cloud Storage, file storage and loading data | 5 | 1 |
| 11 Databases and data processing | 7 | 1 |
| 12 Networking: VPCs, firewalls, connectivity and load balancing | 6 | 1 |
| 13 Infrastructure as code and AI-assisted tooling | 4 | 1 |
| 14 Logging: audit logs, Logs Explorer and log routing | 4 | 1 |
| 15 Monitoring, diagnostics and platform health | 6 | 1 |
| 16 IAM and service accounts | 6 | 1 |
| 17 Final review and exam strategy | 5 | 0 |

## Reviews

Four independent reviews were run, one agent at a time:
- the new lessons in two halves (`gcp-ace.01–.12` with course lesson .01, then `.13–.23` with .02/.03);
- the 17 quizzes and 14 labs;
- the mock pack.

Every finding was fixed. One yaml comment was dismissed: the `gcp-core` lessons in the same sections teach those topics.

Notable fixes:

- **Current facts:**
  - The shorter renewal exam is offered only until 31 January 2027; after that, you renew by taking the standard exam.
  - Log Analytics is now **Observability Analytics**.
  - Cloud Run "CPU always allocated" is now **instance-based billing**.
  - `kubectl autoscale --cpu=60%` replaces `--cpu-percent`.
  - Deployment Manager has reached end of support.
  - Filestore Basic tiers are legacy.
  - The service-account key constraint is `iam.managed.disableServiceAccountKeyCreation`.
  - FAST stage names changed.
- **Commands:**
  - apt patching uses `--apt-exclusive-packages`.
  - Policy Analyzer expands groups only with `--expand-groups`.
  - Updating a node pool's `--machine-type` recreates the nodes.
  - The Workload Identity Federation flags were corrected.
  - The `rows` alias is reserved in GoogleSQL; lab 10 now uses `row_count`.
- **Labs:**
  - Lab 8 now grants the Eventarc receiver and Run invoker roles to the trigger's service account, and its clean-up removes the `gcf-artifacts` repository and the `gcf-v2-*` build buckets.
  - Snapshot schedules use `--on-source-disk-delete=apply-retention-policy`, and the clean-up removes scheduled snapshots.
  - Labs 6 and 8 say what to do when a Cloud Build permission error comes from the newer default service-account behaviour.
- **Answers and explanations:**
  - A standalone organization exists only for a new Free Trial sign-up.
  - Billing export backfills the current and previous month only into multi-region datasets.
  - Spot VMs have no maximum run time unless you set one.
  - Zonal (Rapid) buckets exist.
  - BigQuery's Data Access logs are always on.

## Learner records and the replace

- **Before** (`course_learner_records`, run 51482335113):
  - Coming soon at ₹8,000, with 125 old lessons.
  - 93 active enrolments (90 manual, 3 free); the 3 orders sum to ₹0.
  - No progress.
- **Decision** (brief rule, BLUEPRINT "Decisions agreed"): replace the old lessons on the safe import path, with a backup first. Everyone enrolled keeps access.
- **Replace:** wm-content #87 was merged and imported as Coming soon. Then the manual Import ran with `replace`:
  - Dry run: 51494954754.
  - Import: 51495047994.
  - The 33-section structure was backed up first, to `course-backups/google-cloud-associate-cloud-engineer-20261224T025117Z-…json`.
  - Removed: 125 old lessons, 16 old sections and 9 old quizzes.
- **After** (run 51495164962):
  - 17 sections, 88 lessons, 17 quizzes and 14 labs.
  - **Enrolments are still 93** (90 manual, 3 free).
  - One lesson-progress row, on a lesson shared with another course.

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer ../wm-course-renderer` | **0 errors, 0 warnings** (after #86 merged) |
| `python3 -m tools.curriculum check google-cloud-associate-cloud-engineer` | **0 problems** |
| `python3 -m unittest discover -s tools/tests -t .` | **OK** (4 skipped) |
| PR #87 "Library checks" and "Import to the site" (dry run) | **pass**; would add 17 sections, 61 new lessons and 27 shared by key, 14 labs and 17 quizzes |
| Mock checker (`ingest_answers --mock`) | 100 questions; 105 links checked, 0 failed |

## Videos

- Renderer #123 (sync):
  - 26 English jobs, each with `course_title: ""`.
  - The 35 `gcp-core.*` lessons are queued by `jobs/google-cloud-foundation`, one job per lesson.
  - `google-cloud-associate-cloud-engineer` is added to `jobs/order.txt` after `google-cloud-foundation`.
  - Checks `job-files`, `no-internal-hosts` and `sample` passed.
- `claim_video_lessons` (run 51495847925): 26 lessons claimed.
- `daily`:
  - A run was already queued, so I waited until none was.
  - Then I dispatched one by hand (limit 100, run 51502012083), queued behind the run in progress.
  - Once both finished, `course_learner_records` (run 51508553949) reported **88 of 88 lessons with a video**, with enrolments still 93.

### Stills of reused lessons (P10-41/42)

- The renderer never draws `course_title` (`src/job.js`), and all 27 reused videos were published after the re-render cutoff in `state/rerender.json` (22 Dec 2026 17:28 UTC).
- Six of those older job files still carry a course title (`core-exam.*` from GH-900, and two Agentic Architect lessons). The stills confirm it isn't drawn.
- The 27 reused jobs were rendered locally to stills (`RENDER_FAKE_VOICE=1 … --stills auto --no-voice`). Each row pairs a lesson's title card with its end card:
  - [`cb40-reused-stills-1.jpg`](screenshots/cb40-reused-stills-1.jpg)
  - [`cb40-reused-stills-2.jpg`](screenshots/cb40-reused-stills-2.jpg)
  - [`cb40-reused-stills-3.jpg`](screenshots/cb40-reused-stills-3.jpg)
  - [`cb40-reused-stills-4.jpg`](screenshots/cb40-reused-stills-4.jpg)
- **Title cards** show only the brand, the lesson title and its subtitle, some with a tool icon.
- **End cards** say "Thanks for learning with us / See you in the next lesson".
  - Two reused Cloud DevOps lessons instead show a "Next: …" topic line: "right-sizing GKE, Cloud Run and Compute Engine", and "a troubleshooting playbook".
  - That line names a topic, not a course, and was left as it is.
- I searched the 27 reused narrations and captions for `this course|exam prep|DevOps Engineer|Agentic Architect|GH-\d+|Digital Leader|Generative AI Leader|next section|Zero to Pro|for beginners`. Nothing matched.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/google-cloud-associate-cloud-engineer` | 200, Coming soon, "Notify me", 88 lessons (about 20 hr 22 min), 14 labs, 17 quizzes, "Practice for Associate Cloud Engineer"; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| `/certifications/google-cloud-associate-cloud-engineer` | 200; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| `/mock-tests/google-cloud-associate-cloud-engineer` | 200, 100 questions; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Coming soon, desktop](screenshots/cb40/pre-desktop-courses_google-cloud-associate-cloud-engineer.jpg)
![Coming soon, iPhone 13](screenshots/cb40/pre-iphone13-courses_google-cloud-associate-cloud-engineer.jpg)

## Publish

- `set_course_price_and_publish google-cloud-associate-cloud-engineer 149 publish`:
  - Dry run (run 51508735509): ₹8,000 → ₹149, Coming soon → Published.
  - `--apply` (run 51508933375): saved, with 0 launch announcements sent.
- **₹149** follows the price-by-size rule (a large course, over 50 lessons).

## Live checks after publishing

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/google-cloud-associate-cloud-engineer` | 200, "Buy just this course ₹149", "Log in to enroll", 93 enrolled, 88 lessons, 14 labs, 17 quizzes; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| Lesson 1 (free preview) | 200; opens logged out; "Free preview"; video player (4:57); 0 errors | 390 = 390; 0 errors |
| Lab 1 (free preview) | 200; opens logged out; "Free preview"; 0 errors | 390 = 390; 0 errors |
| Lesson 4 (paid) | Redirects to `/login?next=…`; 0 errors | 390 = 390; 0 errors |
| `/mock-tests/google-cloud-associate-cloud-engineer` | 200, 100 questions; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| `/certifications/google-cloud-associate-cloud-engineer` | 200; lists Google Cloud Foundation (47 lessons) and this course (88 lessons); 0 errors | 390 = 390; 0 errors |

The ₹199 on the course page is the price for buying the mock pack on its own.

![Published, desktop](screenshots/cb40/post-desktop-course.jpg)
![Published, iPhone 13](screenshots/cb40/post-iphone13-course.jpg)
![Lesson 1, iPhone 13](screenshots/cb40/post-iphone13-lesson1.jpg)
![Lab 1, iPhone 13](screenshots/cb40/post-iphone13-lab1.jpg)

## Notes

- Two reused Cloud DevOps lessons (`google-cloud-professional-cloud-devops-engineer-exam-prep.39` and `.35`) end with a "Next: …" line that names their own course's next topic. It isn't wrong, just generic for this course, so I left it.
- The reused `gcp-ops.04`/`.05` lessons may still say "Log Analytics", which is now Observability Analytics. They belong to the Cloud DevOps course and were left to it.

