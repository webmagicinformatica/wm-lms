# CB11 Google Cloud Professional Cloud DevOps Engineer Exam Prep: test report (23 Dec 2026)

**What was built:** the whole `google-cloud-professional-cloud-devops-engineer-exam-prep` course in `wm-content`:
14 sections, 63 lessons, 18 labs and 14 quizzes (140 questions). Each lesson has `lesson.md` notes and an English
`video.json`; there is no Hindi narration (owner decision). There are also two 50-question practice exams, and the
course is linked to the certification.
- **Lessons:** 8 are reused from the library (`core-*`), 12 are new shared lessons (`gcp-start.01/.02`, `gcp-iam.01`,
  `gcp-ops.01`–`.07`, `gcp-security.01/.02`) and 43 belong to this course only.
- **Labs:** 18 labs in the learner's own Google Cloud project, each with a cost note and clean-up steps. Lab 01 sets up
  the project with a budget alert; labs 06-2 → 08-1 → 10-1 → 11-1 → 11-2 → 12-1 share one Cloud Run service and its
  canary tag; lab 14-1 deletes everything, including the IAM grants.
- **Exam source:** sections follow the new exam guide (replaced 23 Nov 2026, read 22 Dec): five sections weighted
  18/30/18/22/12 %, transcribed to `generator/inputs/exam-guides/`.

**Written in the session with subagents, no Anthropic API** (owner, 22 Dec: "use claude code usage"). Nine writer
subagents wrote the notes, video scripts, labs and quizzes in the generator's formats. Each item was saved through
the generator's own checks (`ContentRun.check()` / `save()`, renderer `validate-jobs --strict`, style, quiz and lab
checks). The mock pack was assembled offline with the mock stage's own functions (`assemble`, `check_links`). No paid
Curriculum run was started: cost $0.

