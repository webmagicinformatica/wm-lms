# CB23 AWS Certified Developer – Associate (DVA-C03) Exam Prep: test report (23 Dec 2026)

**What was built:** the course `aws-certified-developer-associate` in `wm-content`. It replaces the old
27-lesson course of the same slug. A DVA-C03 mock-test pack was built with it.

- **Size:** 13 sections, 71 lessons, 12 labs and 13 quizzes (130 questions).
  - Each new lesson has `lesson.md` notes and an English `video.json`. There is no Hindi narration.
- **Practice exams:** two 65-question exams.
- **Lessons:**
  - 47 new shared lessons, `aws-dev.01`–`.47`, written course-neutral. They are registered in
    `generator/inputs/aws-associate-shared.md` so CB21 (SAA-C03) and CB22 (SOA-C03) can reuse them.
  - 5 lessons belong to this course only, `aws-certified-developer-associate.01`–`.05`.
  - 19 reused from the library: `core-exam.02/.04/.06/.07/.08`, `aws-iam.03`, `aws-security.04`,
    `aws-ai.04/.05/.09/.10/.19`, `core-ai-risk.02`, `core-cicd.05`, and the Security Specialty lessons `.04`, `.05`,
    `.44`, `.57` and `.58`.
- **Narration length:** every new lesson has 636–695 spoken words.
- **Labs:** 12 labs in the learner's own AWS account, in us-east-1 with the console and AWS CloudShell.
  - Each lab gives the cost, makes its own `dva-*` IAM role and ends with clean-up.
  - No lab uses NAT gateways, RDS, ElastiCache, EKS, OpenSearch or provisioned concurrency.
- **Exam source:** the official DVA-C03 exam guide (PDF) and the certification page, read on 23 Dec 2026.
  - DVA-C03 has been the exam since 1 Dec 2026.
  - Domain weights are 30, 26, 22 and 22 %. The exam has 65 questions in 130 minutes, and the pass mark is 720.
  - Transcribed to `generator/inputs/exam-guides/`.

**Written in the session, not by the Claude API.**
- There's no API key. The lessons, quizzes, labs and both practice exams were written against the generator's dry-run
  prompts, with at most one subagent at a time.
- Everything was saved with `tools/ingest_answers.py`, which runs the same `check` and `save` code as the API path.
- No paid Curriculum or `mock` run was started.

**PRs:**
- wm-lms: #309 (plan, BLUEPRINT v55), #315 (DVA-C03 pack, decision v60, tracker), and this report.
- wm-content: #40 (course and pack source), #45 (reorder two reused lessons).
- wm-course-renderer: #102 (the shared sync PR; DVA added 52 jobs).

## Learner records and the replace

**Before the replace** (`course_learner_records`, run 51326827102):
- The course was Coming soon at ₹3,000, with 27 old lessons (none had a video), 9 quizzes and 5 labs.
- 179 active enrolments: 178 manual and 1 free.
- Orders: 2 created and never paid, and 1 ₹0 free order.
- No progress, bookmarks, notes, ratings, posts, quiz attempts or lab progress.

**Owner decision** (23 Dec, BLUEPRINT v60, CB23-12): "Replace, keep their access".

**The replace:**
- #40 was merged and imported as Coming soon. That import added 13 sections and left the 6 old ones in place.
- The manual `replace` import first ran as a dry run, then for real (run 51339742425).
- The backup went to `course-backups/aws-certified-developer-associate-20261223T131046Z-2a034ad09e36.json`.
- It removed exactly the old 6 sections, 27 lessons, 9 quizzes and 5 labs.

