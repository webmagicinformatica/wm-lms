# CB21 AWS Certified Solutions Architect – Associate (SAA-C03) Exam Prep: test report (23 Dec 2026)

**What was built:** the course `aws-certified-solutions-architect-associate` in `wm-content`. It replaces the old
191-lesson course of the same slug. The existing SAA-C03 mock-test pack was refreshed in place, not duplicated.

- **Size:** 15 sections, 77 lessons (about 8 hr 2 min), 13 labs and 15 quizzes (150 questions).
  - Each new lesson has `lesson.md` notes and an English `video.json`. There is no Hindi narration.
- **Lessons:**
  - 34 new shared AWS lessons (`aws-core`, `aws-net`, `aws-compute`, `aws-storage`, `aws-db`, `aws-int`, `aws-ops`,
    `aws-security`, `aws-cost`), written course-neutral.
    - They are registered in `generator/inputs/aws-associate-shared.md`.
    - Keys were agreed with the CB22 (SOA-C03) and CB23 (DVA-C03) sessions: CB22 took `aws-ops.05+` and
      `aws-net.10+`, and CB23 took `aws-dev.*`.
  - 28 lessons belong to this course only, `aws-certified-solutions-architect-associate.01`–`.28`.
  - 15 lessons are reused from the library: `core-exam.01/.02/.04/.06/.07/.08`, `aws-iam.01/.02/.03/.06`,
    `aws-net.01`, `aws-security.03/.04` and `aws-ai.01/.02`. Their text and videos are unchanged.
- **Labs:** 13 labs in the learner's own AWS account, in us-east-1 with the console and AWS CloudShell.
  - Each lab states its cost and ends with clean-up.
  - No lab leaves a NAT gateway, database or load balancer running.
  - Sections 13 (migration and hybrid) and 15 (exam strategy) have no lab.
- **Exam source:** the official SAA-C03 exam guide v1.1 (29 Oct 2026) and the certification page, read on 23 Dec 2026.
  - Domain weights are 30, 26, 24 and 20 %. The exam has 65 questions (50 scored, 15 unscored) in 130 minutes, and
    the pass mark is 720.
  - Elastic Transcoder was removed from the in-scope list in v1.1, so it is not taught.
  - Transcribed to `generator/inputs/exam-guides/aws-certified-solutions-architect-associate.md`.
- **Current facts taught:**
  - Snowball Edge has been open only to existing customers since 7 Nov 2025, so AWS Data Transfer Terminal is taught
    instead.
  - Migration Hub is closed to new customers (7 Nov 2025), so AWS Transform is taught.
  - Other current facts: S3 objects up to 50 TB, SQS messages up to 1 MiB, regional NAT gateways, Amazon Data
    Firehose, ElastiCache for Valkey and Redis OSS, Security Hub CSPM, Timestream for InfluxDB, and Amazon EVS.

**Written in the session, not by the Claude API.**
- There's no API key. The lessons, quizzes and labs were written against the generator's dry-run prompts, with at
  most one subagent at a time.
- Everything was saved with `tools/ingest_answers.py`, which runs the same `check` and `save` code as the API path.
- No paid Curriculum or `mock` run was started.

**PRs:**
- wm-lms: #302 (`course_learner_records` script), #308 (plan, BLUEPRINT v57, decision), #323 (mock pack refresh and
  review), #326 (certification exam facts), and this report.
- wm-content: #39 (shared-key registry), #47 (course).
- wm-course-renderer: #105 (sync PR, 62 new jobs).

## Learner records and the replace

**Before the replace** (`course_learner_records`, run 51326778161):
- The course was Coming soon at ₹3,000, with 35 sections and 191 old lessons. None of them had a video or was shared.
  It also had 10 quizzes and no labs.
- 507 active enrolments, all manual. No orders.
- 6 lesson-progress rows from 1 learner. No bookmarks, notes, ratings, posts, quiz attempts or lab progress.

**Owner decision** (23 Dec, BLUEPRINT v57, CB21-03a): "Replace, keep their access".

**The replace:**
- #47 was merged and imported as Coming soon (additive: 62 lessons new, 15 shared, and the old 34 sections left in
  place).
- The manual `replace` + `clear_progress` import ran first as a dry run (run 51348507235), then for real (run
  51349306149).
- The backup went to `course-backups/aws-certified-solutions-architect-associate-20261223T135642Z-c6e601146901.json`.
- It removed exactly the old 35 sections, 191 lessons and 10 quizzes, and backed up then cleared the 6 progress rows
  on removed lessons.