**PRs:**
- wm-lms: #241 (plan, BLUEPRINT v45), #264, #268, #271 (tracker), #266 (mock-test pack), #295 (this report).
- wm-content: #28 (course, mock pack and reports).
- wm-course-renderer: #91 ("Video jobs from wm-content", which carried CB11's 55 new English jobs; merged 04:52 UTC).

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --fix` | **0 errors**, before and after the review fixes |
| `python3 tools/validate.py --renderer .renderer` (renderer `validate-jobs`) | 0 errors |
| `python3 -m tools.curriculum check <slug>` | 0 problems |
| Unit tests | OK (4 skipped) |
| Mock pack, site validator (`app.services.mock_import.validate`) | OK: 2 exams × 50 questions; 148 reference links checked, 0 dropped |
| CI on #28 ("Library checks", "Import to the site" dry run) | green (re-run after the Actions billing block Y-41 was cleared) |

## Import

- **Import dry run on #28:** would create the course as **Coming soon** with 55 new lessons, 8 shared, 18 labs and 14
  quizzes; nothing removed.
- **Import on merge (run 51247737243):** success. The live catalogue showed 63 lessons, 18 labs and 14 quizzes,
  Coming soon.
- **Renderer sync:** the sync run for the merge commit (51247853571) failed with "the sync pull request changed
  meanwhile" (another course was syncing at the same time). The next sync put CB11's 55 jobs into renderer #91,
  which passed renderer CI and was merged.
- **Claims:** `claim_video_lessons google-cloud-professional-cloud-devops-engineer-exam-prep` (run 51250891563)
  claimed 55 lessons.
- **Mock tests:** wm-lms #266 added the pack; `import_mock_tests` (run 51252683817) imported "Cloud DevOps Engineer ›
  Practice Exam 1/2: 50 questions" each. `/api/catalog/certifications/google-cloud-professional-cloud-devops-engineer`
  lists the course.

## Every video names this course or no course (P10-41/42)

- The 8 reused lessons' videos were all published after the `state/rerender.json` cutoff (22 Dec, 17:28 UTC), in runs
  51152380767, 51165427526 and 51185511515, so they were made by the renderer that never draws `course_title`
  (`src/job.js`, since renderer #80).
- Four of those jobs still carry `course_title` "DevSecOps: Secure the Pipeline" or "CI/CD with GitHub Actions". The
  field is not drawn, so no re-render was needed, and the jobs were left unchanged (wm-content rule 11: never change
  a key another course uses).
- All 55 new jobs name no other course.

## Videos

- **New lessons (55):** rendered in the shared `daily` queue, dispatched by hand under the queue rule (no dispatch
  while a run is already waiting), with limit 100. The course was 20th in `jobs/order.txt`:
  - Run 51287397446 (limit 100) published 32 CB11 videos.
  - Run 51290566722 published the other 23. All 55 render jobs succeeded.
- **Check from the site:** `claim_video_lessons google-cloud-professional-cloud-devops-engineer-exam-prep`
  (run 51301949842) claims **0** lessons, so no lesson of the course is without its video. The catalogue shows 63 of
  63 lessons as video, 12 h 22 min in all.
- **Reused lessons (8):** they already had videos (see above), so none was re-rendered.

## Independent reviews and fixes

Three agents reviewed the course; none of them wrote the content. They checked facts against the current Google Cloud
documentation, walked every lab's commands and console steps, checked names across the chained labs and product names
for logo matching (P10-45: full product names, one per diagram node, no logos described). Every finding was fixed in
wm-content #28.

**Sections 1–7 (about 12 fixes)**

| Where | Finding | Fix |
|---|---|---|
| Lab 02-1, `gcp-iam.01` | Audit-log steps didn't turn on Data Access logs for the Cloud Run Admin API | added, with the cost note |
| Lesson 04 | Old product name for Log Analytics | renamed to Observability Analytics |
| Lesson 06 | Terraform module pinned to an old major; no Python venv | `~> 18.0`; venv step added |
| Lesson 15 | Old Terraform version | 1.17.3 |
| Quiz 05 Q3 | Tag regex in the Cloud Build trigger | `^v.*` |
| `gcp-security.01` | Cloud KMS key deletion rules were loose | corrected to the current documentation |
| `gcp-security.02` | Secret Manager `latest` alias described loosely | corrected to the current documentation |
| Labs 06-1, 07-1, 07-2, lesson 07 | Command flags and wording | fixed |

**Sections 8–14 and the whole lab chain**

| Where | Finding | Fix |
|---|---|---|
| Labs 06-2, 08-1, 10-1, 11-1, 11-2, 12-1 | The canary revision tag wasn't the same across the chain | one tag name throughout |
| Lab 08-1 | `--remove-tags` misused; Monitoring services described as auto-detected | fixed; services are *candidates* added through **Define service** |
| `gcp-ops.03`, quiz 08 | Same "auto-detected" wording | fixed |
| Lab 09-1 | Expected output missing | added |
| Lab 13-1 | Recommender API not enabled | enables `recommender.googleapis.com` |
| Lab 14-1 | Path B clean-up incomplete; IAM grants left behind | complete deletions with the real resource names; grants removed |
| `gcp-ops.05`, lessons 29 and 43, quiz 10 | Old Log Analytics name | Observability Analytics |
| Lesson 43 | Slack alerting described wrongly | fixed: Slack is a native notification channel type |
| `gcp-ops.04/.05` | Shared lessons' tags named this course | tags are course-neutral |
| Lessons 42/43 | Titles used "part 1/2" (banned phrase) | "Final review: foundations, CI/CD and SRE" and "Final review: observability, troubleshooting and cost" (keys unchanged) |

**Mock tests (100 questions):** 5 rewritten: zonal managed instance group surge limits, the Provisioned Throughput
dedicated header, per-PR GKE namespaces, Cloud Build approvals, and an Archive bucket with Bucket Lock (four of these
replaced questions that overlapped between the two exams).

## Live check (Playwright, Chromium, logged out)

**Before publishing** (Coming soon), at desktop 1440×900 and iPhone 13:
- **Course, certification and mock-test pages:** 200, the new copy and counts; the certification lists the course;
  the mock pack shows two 50-question exams.
- **No horizontal scroll** (1440/1440 and 390/390) and **no console errors**.

Screenshots: `cb11/{course,cert,mock}-{desktop,iphone13}.png`.

## Published

- **Dry run** (run 51300700811): price 0.00 → 149 INR; COMING_SOON → PUBLISHED; one launch announcement (waitlist
  email and push); lesson 1 and lab 1 become free previews.
- **`--apply`** (run 51301402973): saved, 1 launch announcement sent.
- **Live** at https://webmagicinformatica.com/courses/google-cloud-professional-cloud-devops-engineer-exam-prep:
  ₹149, 63 video lessons (12 h 22 min), 18 labs, 14 quizzes. Free previews: "The Professional Cloud DevOps Engineer
  exam: five sections and the November 2026 guide" and "Lab: Create your DevOps lab project with a budget alert".

**Playwright, logged out, desktop 1440×900 and iPhone 13:**

| Page | Desktop | iPhone 13 |
|---|---|---|
| Course page: ₹149, "Log in to enroll" | 1440/1440, 0 errors | 390/390, 0 errors |
| Free-preview lesson: video player (4:48, chapters), notes | 1440/1440, 0 errors | 390/390, 0 errors |
| Free-preview lab: goal, where and cost, steps | 1440/1440, 0 errors | 390/390, 0 errors |
| A locked lesson | redirects to the login page, 0 errors | same |

- **No horizontal scroll** and **no console errors** on any of the eight pages.
- **Not checked:** locked lessons and labs from inside, because there is no learner test login.

Screenshots: `cb11/live-{course,lesson,lab,locked}-{desktop,iphone13}.png`.

![Course page, iPhone 13](cb11/live-course-iphone13.png)
![Free-preview lesson, desktop](cb11/live-lesson-desktop.png)
![Free-preview lab, iPhone 13](cb11/live-lab-iphone13.png)
