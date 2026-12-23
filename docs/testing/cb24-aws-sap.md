# Test report: CB24 "AWS Certified Solutions Architect – Professional (SAP-C03) Exam Prep"

Course: `aws-solutions-architect-professional-exam-prep`.

PRs:
- wm-content #54: shared lesson registry.
- wm-content #58: course and mock pack.
- wm-content #64: shared Associate lessons made neutral.
- wm-content #66: CB25's 7 `aws-devops` lessons added.
- wm-lms #327: plan, BLUEPRINT v62.
- wm-lms #339: mock pack and tracker.
- Renderer #106 and #108.
- This PR.

Tracker items: CB24-00..11.

Everything was written in the session in the generator's formats, with at most one subagent at a time. The paid
Curriculum and `mock` workflows and the API key were not used.

## Exam basis

- **Exam version:** the current exam is **SAP-C03**. It replaced SAP-C02 on 17 Nov 2026, and SAP-C02 was retired on
  16 Nov. The course was retitled to match; the slug is unchanged.
- **Exam guide:** AWS's guide was transcribed to wm-content `generator/inputs/exam-guides/`.
- **Exam facts:** 75 questions (65 scored), 180 minutes, pass mark 750, US$300.
- **Domains:**
  - Design for organizational complexity: 25%.
  - Design for new solutions: 25%.
  - Continuous improvement for existing solutions: 15%.
  - Accelerate workload migration and modernization: 15%.
  - Design and operate solutions for reliability and operational excellence: 20%.
- **Service names and status checked against AWS in Dec 2026:**
  - AWS Transform MGN (formerly Application Migration Service).
  - AWS Security Hub CSPM.
  - The EventBridge enhanced custom event bus (Sep 2026; the old bus is now "classic").
  - S3 ABAC for general purpose buckets.
  - Lambda durable functions.
  - The AWS Organizations Bedrock policy.
  - Database Savings Plans.
  - App Mesh was discontinued on 30 Sep 2026.
  - Incident Manager, ARC readiness checks, Application Discovery Service and Migration Hub are closed to new
    customers. The course teaches their replacements.
  - Snowball Edge is closed to new customers. AWS Data Transfer Terminal is used instead.

## Content checks

- **Validation:**
  - `python3 tools/validate.py --renderer`: 0 errors, 0 warnings.
  - `python3 -m tools.curriculum check`: 0 problems.
  - Unit tests: 108 OK (4 skipped).
  - All three were run again after every round of fixes.