**After the replace** (run 51340787378):
- 13 sections, 71 lessons, 13 quizzes and 12 labs.
- **Enrolments are still 179** (178 manual, 1 free). Orders are unchanged.

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer` | **0 errors, 0 warnings** |
| `python3 -m tools.curriculum check aws-certified-developer-associate` | 0 problems |
| Unit tests (`tools/tests`) | OK (4 skipped) |
| Secrets, LMS hostnames, SAS URLs in the new content | None. The only key-shaped string is AWS's documented example `AKIAIOSFODNN7EXAMPLE`, used to show secret scanning |
| CI on #40 ("Library checks", "Import to the site" dry run) | Green |

## Reviews (independent, split by sections)

**Sections 1–6:** 15 findings, all fixed.
- The SQS maximum message size is now 1 MiB.
- CloudShell does have Docker, so it is no longer described as missing.
- boto3 reads only `AWS_DEFAULT_REGION`.
- `views` is a DynamoDB reserved word.
- The CLI retries throttling, so the concurrency demo sets `AWS_MAX_ATTEMPTS=1`.
- `curl` JSON bodies now send `Content-Type`.
- A self-contradictory worked example and two contradictory narration lines were fixed.
- Missing Try-it files and ENI clean-up timing were added.
- Lambda Managed Instances are given as the exception to one request per environment.
- Workflow Studio's JSONata default is mentioned.
- "Amazon Data Firehose" replaces the old name.

**Sections 7–13:** 9 findings, all fixed.
- Active tracing alone doesn't show SDK subsegments.
- The CDK assertion for PITR on `TableV2` sits under `Replicas`.
- Lambda aliases don't hold variables.
- `sam build` in CloudShell needs a matching Python.
- `cdk destroy` only removes the bucket after the policy change has been deployed.
- Cross-account IAM authorization needs the API's resource policy.
- pytest isn't preinstalled in CloudShell.
- The lab 12 trace map location was corrected.
- `dva-` resource names in shared lessons became `dev-`.

**Lab facts:** the reviewer confirmed what the lab writer had been unsure of.
- `dnf install python3.12`, the `sam init` flags and `SamCliSourceBucket`.
- The first canary deploy has no deployment.
- The Nova Lite inference profile ID, `ApplyGuardrail` permission and `stopReason`.
- S3 `alias/…` KMS keys.

**Rules, checked by both reviewers:**
- No shared lesson names a course or says "in this course".
- No `!` appears on screen.
- Every quiz-scene answer letter matches its option.

## Every video names no course (P10-41/42)

- **New jobs:** all 52 DVA job files on renderer `main` have `course_title: ""`.
- **Stills of all 19 reused jobs** were made with the current renderer
  (`RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills 2,<end-1> --no-voice`).
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle.
  - End cards say "Thanks for learning with us".
  - No course name appears.
- **Narration search** of the 19 reused scripts for course and exam names found none.
- **Outro mismatch:** five reused Security Specialty course lessons end with "Next, we'll look at <topic>".
  - wm-content #45 reorders two of them (`.04` → `.05` Cognito, `.57` → `.58` masking) so the outro matches what
    follows.
  - Three still name a topic that comes elsewhere in this course: `.44` (Inspector), `.05` (least privilege) and
    `.58` (scenario questions).
  - Fixing those means changing the published Security Specialty videos, so they're left as they are.

![Reused lessons, stills 1](screenshots/cb23-reused-stills-1.jpg)
![Reused lessons, stills 2](screenshots/cb23-reused-stills-2.jpg)

## Mock-test pack

**What it contains:** `aws-certified-developer-associate.json`.
- Two 65-question practice exams. Domains are weighted 20/17/14/14 questions per exam.
- 130 minutes, pass mark 72 %. About 1 question in 6 is multiple response.

**Checks:**
- All 174 reference URLs were checked (0 dropped).
  - Hosts are `docs.aws.amazon.com`, `aws.amazon.com` and `kiro.dev` (for the Kiro questions).
- The pack passed the mock stage's checks: options, lengths, duplicates across exams, and references.

**Import:** `import_mock_tests` (run 51344869642) created the certification "AWS Certified Developer – Associate",
the pack, and the link from the course ("Exam prep").

**Independent accuracy review:** every finding was fixed.
- One question had two defensible answers. A dead-letter queue does carry the error code and message as attributes,
  so the prompt now asks for the full invocation record.
- An explanation named options by position.
- Duplicate facts were removed: two Kiro questions with the same options, and two connection-limit questions.
- Explanation details were fixed: health-check grace period, SnapStart pricing, CodeDeploy hook order and Multi-AZ
  standbys.
- Answer-length balance: the correct option is now ≥12 % longer than every other option in 13 of 115 single-answer
  questions, down from about 30.

## Live check (Playwright, Chromium, logged out)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/aws-certified-developer-associate` (Coming soon) | 200, "Coming soon", DVA-C03 title, 71 lessons; 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| a lesson (`/courses/…/lessons/<id>`) | redirects to `/login`, as it should; 0 errors | same |
| a lab (`/courses/…/labs/<id>`) | redirects to `/login`, as it should; 0 errors | same |
| `/mock-tests/aws-certified-developer-associate` | 200, "DVA-C03 practice test", 2 exams, 130 questions, 130 min, 72 %; 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| `/certifications/aws-certified-developer-associate` | 200, course and practice tests listed; 1440 = 1440, 0 errors | 390 = 390, 0 errors |

![Course, iPhone 13](screenshots/cb23-course-iphone13.png)
![Pack page, iPhone 13](screenshots/cb23-pack-iphone13.png)

## Renders and publish

- All 52 new lessons were rendered by the scheduled `daily` runs (51341782893, 51348176669, 51356884000); none had
  to be dispatched by hand. `course_learner_records` (run 51390575098): lesson videos S3 71/71, enrolments still 179.
- `set_course_price_and_publish aws-certified-developer-associate 149 publish`: dry run (51390838264), then `--apply`
  (51391015678): price ₹3,000 → ₹149, Coming soon → Published.
  - **No launch email was sent.** The old course of the same slug had already been announced, and the script
    announces a course only once. The learners on the waitlist for the old course aren't emailed again.
  - Lesson 1 is a free preview.

## Live check after publishing (17:2x UTC)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/aws-certified-developer-associate` | 200, ₹149, "Log in to enroll"; 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| lesson 1 (free preview) | 200, opens logged out; 0 errors | 390 = 390, 0 errors |
| lab 1 | redirects to `/login`; 0 errors | same |

![Published, iPhone 13](screenshots/cb23-published-iphone13.png)