**After the replace** (run 51349692331):
- 15 sections, 77 lessons, 15 quizzes and 13 labs. 15 lessons have video (the reused ones).
- **Enrolments are still 507** (all manual, active). There are still no orders.

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer` | **0 errors, 0 warnings** |
| `python3 -m tools.curriculum check aws-certified-solutions-architect-associate` | 0 problems |
| Unit tests (`tools/tests`) | OK (4 skipped) |
| Secrets, LMS hostnames, SAS URLs in the new content | None |
| CI on #47 ("Library checks", "Import to the site" dry run) | Green |

## Reviews (independent, split by sections)

**Sections 1–8:** 18 findings. 17 were fixed. The one about new AWS spend limits was dropped because it couldn't be
confirmed.
- S3 objects can be up to 50 TB.
- The default gp3 root volume is 8 GiB.
- The HTTP API route in the lab is now `/lab-hello`.
- CloudShell has Docker.
- S3 Express One Zone has a 1-hour minimum storage charge.
- Security Hub CSPM is named correctly.
- Regional NAT gateways are mentioned.
- ALB cross-zone load balancing is correct.
- Lab 06-1 gets a fallback when the reserved concurrency quota is low.
- SSE-C is blocked by default on new buckets.
- ACM certificates are free with integrated services.
- The Identity Center note, SQS poll timing, a Step Functions Choice rule, `s3:TestEvent` and two quiz answers were
  fixed.

**Sections 9–15:** 19 findings, all fixed.
- A duplicated narration line was removed.
- The cost-allocation tag backfill covers 12 months.
- RDS for SQL Server supports 15 read replicas.
- Migration Hub is replaced by AWS Transform.
- Timestream for InfluxDB is named correctly.
- Regional NAT gateways appear in two more lessons.
- CloudFront Anycast static IPs are covered.
- Amazon EVS is included.
- Lab clean-up order and variables were fixed (14-1, 10-1, 12-1).
- Two quiz answers were fixed.
- "Associate-level" wording was removed from shared lessons.

**Rules, checked by both reviewers:**
- No shared lesson names a course or says "in this course".
- No `!` appears on screen.
- Every quiz-scene answer letter matches its option.
- The reviewers' edits to reused lessons owned by published courses were reverted, so those videos stay as they are.

## Every video names no course (P10-41/42)

- **New jobs:** all 62 job files for this course on renderer `main` have `course_title: ""`.
- **Reused jobs:** the 15 reused lessons' jobs (GH-200, Security Specialty and AI Practitioner) also have
  `course_title: ""`.
- **Stills of all 15 reused jobs** were made with the current renderer
  (`RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills 2,<outro> --no-voice`).
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle.
  - End cards say "Thanks for learning with us".
  - No course name appears.
- **Narration search** of the 15 reused scripts for course and exam names found none.
- None of the 15 outros points to a "next topic", so nothing is out of order.

![Reused lessons, stills 1](screenshots/cb21-reused-stills-1.jpg)
![Reused lessons, stills 2](screenshots/cb21-reused-stills-2.jpg)

## Mock-test pack

**What it contains:** `aws-solutions-architect-associate.json`.
- The pack was refreshed in place, so re-import updates questions by position and no duplicate pack was created.
- Three 65-question practice exams. Domains are weighted 20/17/15/13 questions per exam.
- 130 minutes, pass mark 72 %.

**Refresh:**
- Current names are used: Amazon Data Firehose, ElastiCache for Redis OSS, AWS Security Hub CSPM.
- Exam 1 Q64 uses AWS Data Transfer Terminal instead of Snowball Edge.

**Independent accuracy review** (all 195 questions): 12 fixes and no wrong answer keys.
- Outdated (5):
  - Aurora Serverless v2 scales to 0 ACUs.
  - The DynamoDB PITR recovery period is configurable.
  - An S3 Select distractor was replaced.
  - CloudHSM is FIPS 140-3 Level 3 (hsm2m.medium).
  - Security Hub CSPM is named correctly.
- Misleading (3): Route 53 weighted routing with 0-weight records, the EFS Regional file system, and Lambda with an
  internet gateway.
- Minor (4): Instance Scheduler on AWS, two explanation letters, and a reference title.
- All 178 reference URLs return HTTP 200.

**Import:** `import_mock_tests` updated the three exams in place. `link_courses` links the course to the
certification ("Exam prep"), and the certification page lists it. #326 fills the certification's empty exam facts.

## Live check (Playwright, Chromium, logged out)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/aws-certified-solutions-architect-associate` (before publishing) | 200, "Coming soon", SAA-C03 title, 77 lessons, 13 labs, 15 quizzes; 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| the same page, published | 200, ₹149, "Log in to enroll", no "Coming soon"; 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| the free preview lesson (logged out) | 200, the video plays from its source; 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| a lesson (`/courses/…/lessons/<id>`) | redirects to `/login`, as it should; 0 errors | same |
| a lab (`/courses/…/labs/<id>`) | redirects to `/login`, as it should; 0 errors | same |
| `/mock-tests/aws-solutions-architect-associate` | 200, "SAA-C03 practice test", 65 questions, 130 min, 72 %; 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| `/certifications/aws-solutions-architect-associate` | 200, course listed; 1440 = 1440, 0 errors | 390 = 390, 0 errors |

![Course published, desktop](screenshots/cb21-course-desktop.png)
![Course published, iPhone 13](screenshots/cb21-course-iphone13.png)
![Free preview lesson, iPhone 13](screenshots/cb21-preview-iphone13.png)

## Renders and publishing

- **Renders:** `claim_video_lessons` claimed 62 lessons.
  - One `daily` run was dispatched by hand (limit 100, run 51356884000). It was started while the run before it was rendering and nothing was waiting behind it (renderer #93).
  - That run rendered all 62 jobs with no failures.
- **Check:** `course_learner_records` (run 51391339595) shows all 77 lessons with video, and enrolments still at 507.
- **Publish:** `set_course_price_and_publish aws-certified-solutions-architect-associate 149 publish` ran as a dry run (run 51391428378), then with `--apply` (run 51391644657). The course went from ₹3,000 and Coming soon to ₹149 and Published.
- **Price tier:** ₹149, because the course has 77 lessons (more than about 50).
- **Live URL:** https://webmagicinformatica.com/courses/aws-certified-solutions-architect-associate
