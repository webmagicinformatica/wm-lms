# CB29 AWS Certified Cloud Practitioner (CLF-C02) Exam Prep: test report (23 Dec 2026)

**What was built:** the course `aws-certified-cloud-practitioner` in `wm-content`. It replaces the old 130-lesson
Coming-soon course of the same slug. The CLF-C02 mock pack was refreshed in place, and the short duplicate course
`aws-cloud-practitioner-clf-c02-prep` was retired.

- **Size:** 16 sections, 79 lessons, 13 labs and 16 quizzes (160 questions).
- **Lessons:**
  - 47 reused from the library (shared AWS, exam-skills and SAA lessons).
  - 28 new shared lessons: `aws-core.03`–`.14`, `aws-security.07`–`.11`, `aws-iam.07`, `aws-compute.06`,
    `aws-db.05`, `aws-storage.07`, `aws-apps.01`–`.02`, `aws-cost.02`–`.04` and `aws-ops.18`–`.19`. They are written
    course-neutral and registered in `generator/inputs/aws-associate-shared.md` (wm-content #51).
  - 4 lessons belong to this course only, `aws-certified-cloud-practitioner.01`–`.04`: the exam, a service drill and
    two domain reviews.
- **Narration:** English only. Every new lesson has about 600–700 spoken words and 7–10 scenes.
- **Labs:** 13 console labs in the learner's own AWS account (us-east-1), within the Free Tier or a few cents. Each
  lab ends with clean-up.
- **Exam source:**
  - The CLF-C02 exam guide v1.3 and the certification page, read on 23 Dec 2026. CLF-C02 is still the current exam.
  - 4 domains weighted 24/30/34/12 %. The exam has 65 questions (50 scored) in 90 minutes, and the pass mark is 700.
  - Transcribed to `generator/inputs/exam-guides/aws-certified-cloud-practitioner.md`, with current-state notes.

**Written in the session, not by the Claude API.**
- There's no API key. The work was written against the generator's dry-run prompts, with at most one subagent at a
  time.
- Everything was saved with `tools/ingest_answers.py`.
- No paid Curriculum or `mock` run was started.

**PRs:**
- wm-lms: #331 (plan BLUEPRINT v67, mock pack refresh, `retire_course`, redirect, tracker) and this report.
- wm-content: #57 (course content).
- wm-course-renderer: #106 (the shared sync PR; CLF added 32 jobs) and #107 (aws-iam.01 narration).

## Learner records and the replace

**Before** (`course_learner_records`, run 51351637622):
- The course was Coming soon at ₹499.98, with 130 old lessons, none of which had a video.
- 69 active enrolments: 67 manual and 2 free.
- Orders: 1 created and never paid, and 2 ₹0 free orders.
- No progress.

**Decision:** the owner rule "Same rule for all" (CB29-02a, v67): replace the old lessons, and keep the learners'
access.

**The replace:**
- #57 was merged and imported as Coming soon.
- The manual `replace` import first ran as a dry run (51391869890), then for real (51397786868).
- It backed up the 33-section structure to Blob first.
- It removed the 130 old lessons, 46 labs, 9 quizzes and 17 sections, and kept the 47 reused lessons with video.

**After** (run 51398737354):
- 16 sections, 79 lessons, 16 quizzes and 13 labs.
- **Enrolments are still 69** (67 manual, 2 free). Orders are unchanged.

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer` | **0 errors, 0 warnings** |
| `python3 -m tools.curriculum check aws-certified-cloud-practitioner` | 0 problems |
| Unit tests (`tools/tests`) | OK (4 skipped) |
| Secrets, LMS hostnames, SAS URLs in the new content | None |
| CI on #57 ("Library checks", "Import to the site" dry run) | Green. A local renderer symlink was committed by mistake, which broke the first run; it was removed in the PR |

## Reviews (independent, split by sections)

**Sections 1–7:** 2 high, 7 medium and 11 low findings, all fixed.
- Changing the Support plan is no longer a root-only task (checked against the IAM root-user page).
  - Also fixed in the shared lesson `aws-iam.01`, which 4 courses use. Its video was re-rendered (CB29-07a).
- Application Discovery Service and Migration Hub closed to new customers on 7 Nov 2025; AWS Transform is named as
  the path. Oracle to Aurora PostgreSQL is labelled a refactor.
- Security Hub CSPM wording. The GuardDuty trial is the "first time in an account and Region".
- Lab steps: MFA already set, Region notes, the CloudShell file path and template replacement.
- Narration facts that were missing from the notes were added to the notes.

**Sections 8–16:** 0 high, 7 medium and 9 low findings, all fixed.
- AppStream 2.0 is now named Amazon WorkSpaces Applications. Both names are kept, because the exam guide still uses
  the old one.
- FSx File Gateway closed to new customers (October 2024).
- AWS Batch scales to zero only with a managed compute environment.
- The EC2 Instance Connect lab step uses the AWS prefix list, not My IP.
- Shared lessons no longer point to other lessons ("covered separately").
- Every public IPv4 address is charged.
- Quiz answer-length cues and a weak distractor were fixed.

## Mock pack (`aws-certified-cloud-practitioner.json`)

- **Refreshed in place:**
  - Amazon Quick (formerly QuickSight).
  - AWS Health Dashboard.
  - The current Support plans (Developer, Business and Enterprise On-Ramp end on 1 Jan 2027).
  - The Kiro note.
  - `link_courses` set to this course.
- **Independent accuracy review:** every answer key is correct. Fixed:
  - The Security Hub CSPM explanation.
  - "S3 File Gateway".
  - Domain labels by task statement: five questions were replaced or relabelled. Exam 0 is 16/19/22/8; exam 1 is
    14/19/24/8.
  - Answer-length cues, a prompt that gave away its answer, and small explanation updates.
- `import_mock_tests` (run 51392563158): CLF-C02 Practice Exams 1 and 2, 65 questions each.

## The short course is retired

- `retire_course aws-cloud-practitioner-clf-c02-prep aws-certified-cloud-practitioner`:
  - dry run 51392973364, then `--apply` (51393385276);
  - the course went from Coming soon to ARCHIVED;
  - it had 0 learners and no certification, learning-path or featured links, so there was nothing to move.
- `/courses/aws-cloud-practitioner-clf-c02-prep` (and its sub-paths) now redirects **308** to
  `/courses/aws-certified-cloud-practitioner`. This is the `RETIRED_COURSES` map in `frontend/next.config.ts`.
  Checked live.

## Renders and videos

- The renderer sync (#106) wrote 32 English jobs, all with `course_title: ""`, and added the slug to `jobs/order.txt`
  after the courses already there.
- `claim_video_lessons` claimed 32 lessons.
- They were rendered by `daily` runs that other sessions had already queued (the queue rule allowed no extra
  dispatch). `course_learner_records` (run 51423984562): **lesson videos 79/79**.
- **Every video names no course:**
  - Stills were made of the opening and the end of all 47 reused videos, with the current renderer
    (`RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills 2` and `<end-2> --no-voice`).
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle. End cards say "Thanks for
    learning with us".
  - Six end cards name the next lesson. Each one is the lesson that follows in this course: IAM building blocks,
    Secrets Manager, Cognito, building a data lake, processing data, and AI services for language.
  - One reused job (`core-exam.03`, in the GH-200 folder) still carries a `course_title`. The renderer never draws it
    (see `src/job.js`), and the still shows no course name.
- **aws-iam.01 re-render:** renderer #107 updates the narration, and the lesson was claimed. The renderer
  `daily` run 51445044810 (`only` set to that job) re-rendered it and published the new video on 23 Dec (CB29-07a).

![Reused lessons, stills 1](screenshots/cb29-reused-stills-1.jpg)
![Reused lessons, stills 2](screenshots/cb29-reused-stills-2.jpg)

## Live check (Playwright, Chromium, logged out, before publishing)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/aws-certified-cloud-practitioner` | 200, "Coming soon", CLF-C02, 79 lessons; 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| lesson 1 (`/courses/…/lessons/<id>`) | redirects to `/login`, as it should; 0 errors | same |
| lab 1 (`/courses/…/labs/<id>`) | redirects to `/login`, as it should; 0 errors | same |
| `/mock-tests/aws-certified-cloud-practitioner` | 200, CLF-C02 practice exams, 65 questions; 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| `/certifications/aws-certified-cloud-practitioner` | 200; 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| `/courses/aws-cloud-practitioner-clf-c02-prep` | ends on the main course page; 0 errors | same |

![Course, desktop](screenshots/cb29-course-desktop.png)
![Course, iPhone 13](screenshots/cb29-course-iphone13.png)
![Pack page, iPhone 13](screenshots/cb29-pack-iphone13.png)

## Publish

- `set_course_price_and_publish aws-certified-cloud-practitioner 149 publish`:
  - The dry run (51425529905) showed price ₹499.98 → ₹149 and Coming soon → Published.
  - This session's permission check refused `--apply`, so the parent session ran it (51426225294, success).
- **No launch email was sent.** The slug had been announced before, and the script announces a course only once.

## Live check after publishing (20:1x UTC)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/aws-certified-cloud-practitioner` | 200, ₹149, "Enroll", 79 lessons; 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| lesson 1 (free preview) | 200, opens logged out; 0 errors | 390 = 390, 0 errors |
| lab 1 | redirects to `/login`; 0 errors | same |
| `/mock-tests/aws-certified-cloud-practitioner` | 200; 0 errors | 390 = 390, 0 errors |
| `/certifications/aws-certified-cloud-practitioner` | 200, ₹149; 0 errors. Its "Coming soon" is step 1 of the track (Cloud Computing Fundamentals), not this course | 390 = 390, 0 errors |
| `/courses/aws-cloud-practitioner-clf-c02-prep` | 308 to the main course, ₹149; 0 errors | same |

- The first desktop load right after publishing still showed the cached Coming-soon page. A reload a minute later
  showed ₹149.

![Published, desktop](screenshots/cb29-published-desktop.png)
![Published, iPhone 13](screenshots/cb29-published-iphone13.png)
