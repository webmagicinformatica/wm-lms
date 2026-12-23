# Test report: CB22 "AWS Certified CloudOps Engineer – Associate (SOA-C03) Exam Prep"

Course: `aws-certified-sysops-administrator`. Content: wm-content PR #41. Mock pack and docs: wm-lms PR #320. Plan:
BLUEPRINT v61, tracker CB22-00..13. Written in this session in the generator's formats; the paid Curriculum and
`mock` workflows and the API key were not used (their free `--dry-run` made the prompts).

## Research basis

- The official SOA-C03 exam guide (v1.2, 29 Oct 2026) and the certification page, read on 23 Dec 2026, transcribed
  to wm-content `generator/inputs/exam-guides/aws-certified-sysops-administrator.md`: five domains 22/22/22/16/18,
  65 questions (50 scored), 130 minutes, pass 720, US$150, no exam labs.
- Current changes taught as current (confirmed by the reviews against AWS documentation): EBS volumes can be
  modified up to four times in 24 hours; Incident Manager and Change Manager are closed to new customers; the
  Performance Insights console became CloudWatch Database Insights; AWS DevOps Agent (GA Mar 2026) and S3 Files
  (Apr 2026); Trusted Advisor checks by plan (Business Support+); ACM expiry events at 45 days (imported, private)
  or 30 days (public); the new CloudFront create wizard; AWS Security Agent (now part of AWS Continuum).

## Content checks

- 13 sections, 74 lessons, 17 labs, 13 quizzes of 10 questions.
  - 19 reused library lessons: `core-exam.01/.02/.04/.06/.07/.08`, `aws-ops.01/.02`, `aws-iam.01/.02/.03/.05/.06`,
    `aws-security.01–.04`, `aws-net.01`, `core-cicd.05`.
  - 20 new shared lessons, operations depth, course-neutral: `aws-ops.05–.17`, `aws-net.10–.16`, registered in
    wm-content `generator/inputs/aws-associate-shared.md` (CB21 owns `aws-net.02–.09` and `aws-ops.03–.04`).
  - 35 course-only lessons `aws-certified-sysops-administrator.01–.35`.
- `tools/ingest_answers.py --check-only`: every item passes the generator's checks (narration 550–1,200 words,
  notes 700–1,100 words, banned phrases, templates, quiz and lab rules).
- `python3 tools/validate.py --renderer .renderer`: 0 errors, 0 warnings. `pytest tools/tests`: 104 passed, 4 skipped.
- Shared lessons name no course and no exam code in notes or narration (both reviews checked; `course_title` is
  blanked by the renderer sync).

## Independent reviews

| Review | Scope | Findings | Result |
|---|---|---|---|
| 1 | Sections 1–7 (lessons, labs 01-1..07-2, quizzes 01–07) | 1 error, 5 inaccuracies, 2 nits, 2 coverage gaps | all fixed (wm-content 46386ce) |
| 2 | Sections 8–13 (lessons, labs 08-1..12-1, quizzes 08–13) | 3 errors, 6 inaccuracies, 10 nits | all fixed (wm-content 310dfa2) |
| Mock | All 130 practice-exam questions | 2 errors, 10 nits, 4 near-duplicate pairs, longest-option giveaway in 65% | all fixed (wm-content 40cb69d) |

Notable fixes: quiz 04 Q5 had no correct option after the EBS rule changed; lab 11-1 followed the old CloudFront form
and would have ended in a 403; the EBS encryption-by-default console path moved; one mock question had only one
defensible answer of the two marked.

## Learner records and replace (owner decision "Replace, keep their access")

`course_learner_records` (counts only) before the replace: Coming soon, ₹8000, 8 sections, 29 lessons (no videos),
11 quizzes, 5 labs; 181 active enrolments (180 manual, 1 free); 1 order (₹0, free); no progress, bookmarks, notes,
ratings, posts, quiz attempts or lab progress. No paid order and no progress, so the replace went ahead:

