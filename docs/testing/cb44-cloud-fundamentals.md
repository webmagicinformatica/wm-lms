# Test report: CB44 "Cloud Computing Fundamentals"

Course `cloud-computing-fundamentals` (row 44 of curriculum-resume; it was an empty Coming-soon course). Built 24 Dec
2026 in one session from the brief `docs/briefs/cb44.md`. It was written in the session: no API key, at most one
subagent at a time, and no paid Curriculum or `mock` run. It is a vendor-neutral beginner course, not an exam course,
so it has no mock pack. Live at `/courses/cloud-computing-fundamentals`, ₹129.

## Research basis

- Sources, read on 24 Dec 2026, are noted in wm-content `generator/inputs/research/cloud-computing-fundamentals.md`:
  - NIST SP 800-145 (the five characteristics, three service models and four deployment models).
  - The current free offers of the three clouds: the AWS Free plan (since 15 Jul 2025), the Azure free account and the
    Google Cloud Free Trial and Free Tier.
  - Current names: Microsoft Entra ID, Microsoft Foundry and Foundry Tools, Gemini Enterprise Agent Platform, Cloud Run
    functions, Google Cloud Observability, Infrastructure Manager. AWS App Runner is closed to new customers.
- Region counts and market-share numbers are left out on purpose, because they change every quarter.

## Content checks

