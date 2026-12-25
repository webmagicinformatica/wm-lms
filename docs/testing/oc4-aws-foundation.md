# OC4 · AWS Foundation rebuilt from the shared AWS library (25 Dec 2026)

`aws-foundation`, an old course that played YouTube videos, rebuilt the new way (owner, 24 Dec: "Yeah, do it as
quickly as possible"; 25 Dec: "Yes" to switching it with everyone keeping access). Content: wm-content #104.
Import: rebuild_published (wm-lms #453, wm-content #103).

## What changed

| | Before | After |
|---|---|---|
| Sections | 14 | 13 (old order kept) |
| Lessons | 39, all YouTube | 56 shared library lessons, all with our own videos (S3) |
| Labs | 18 | 19 full written guides (lab videos later) |
| Quizzes | 2 | 13 (130 questions) |
| Status, price | Published, ₹75 | Published, ₹75 (unchanged) |
| Enrolments | 2 paid (₹150) | 2 paid, unchanged |

Every lesson is reused as written from the shared AWS library (`aws-core`, `aws-iam`, `aws-net`, `aws-compute`,
`aws-storage`, `aws-db`, `aws-int`, `aws-ops`, `aws-security`, `aws-cost`, plus `aws-dev.34`, `aws-devops.22`,
`cloud-fund.26` and four SAA/SCS course lessons). Each already had a published video whose job has
`course_title: ""`; their scripts were scanned for course, exam, "YouTube", "subscribe", "dabeer" and "free course"
wording. `aws-ops.02` and `aws-certified-sysops-administrator.19` were left out because their narration says "the
exam guide". No renderer jobs were needed. The reused videos' opening and end frames were checked when their own
courses shipped (P10-42).

## Checks

- wm-content: `validate.py` 0 errors 0 warnings; `curriculum check aws-foundation` 0 problems; unit tests 108 OK.
- Three independent reviews (quizzes; labs 01–05; labs 06–13), every finding fixed. Main fixes: a Free plan account
  is upgraded to the Paid plan when it creates an AWS Organization (lab 01-1 now warns and gives an IAM-user
  fallback); a restored RDS for PostgreSQL instance gets no managed master secret (06-1); KMS keys and secrets are
  not charged while pending deletion (11-1); delete confirmation words for ECS and SQS; change-set console flow
  (12-1); CloudFront OAC clean-up (05-2); one quiz explanation on CloudFront static IPs.
- Learner records before (run 51559435273) and after (run 51698840652): no progress, notes, posts or attempts
  existed; after: 13 sections, 56 lessons (`{'S3': 56}`, no YouTube), 13 quizzes, 19 labs, enrolments unchanged.
- Import: dry run 51698191222, then import 51698668270 (backup
  `course-backups/aws-foundation-20261225T010427Z-afe466c41a59.json`).
- Live (signed out), Playwright: all 75 lesson and lab pages have no youtube.com iframe; course, lesson and lab
  pages on desktop 1440 and iPhone 13: no horizontal scroll, 0 console errors. Course page shows ₹75, 56 lessons,
  19 labs, 13 quizzes and none of the banned words. Screenshots: `docs/screenshots/oc4/`.
