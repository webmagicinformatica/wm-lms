# CB5: AWS Certified Security – Specialty (SCS-C03) Exam Prep: build and test report

Course `aws-certified-security-specialty-exam-prep`, built 22–23 Dec 2026 (tracker CB5-00..10, BLUEPRINT v41).
It was written in the Claude Code session, with no paid generator or `mock` runs (owner, 22 Dec: "use claude code
usage").

## What was built

- **Exam guide:** SCS-C03 v1.0 (26 Mar 2026), transcribed to wm-content
  `generator/inputs/exam-guides/aws-certified-security-specialty-exam-prep.md`.
  - Six domains: Detection 16%, Incident Response 14%, Infrastructure Security 18%, Identity and Access
    Management 20%, Data Protection 18%, Security Foundations and Governance 14%.
  - 65 questions (50 scored), 170 minutes, pass mark 750, US$300.
- **Course:** 14 sections, 86 lessons:
  - 61 course-only lessons.
  - 14 new shared lessons: `aws-iam.01–.06`, `aws-ops.01–.02`, `aws-security.01–.04`, `aws-net.01`,
    `core-security.05`.
  - 11 reused library lessons: `core-exam.01/.02/.04/.06/.07/.08`, `core-security.03/.04/.10`,
    `core-ai-risk.02`, `aws-ai.09`.
- **Labs:** 22 short labs in the learner's own AWS account (us-east-1, console and CloudShell). Each is 20 minutes
  or less (P9-28), with a cost note and clean-up.
- **Quizzes:** 14 section quizzes, 140 questions in total.
- **Videos:** English only. Products are named in full on screen so the renderer shows their logos (P10-45).
- **Mock tests:** two 65-question practice exams split by domain weight (10/9/12/13/12/9 questions; each exam has
  54 single-answer and 11 multiple-answer questions), 170 minutes, pass mark 75%. The pack creates the certification
  `aws-certified-security-specialty` and links the course to it.
- **How it was written:** eight writing agents in parallel, each saving through the generator's own checks
  (`ContentRun.check` / `save`: renderer `validate-jobs --strict`, style, quiz and lab checks). Two other agents
  reviewed the content, and two more reviewed the mock exams.

## Checks

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer <renderer>` | 0 errors, 0 warnings (621 video scripts checked with `validate-jobs --strict`) |
| `python3 -m tools.curriculum check aws-certified-security-specialty-exam-prep` | 0 problems |
| `build-bundle` | 14 sections, 86 lessons (86 with notes), 14 quizzes (140 questions), 22 labs (22 full guides) |
| wm-content unit tests | 103 passed, 4 skipped |
| Mock pack `app.services.mock_import.validate` | 0 errors |
| Mock reference URLs | 161 of 161 return HTTP 200 |
| Renderer `validate-jobs --strict` after the sync | 893 job files, 0 with problems |

## Independent reviews and fixes

**Content, sections 1–7 (reviewer 1).** Every writer doubt was settled. The fixes:
- **Root sign-ins** are logged in us-east-1, us-east-2 or us-west-2. Lesson `.06`, lab `.01-1` and the EventBridge
  rule in `.15` now cover all three.
- **IAM Identity Center sign-in:** added the `CredentialVerification` event.
- **STS:** the Regional endpoint behaviour is explained, and `get-session-token` fails in CloudShell.
- **Resource policies:** the interaction with permissions boundaries and session policies is now split by
  principal type (`aws-iam.04`).
- **Policy Simulator** evaluates SCPs but not RCPs (`.11`).
- **NIST CSF 2.0** adds the Govern function (`.03`).
- **Tag policies:** `report_required_tag_for` explained (`.17`).
- **Audit Manager** closed to new customers on 30 Apr 2026 (`.19`).
- **CloudTrail Lake** closed to new customers on 31 May 2026 (`aws-ops.02`, `.22`, `.23`).
- **Lab `.04-1`** now covers accounts that already have an organization.
- **Product names** written in full for logos: "IAM Identity Center", "AWS Organizations", "AWS Config",
  "Amazon VPC Flow Logs", "IAM Access Analyzer" and others.

**Content, sections 8–14 (reviewer 2).**
- **Amazon Detective** no longer requires GuardDuty to be enabled first.
- **S3 Object Lock** can be turned on for an existing versioned bucket.
- **CodeGuru Security** reached end of support on 20 Nov 2025. The lesson now points to Amazon Inspector code
  security (`.48`).
- **CloudTrail Lake closure notes:** `.34`, `.35`, `.60` and lab `.08-2`. New accounts query trails with Athena, or
  use Amazon CloudWatch, which AWS recommends in place of Lake.
- **AWS Shield Advanced** is turned on in each account; consolidated billing pays the fee once (`.38`).
- **SSE-C** is blocked by default on new buckets (April 2026, `.55`).
- **S3 Select** is closed to new customers, so it is no longer named (`.54`).
- **Current console wording:** the CloudFront create wizard and the AWS WAF "protection pack (web ACL)" console in
  lab `.09-1`, `aws-security.03` and `.36`.
- **Quiz 08:** the answer-length balance fixed.
- **Product names** written in full for logos.

**Mock exams.**
- **Domains 1–3:** no wrong keys. Changes:
  - IMDS/SSRF option replaced.
  - An Image Builder near-duplicate replaced by a Lambda code signing question.
  - The CloudFront VPC origins answer now uses an internal load balancer.
  - The EKS network-policy premise made explicit.
- **Domains 4–6:** no wrong keys. Changes:
  - Role-chaining scenario made unambiguous.
  - Two near-duplicates replaced (KMS encryption context; sharing an RDS snapshot encrypted with `aws/rds`).
  - Two explanations corrected.
- **Answer length:** options were reworded so the right answer isn't given away by its length. Across single-answer
  questions, the right answer is now the shortest option in 17% (exam 1) and 19% (exam 2), and the longest in 15%
  and 4%. Correct positions are spread over options 0–3.
- **Closure notes:** questions that key CloudTrail Lake (exam 2 Q12) or Audit Manager (exam 1 Q63) now explain the
  closure, with the AWS availability page as a reference. Both services are still in the exam guide.

## Every video names this course or no course (P10-41, CB5-07)

- **Reused jobs:** the 11 reused lessons link these renderer jobs: 6 GH-200, 3 DevSecOps (including
  `core-security.04` 6a9d0d79 and `core-security.10` 0903e002), 1 GH-300 and 1 AIF-C01.
- **Fix:** renderer #88 set `course_title` to `""` in all four copies of `core-security.04` and `.10`.
- **Result:** all 11 reused jobs are `""` and were published after the `state/rerender.json` cutoff (17:28Z on
  22 Dec), by a renderer that ignores `course_title`.
- **Text search:** the narration and screen text of the 11 jobs were searched for
  `this course|GH-\d+|Copilot|GitHub Actions|exam prep|DevSecOps|next section`. The only match is "GitHub Actions"
  as the OIDC example in `core-security.04`, which names the product, not a course.
- **New jobs:** all 75 have `course_title: ""`.

## Import, sync and renders

- **Blocked:** GitHub Actions on the private repos stopped from about 02:05 to 04:20 UTC on 23 Dec (billing, Y-41).
  The owner made wm-lms and wm-content public, and the runs started again.
- **Import dry run (wm-content #29, run 51230643775):** would create the course (Coming soon) with 75 new lessons,
  11 shared, 22 labs and 14 quizzes (140 questions). Nothing removed.
- **Import:** wm-content #29 merged. Import run 51247140924 reports `created`. The live API shows 14 sections,
  86 lessons and `coming_soon: true`.
- **Renderer sync:** #89 added 75 English jobs and 0 Hindi. `claim_video_lessons` (run 51247710177) claimed 75.
- **Mock import:** wm-lms #263 merged. `import_mock_tests` (run 51249207239):
  - NEW certification "AWS Certified Security – Specialty" (published).
  - LINK course → certification.
  - NEW pack: SCS-C03 › Practice Exam 1 and Practice Exam 2, 65 questions each.
- **Renders:** the daily runs are shared, so CB5's jobs queued behind other courses' re-renders. Dispatches
  followed the queue rule (CB3 operating note, renderer #93): dispatch only when no daily run is waiting.
  - Run 51270911287 rendered 52 CB5 lessons and the next run the remaining 23. All 75 were published by 07:46 UTC.
  - **wm-content Video report (run 51279427679):** `aws-certified-security-specialty-exam-prep`, COMING_SOON,
    86 lessons, 86 keyed, **86 with English video**, 0 Hindi (none planned), 22 labs. Every lesson has video: **yes**.

## Live check (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/aws-certified-security-specialty-exam-prep` | Coming soon, "Practice for SCS-C03" card, scrollWidth 1440 = clientWidth, 0 console errors | Coming soon with "Notify me", 390 = 390, 0 errors |
| A lesson (`core-security.04`) and a lab (`.05-1`) | redirect to `/login` (logged out), 1440 = 1440, 0 errors | redirect to `/login`, 390 = 390, 0 errors |
| `/mock-tests/aws-certified-security-specialty` | "SCS-C03 practice test": 2 exams, 130 questions, 170 min, 75 % pass mark, domain weights; 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| `/certifications/aws-certified-security-specialty` | course and practice tests listed, 1440 = 1440, 0 errors | 390 = 390, 0 errors |

![Course, desktop](screenshots/cb5-course-desktop.png)
![Course, iPhone 13](screenshots/cb5-course-iphone13.png)
![Pack page, desktop](screenshots/cb5-pack-desktop.png)
![Pack page, iPhone 13](screenshots/cb5-pack-iphone13.png)
![Certification, desktop](screenshots/cb5-cert-desktop.png)
![Certification, iPhone 13](screenshots/cb5-cert-iphone13.png)
![Lesson (logged out), iPhone 13](screenshots/cb5-lesson-iphone13.png)
![Lab (logged out), desktop](screenshots/cb5-lab-desktop.png)

## Published (23 Dec)

- **Price:** ₹149, because the course has 86 lessons (over ~50: ₹149, owner's pricing rule).
- **Dry run (51280288325):** price 0.00 → 149 INR, COMING_SOON → PUBLISHED, launch announcement.
- **`--apply` (51280513347):** "saved; 1 launch announcement(s) sent".
- **Live check after the 5-minute public cache:** the course page shows ₹149 and "Log in to enroll", with no
  "Coming soon". The certification page shows ₹149. Desktop 1440×900 and iPhone 13: scrollWidth equals clientWidth
  and there are 0 console errors on the course, pack and certification pages.

![Published, desktop](screenshots/cb5-published-desktop.png)
![Published, iPhone 13](screenshots/cb5-published-iphone13.png)

## Open notes

- **Not checked logged in:** lesson and lab pages need a signed-in learner. With no test account in this
  environment, they were checked logged out: they redirect to the login page, with no horizontal scroll and no
  console errors. The lesson and lab content was checked in the bundle and the review instead.
- **Lab 14-1:** the "disable Security Hub" step hedges the Dec 2025 split into Security Hub and Security Hub CSPM
  (two settings pages). Worth checking against the live console.
- **Ordering and matching questions:** the site has no such question types, so the mock exams use multiple choice
  and multiple response only. Lesson `.59` explains both types.