| Step | Run | Result |
|---|---|---|
| Import on the PR (dry run) | wm-content #41 | would update: 13 sections, 55 lessons, 17 labs, 13 quizzes new; 19 shared linked; old 8 sections left |
| Merge #41 (import) | main | updated, Coming soon |
| Replace, dry run | manual Import, `replace` | would remove 8 sections, 29 lessons, 11 quizzes, 5 labs |
| Replace | manual Import, `replace`, `clear_progress` off | done; backup `course-backups/aws-certified-sysops-administrator-20261223T131452Z-…json` |
| Counts after | `course_learner_records` | 13 sections, 74 lessons, 13 quizzes, 17 labs; enrolments 181 (unchanged); orders unchanged |

## Mock-test pack

`aws-cloudops-engineer-associate`: Practice Exam 1 and 2, 65 questions each (14/14/14/11/12 by domain; 7 and 10
multiple-response), every question with an explanation and 1–3 AWS documentation links (152 checked, none dropped).
Imported with `import_mock_tests` (run 51346267086): "SOA-C03 › Practice Exam 1: 65 questions", "… 2: 65 questions".
Linked to the course.

## Videos

- Renderer PR #103 (content-sync) merged with 55 jobs, all with `course_title: ""`; the slug is last in
  `jobs/order.txt`.
- `claim_video_lessons` (run 51342615528) claimed the 55 lessons for 7 days.
- `daily` runs were started by hand only when none was pending behind a running one; every time this session checked,
  one was already waiting, so the queue's own runs rendered the 55 lessons (finished by 16:29 UTC).
- `course_learner_records` at 17:09 UTC: lesson videos `{'S3': 74}`: every lesson has its video.

## Every video names no course (P10-41/42)

Contact sheets of opening and end stills, rendered locally (no voice) from jobs built with the sync's own
`english_job` (so `course_title` is `""`): the 19 reused lessons plus `.01`, `.35` and `aws-ops.05`.

- [`cb22-stills-1.png`](screenshots/cb22-stills-1.png)
- [`cb22-stills-2.png`](screenshots/cb22-stills-2.png)
- [`cb22-stills-3.png`](screenshots/cb22-stills-3.png)

Title cards show only the brand, an official AWS service icon where one applies (P10-45), the lesson title and
subtitle. End cards say "Thanks for learning with us" with "See you in the next lesson" (shared lessons) or
"Next: …" (course lessons). No course name appears.

## Live checks

| Page | Device | Status | Horizontal scroll | Console errors | Notes |
|---|---|---|---|---|---|
| Course page (Coming soon) | Desktop 1440 | 200 | none (1440 = 1440) | 0 | 74 lessons, 17 labs, 13 quizzes (130 questions); Notify me form |
| Course page (Coming soon) | iPhone 13 | 200 | none (390 = 390) | 0 | Same |
| Mock pack `/mock-tests/aws-cloudops-engineer-associate` | Desktop 1440 | 200 | none | 0 | 2 full exams, 130 questions, 130 min, 72% |
| Mock pack | iPhone 13 | 200 | none | 0 | Same |

| Course page (published) | Desktop 1440 | 200 | none | 0 | No Coming soon; ₹149 (₹199 is the linked mock test) |
| Course page (published) | iPhone 13 | 200 | none | 0 | Same |
| Lesson 1 (free preview) | Desktop 1440 | 200 | none | 0 | Video player 4:38 with chapters, CC, Overview |
| Lesson 1 (free preview) | iPhone 13 | 200 | none | 0 | Same |
| Lab 01-1 (free preview) | Desktop 1440 | 200 | none | 0 | Guide renders (a first try during a site deploy at 17:18 returned 502; the retry after the deploy was clean) |
| Lab 01-1 (free preview) | iPhone 13 | 200 | none | 0 | Same |

Screenshots: `screenshots/cb22-course-{desktop,iphone13}.png` (Coming soon), `screenshots/cb22-pack-{desktop,iphone13}.png`,
`screenshots/cb22-{course,lesson,lab}-live-{desktop,iphone13}.png`.

## Publishing

`set_course_price_and_publish aws-certified-sysops-administrator 149 publish`:

| Run | Mode | Result |
|---|---|---|
| 51390907849 | dry run | price 8000.00 -> 149 INR; COMING_SOON -> PUBLISHED; nothing saved |
| 51391050524 | `--apply` | saved; 0 launch announcements sent |

Price ₹149: the course has 74 lessons (over ~50). The 181 enrolled learners keep their access to the new course.