- **Size:** 12 sections, 47 lessons, 8 labs and 12 quizzes (120 questions).
  - 29 new shared lessons `cloud-fund.01–.29`, registered in `generator/inputs/cloud-fund-shared.md` (wm-content #91).
  - 18 reused library lessons: `gcp-cdl` (10), `core-security` (5), `aws-core`, `core-containers` and `core-obs`.
  - Labs: budgets and alerts on all three clouds (04-1), the three cloud shells (04-2), an EC2 VM (05-1), Cloud Run
    from Cloud Shell (05-2), an Azure static website (06-1), an Azure VNet with an NSG (07-1), AWS IAM (09-1), and
    the three pricing calculators (10-1). Every lab uses free-tier or no-cost resources and ends with a clean-up.
- **Narration and titles:** English only, and `course_title` is "" in every job, including the reused lessons' jobs.
  No product logos were drawn; products are named plainly.
- **Checks:**
  - `tools/validate.py`: 0 errors and 0 warnings.
  - `python3 -m tools.curriculum check`: 0 problems.
  - wm-content unit tests: OK (108 tests, 4 skipped).
  - CI "Library checks" and the Import dry run passed on #96.

## Independent reviews and fixes

Two separate reviewers each read half the course: sections 1–6 and sections 7–12. They found 18 and 17 issues,
none of them high severity. Every finding was fixed and checked again. The main fixes:

- **Current facts**
  - Azure subnets in new virtual networks are private by default since 31 Mar 2026 (cloud-fund.15, lesson and video).
  - Terraform is preinstalled in Azure Cloud Shell and Cloud Shell on Google Cloud, not in AWS CloudShell
    (cloud-fund.26).
  - Sustained use discounts grow the longer a VM runs in a month (cloud-fund.23).
  - Azure AI services are now Foundry Tools (Azure Vision, Speech, Translator, Document Intelligence; cloud-fund.20).
  - Serverless containers on AWS are Amazon ECS on AWS Fargate, with ECS Express Mode (cloud-fund.03, .11).
  - Azure Copilot (formerly Microsoft Copilot in Azure), and Azure Extended Zones and Google Distributed Cloud next to
    AWS Local Zones (cloud-fund.09, .05).
- **Balance between the providers**
  - Google Cloud added on screen where only AWS and Azure were shown (cloud-fund.20).
  - The bucket command shown for all three clouds (cloud-fund.09).
  - A Google Cloud persona in the "how to choose" worked example (cloud-fund.28).
- **Labs**
  - 05-1: `t3.micro` (free on the new AWS Free plan), the EC2 Instance Connect prefix list instead of "My IP", and
    `ec2-metadata` instead of `curl` (IMDSv2).
  - 06-1: `--auth-mode key` for the optional CLI steps.
  - 04-1: Google's default budget thresholds; 04-2: `--all-regions` for regions not enabled.
  - 07-1: delete the default subnet before changing the address space; 10-1: clearer egress and region steps.
- **Quizzes:** weak distractors replaced (quizzes 02, 07, 11, 12), one stem reworded, an explanation tied to what
  the lessons teach, and right answers that stood out by length evened out. The in-video quiz answers, which were
  almost all "B", now rotate across A–D.
- **Narration:** CIDR ranges are spelled out for text-to-speech; shared lessons no longer refer to "this course".

## Existing learners

`course_learner_records` (run 51498095535): Coming soon, ₹0, 0 sections, 0 lessons, 0 enrolments, 0 orders and 0
progress. No replace or retire was needed; the import added the content to the empty course.

## Import

- wm-content #96 dry run: 12 sections, 29 new lessons, 18 lessons shared by key, 8 labs, 12 quizzes, 120 questions,
  2 free previews.
- After the merge, the import made the same changes (Import to the site, run 51507352692). The course stayed
  Coming soon until it was published.
- The cover already existed (CI-02, wm-lms #355); `set_course_images` (run 51500826005) left it in place.

## Videos

- **Rendering:**
  - Renderer #126 added 29 English jobs (`course_title: ""`) and the slug to the end of `jobs/order.txt`.
  - `claim_video_lessons` claimed 29 lessons (run 51508442151).
  - No `daily` run was pending or running, so one was dispatched by hand with limit 100 (51508788486).
    That run rendered all 29 jobs, and every one succeeded.
  - After the run, `course_learner_records` (51513422636) showed all 47 of 47 lessons with video.
- **Reused videos:** all 18 already had published videos, published after the 22 Dec cutoff. Three older jobs
  (`core-security.01`, `.02`, `.08`) still carry a `course_title` value, but the renderer no longer draws it; the
  stills below confirm that.
- **Stills (P10-42):** opening and end stills of all 18 reused jobs were rendered with the current renderer
  (`--no-voice`). The title cards show only the brand, the lesson title and the subtitle. The end cards say "Thanks
  for learning with us / See you in the next lesson". No course name appears.

![Reused lessons' opening and end stills, 1 of 2](screenshots/cb44-reused-stills-1.jpg)
![Reused lessons' opening and end stills, 2 of 2](screenshots/cb44-reused-stills-2.jpg)

## Live checks (Playwright, Chromium, logged out, 24 Dec 2026, after publishing)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹129 "Log in to enroll", no Coming soon, "47 video lessons", 8 labs, 12 quizzes (120 questions); scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 (free preview) | opens logged out, "Free preview", video player (4:27); 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 04-1 (free preview) | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| A paid lesson | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

No findings.

![Course page, desktop](screenshots/cb44-course-desktop.jpg)
![Course page, iPhone 13](screenshots/cb44-course-iphone13.jpg)
![Lesson 01, logged out, desktop](screenshots/cb44-lesson-desktop.jpg)
![Lesson 01, logged out, iPhone 13](screenshots/cb44-lesson-iphone13.jpg)
![Lab 04-1, logged out, desktop](screenshots/cb44-lab-desktop.jpg)
![Lab 04-1, logged out, iPhone 13](screenshots/cb44-lab-iphone13.jpg)

## Publishing

`set_course_price_and_publish cloud-computing-fundamentals 129 publish` ran first as a dry run (51514134766):
price 0.00 → 129 INR, COMING_SOON → PUBLISHED, with the launch announcement. It then ran with `--apply`
(51514228546), which saved the change and sent 1 launch announcement. The price is ₹129 because the course is medium
sized (47 lessons, between about 35 and 50).
