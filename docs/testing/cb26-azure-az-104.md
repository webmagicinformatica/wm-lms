# CB26: Azure Administrator (AZ-104) Exam Prep: test report

Course: `microsoft-certified-azure-administrator-associate`. Mock pack: `azure-administrator-az-104`. Written in the
session (no API key, no paid Curriculum run), English only. Tracker rows CB26-00 to CB26-10, plan in BLUEPRINT v65.

## Research and plan

- **Sources:** the AZ-104 study guide on Microsoft Learn and the certification page.
  - The skills measured are dated 17 April 2026, and the page was updated 30 November 2026.
  - The exam is 100 minutes and the pass mark is 700.
  - Skill-area weights: identities and governance 20-25%, storage 15-20%, compute 20-25%, networking 15-20%,
    monitoring and maintenance 10-15%.
  - The guide is transcribed to wm-content `generator/inputs/exam-guides/`.
- **Course shape:** 18 sections, 71 lessons, 16 labs, 18 quizzes. The lessons are:
  - 49 new shared `az-admin.01`-`.49` (registry in wm-content `generator/inputs/azure-shared.md`, #56)
  - 3 course-only lessons: the exam introduction and two scenario reviews
  - 14 reused `az-core` lessons (CB30)
  - 5 reused `core-exam` lessons
- **Coordination with the sibling courses:**
  - CB28 (AZ-401) reuses `az-admin.17`-`.19`, `.25`, `.27`, `.29` and `.42`-`.45`.
  - CB27 and CB30 share the Azure registry.

## Existing learners (CB26-03)

- **Before** (`course_learner_records`, run 51351724674):
  - Coming soon, 55 old lessons with no videos
  - 389 enrolments: 388 manual, 1 free
  - one ₹0 order
  - no progress, notes, ratings or quiz attempts
- **Decision:** the owner's "Same rule for all" rule applied, so the old content was replaced and everyone enrolled
  kept access.
- **After the replace** (run 51400981652):
  - 18 sections, 71 lessons, 18 quizzes, 16 labs
  - **enrolments still 389** (388 manual, 1 free)

## Content checks (wm-content #65)

- `tools/validate.py --renderer`: 0 errors, 0 warnings.
- `python3 -m tools.curriculum check microsoft-certified-azure-administrator-associate`: 0 problems.
- `python3 -m unittest discover -s tools/tests -t .`: 108 tests, OK (4 skipped).
- Every lesson saved through `tools/ingest_answers.py` with these limits:
  - narration 650-1,000 words, measured by the checker
  - notes 700-1,100 words
  - cue keywords inside their lines
  - style rules: no "in this course" and no lesson numbers in shared lessons
- **Two independent reviews**, split by sections (1-9 and 10-18), found about 45 issues, all fixed. The main ones:
  - With versioning on, Undelete doesn't bring back a deleted blob: you promote a previous version. Fixed in
    `az-admin.15` and lab 08-1.
  - The redundancy rule: adding or removing zones is a conversion, adding or removing geo-replication is a setting
    change (`az-admin.09`, quiz 06).
  - A VM's subscription move must take its virtual network (`az-admin.22`, quiz 10).
  - App Service custom backups work on Basic and higher, and linked-database backup is being retired
    (`az-admin.28`, `.31`).
  - Custom domains are available from Shared, and TLS bindings need Basic (`az-admin.30`).
  - Node 22 replaces Node 20 in the App Service exercises.
  - ACR Tasks doesn't run on free-trial, student or credit-only subscriptions, so the labs give an `az acr import`
    fallback (lab 11-1, `az-admin.25`).
  - Site Recovery has no "planned failover" for Azure VMs; the lessons now use the shut-down option
    (`az-admin.49`, quiz 17).
  - Lock management roles, the Cold default access tier, and NFS encryption in transit.
  - Lab fixes:
    - deployment names (09-1)
    - clean-up order (05-1)
    - Backup lock and soft delete in the clean-up (17-1)
    - `revision list --all` (11-1)
    - lab variables kept in code blocks
- **Sweep after the reviews:**
  - at most 10 scenes and 660 or more spoken words per lesson
  - a numbered Try it ending with clean-up in every lesson
  - Exam tips only, no separate Common mistakes section
  - 127 cue keywords that weren't in their lines replaced so reveals fire on time
- **Quizzes:** one question per focus item, four options each. The right option is never the uniquely longest, and
  correct positions are spread evenly.
- **Import:**
  - The dry run on #65 showed 52 lessons new, 19 shared by key, 16 labs new, 18 quizzes (180 questions) and 2 free
    previews.
  - Merging imported the course as Coming soon.
  - The manual Import with `replace` + `clear_progress` was dry-run first (51399963200), then applied (51400538466,
    Blob backup `course-backups/microsoft-certified-azure-administrator-associate-20261223T175925Z-…json`).
  - It removed 55 old lessons, 10 quizzes, 5 labs and 7 sections.

## Mock pack (CB26-08, wm-lms #347)

- **Refreshed in place:** 2 exams of 50 questions, 12/10/12/9/7 per exam by skill area (all inside the weights).
- **7 questions replaced** with current topics:
  - guest invite restrictions
  - private-by-default subnets and a NAT gateway
  - apex alias record
  - private endpoint vs service endpoint (multiple answer)
  - load balancer probe port
  - Container Apps scale rules
  - Backup vault with Azure Disk Backup
- **Answer-length bias removed:** the right answer was the uniquely longest option in 54 single-answer questions; now
  it is in none.
- **Independent accuracy review:** no wrong keys. Its fixes were applied:
  - four distractor explanations
  - Basic public IP retirement
  - the private DNS prompt
  - cross-subscription restore
  - answer giveaways
  - three redirected Learn links
- `app.services.mock_import.validate`: 0 problems. It caught a wrong `choose` count on the new multiple-answer
  question, which was fixed before the merge.
- `import_mock_tests` (run 51404692091): "AZ-104 › Practice Exam 1: 50 questions", "Practice Exam 2: 50 questions".
- The course page already shows the "Practice for AZ-104" card, so the course was already linked to the
  certification.

## Rendering (CB26-07)

- **Renderer #111 merged:**
  - 52 English jobs, all with `course_title: ""`
  - the 14 reused `az-core` lessons are queued by AZ-900's jobs, also with empty course titles
  - the slug is in `jobs/order.txt` after the courses already there
- `claim_video_lessons` (run 51401628664) claimed 52 lessons.
- `daily` runs follow renderer #93: a run is dispatched only when none is waiting.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | Coming soon, "Notify me", 71 lessons, "Practice for AZ-104" card; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Pack page `/mock-tests/azure-administrator-az-104` | "2 full exams, 100 questions, 100 min per exam, 70% pass mark"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Coming soon, iPhone 13](screenshots/cb26-pre-course-iphone13.png)
![Mock-test pack, iPhone 13](screenshots/cb26-pack-iphone13.png)
- Hand-dispatched `daily` run 51435397691 (limit 100), queued only once no other `daily` run was waiting. Together
  with the runs other sessions dispatched, it rendered all 52 jobs; `state/published.json` holds all 52 lesson ids.
- The 14 reused `az-core` lessons were rendered by AZ-900's jobs. The 5 `core-exam` lessons already had videos.
- `course_learner_records` (run 51449549679) shows **all 71 lessons have video** (`S3: 71`) and enrolments are
  still 389.
- **Reused lessons' jobs (P10-41/44):**
  - The 14 `az-core` jobs have an empty `course_title`.
  - The 5 `core-exam` jobs still carry the old GH-900 `course_title`, but the renderer never draws it.
  - A scan of all 19 scripts and scene plans for `this course|AZ-\d+|GH-\d+|GitHub Foundations|exam prep|next
    section|next lesson` found nothing.
- **Stills (P10-42):** the opening and end stills of all 19 reused jobs were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills auto --no-voice`.
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle.
  - The official Azure product logos come from the renderer's logo library (P10-45 allows these).
  - End cards say "Thanks for learning with us / See you in the next lesson".
  - No course name appears.

  ![Reused lessons, opening stills](screenshots/cb26-reused-stills-1.jpg)
  ![Reused lessons, end stills](screenshots/cb26-reused-stills-2.jpg)

## Publish (CB26-10)

`set_course_price_and_publish microsoft-certified-azure-administrator-associate 149 publish`:
- The dry run (51450077159) printed "price 8000.00 -> 149 INR; status COMING_SOON -> PUBLISHED".
- `--apply` (51450433835) printed "saved; 0 launch announcement(s) sent".
- 71 lessons is more than about 50, so the course takes the large price, ₹149.

After publishing (after the 5-minute public cache):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹149 "Buy just this course", no Coming soon, "71 video lessons (5 hr 33 min), 16 guided hands-on labs, 18 quizzes (180 questions)", "Practice for AZ-104" card; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 (exam introduction) | opens logged out, "Free preview", player 4:51; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 (lab subscription and Cloud Shell) | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lesson 02 (paid) | redirects to `/login`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Pack page | "Buy just this mock test" ₹199, Premium ₹499/month; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

Not checked: paid lessons and labs from inside, because there is no learner test login (as for earlier courses).

![Published, desktop](screenshots/cb26-post-course-desktop.png)
![Published, iPhone 13](screenshots/cb26-post-course-iphone13.png)
![Lesson 01, logged out, iPhone 13](screenshots/cb26-post-lesson-iphone13.png)
![Lab 01-1, logged out, iPhone 13](screenshots/cb26-post-lab-iphone13.png)

Live URL: https://webmagicinformatica.com/courses/microsoft-certified-azure-administrator-associate