- **Bundle:**
  - 15 sections.
  - 103 lessons:
    - 25 new shared lessons, `aws-arch.01`–`.25`. They are course-neutral: no course or exam name and no next-topic
      outro, and they are registered in the AWS shared registry (wm-content #54).
    - 3 course-only lessons.
    - 68 lessons reused from the Associate, Security, SysOps, Developer, AI and exam-skills courses.
    - 7 lessons from CB25's shared `aws-devops` module.
  - 12 guided labs in the learner's own account, each with its cost and clean-up.
  - 15 quizzes (150 questions).
- **CB25 lessons:** 7 lessons from CB25's new `aws-devops` module (.03 .06 .09 .12 .13 .21 .23) were added after
  they landed on main, by re-running the outline (wm-content #66). That brought the course to 103 lessons.
- **Live data before the import:** `course_learner_records` run 51351708550 found an empty Coming-soon shell with
  0 enrolments, 0 orders and no progress. Nothing was replaced.
- **Import (wm-content #58, run 51392227995):** 28 lessons new, 68 shared by key, 12 labs new, 15 quizzes
  (150 questions), 15 sections, 2 free previews. The course stays Coming soon.

## Independent reviews and fixes

Agents that did not write the content reviewed it, split by sections. Every finding was fixed in the answers and
ingested again with `--force` before the merge.

**Review 1 (sections 1–8):**
- The EventBridge classic and enhanced bus wording was fixed in `aws-arch.09` and `.11`, and in quiz 07 Q3.
- Lambda@Edge cache-key logic in `aws-arch.12`: a viewer-request function writes a segment header, and the cache
  policy includes that header.
- The DynamoDB `LeadingKeys` condition in `aws-arch.08` now has the tenant prefix and delimiter
  (`${aws:PrincipalTag/TenantID}#*`).
- `aws-arch.05`: IPv6 is not on by default.
- `aws-arch.02`: Security Hub is now called "Security Hub CSPM".
- `aws-arch.13`: the replace-bucket-name note was added.
- Quiz 06 Q9: the bridge-model explanation was fixed.
- Time per question (2:24) was made consistent in `.01`, `.03` and quiz 09.
- `aws-arch.10` no longer says "for the exam".

**Review 2 (sections 9–15):**
- Must-fix: the Bedrock invocation-logging lab step in `aws-arch.16` now creates the log group first, and the
  clean-up removes the role.
- Tag policies (`aws-arch.17`, quiz 10 Q5) now say they can require tags for CloudFormation, Terraform and Pulumi
  deployments, but not for console or API calls.
- Quiz 10 Q4: the cheapest fix is an S3 gateway endpoint alone.
- Quiz 15 Q4: the answer now includes the model SCP.
- SCPs are now worded as denies of unapproved models in `.02`, `aws-arch.14` and the mock pack.
- Lesson `.02`: the scenario order in the notes now matches the narration.
- Lesson `.03`: CloudFormation Hooks wording.
- `aws-arch.18`: the Database Savings Plans coverage now includes OpenSearch Service and Neptune Analytics (2026).
- `aws-arch.23`: the FIS example now has the AZ filter, the cooling-off wording is correct, and the try-it creates
  its file before uploading it.
- Clean-up steps now remove the roles and log groups that the consoles create (`aws-arch.21`, `.24`, lab 14-1).
- Lab 10-1: budgets wording (no free-allowance promise), us-east-1, `$ACCOUNT` set in clean-up, and a note while the
  tag isn't active yet.
- Labs 05-1 and 12-1: "Free Tier" wording removed.

## Mock-test pack (CB24-09)

- `aws-solutions-architect-professional`: two practice exams of 75 questions in 180 minutes, with a 75% pass mark.
- Questions per domain in each exam: 19/19/11/11/15.
- Each exam has 15–17 two-answer questions.
- References: 170 links to docs.aws.amazon.com and aws.amazon.com, all checked; none failed.
- **Independent accuracy review:** 14 findings, all fixed.
  - Must-fix:
    - The Snowball Edge answer became AWS Data Transfer Terminal.
    - The Bedrock invocation logs now go to a bucket in the same account and are then replicated.
    - A duplicate audit question was replaced with CloudTrail Lake.
  - Should-fix:
    - Transit gateway–attached Network Firewall.
    - Drift-aware change sets.
    - The price-capacity-optimized Spot strategy.
    - Zonal autoshift practice runs.
    - A single-answer DAX question.
    - "Least ongoing administration" added to the Identity Center stem.
    - Three duplicate facts rewritten.
- **Import:** wm-lms #339, then `import_mock_tests` (run 51394443514): "NEW pack for AWS Certified Solutions
  Architect – Professional", and the certification's empty facts were filled. The course was already in the
  certification's prep plan, so no new link was needed. The course page shows the "Practice for" card.

## Videos

- **Renderer sync PR #106** (shared with CB29 and the Azure course):
  - 28 new jobs, all with `course_title: ""`.
  - The slug is in `jobs/order.txt` after the existing courses.
  - Merged.
- **Claims:** `claim_video_lessons aws-solutions-architect-professional-exam-prep` (run 51394775229) claimed
  28 lessons.
- **Daily run 51395059297** (started by another session after our merge, limit 100): all 28 of our jobs succeeded.
- **CB25's 7 `aws-devops` lessons:** they joined the course with wm-content #66 (103 lessons). Their jobs are in
  CB25's folder (renderer #112), and CB25 claimed and rendered them. Their stills (below) show no course or exam
  name, and a narration search found none.
- **Reused lessons:** the 68 reused lessons already had their videos. Their jobs live in other courses' folders
  (Associate, Security, SysOps, Developer, AI Practitioner, AIP-C01, GH-200 exam skills).
- **Course-name search:** the 68 narrations were searched for
  `this course|SAA-C0\d|SOA-C0\d|DVA-C0\d|SCS-C0\d|AIF-C01|AIP-C01|CLF-C02|GH-\d+|next section|exam prep`.
  - 3 Associate lessons said "SAA-C03 questions" in the narration: `.10` (2 lines), `.11` and `.13`.
  - 14 Associate lessons said it in the notes.
  - Shared lessons name no exam, so wm-content #64 changed the wording to "scenario questions" in both places, and
    renderer #108 updated the 3 jobs.
  - `rerender_video_lessons` claimed the 3 for re-render: dry run 51397548919, then `--apply` 51397853987.
  - Each job was re-rendered with `daily` `only=<job>`, dispatched only when no `daily` run was waiting: runs
    51409651745, 51410986133 and 51423489790, all published.
- **Stills (P10-42):** the opening and end stills of all 68 reused jobs were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills auto --no-voice`.
  - Title cards show only "WebMagic Informatica", the official AWS service icon where the job has one, the lesson
    title and its subtitle.
  - End cards say "Thanks for learning with us" and either "See you in the next lesson" or the next topic of the
    lesson's first course.
  - No course or exam name appears.

  ![Reused lessons, stills 1](screenshots/cb24-reused-stills-1.jpg)
  ![Reused lessons, stills 2](screenshots/cb24-reused-stills-2.jpg)
  ![Reused lessons, stills 3](screenshots/cb24-reused-stills-3.jpg)
  ![CB25's aws-devops lessons, stills](screenshots/cb24-reused-stills-4.jpg)

- The live course API lists all 103 lessons as video, 17 hr 29 min in total.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | Coming soon, "Notify me", "Practice for" card; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Pack page `/mock-tests/aws-solutions-architect-professional` | "SAP-C03 practice test", 2 full exams, 150 questions, 180 min, 75% pass mark; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Coming soon, iPhone 13](screenshots/cb24-pre-course-iphone13.png)
![Mock-test pack, iPhone 13](screenshots/cb24-pack-iphone13.png)

## Publish (CB24-11)

`set_course_price_and_publish aws-solutions-architect-professional-exam-prep 149 publish`:
- The dry run (51433740853) printed "price 0.00 -> 149 INR; status COMING_SOON -> PUBLISHED; launch announcement".
- `--apply` (51433905834) printed "saved; 1 launch announcement(s) sent".
- 103 lessons puts the course in the large size band, so it gets the large price, ₹149.
- The free previews are lesson 1 (the SAP-C03 exam overview) and lab 01-1 (preparing the lab account).
- The pack page now lists the course under related courses.

After the 5-minute public cache:

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹149, "Log in to enroll", no Coming soon, "Practice for" card; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lesson 03 (paid) | redirects to `/login`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Pack page | "Buy just this mock test"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

Not checked: paid lessons and labs from inside, because there is no learner test login.

![Published, desktop](screenshots/cb24-post-course-desktop.png)
![Published, iPhone 13](screenshots/cb24-post-course-iphone13.png)
![Lesson 01, logged out, iPhone 13](screenshots/cb24-post-lesson01-iphone13.png)
![Lab 01-1, logged out, iPhone 13](screenshots/cb24-post-lab01-iphone13.png)

