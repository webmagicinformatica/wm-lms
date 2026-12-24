# Test report: CB30 "Azure Fundamentals (AZ-900) Exam Prep"

Course: `microsoft-azure-fundamentals`, published 24 Dec 2026 at ₹149:
https://webmagicinformatica.com/courses/microsoft-azure-fundamentals

**Where the work is:**
- Content: wm-content PR #59.
- Mock pack: wm-lms #335.
- Replace safe-path fixes: wm-lms #344 and #357.
- Redirect: wm-lms #336.
- Report: this PR.
- Tracker: CB30-00..11.

**How it was written:** in-session, in the generator's formats, with at most one subagent at a time. The paid
Curriculum and `mock` workflows and the API key were not used.

## Exam basis

- Microsoft's AZ-900 study guide (skills measured as of 20 July 2026) and the certification page were read on
  23 Dec 2026. The guide is transcribed in wm-content `generator/inputs/exam-guides/microsoft-azure-fundamentals.md`;
  research notes with sources are in `generator/inputs/research/`.
- The exam has three domains:
  - Describe cloud concepts: 25–30%.
  - Describe Azure architecture and services: 35–40%.
  - Describe Azure management and governance: 30–35%.
- Exam facts:
  - 45 minutes.
  - Passing score 700 (scaled).
  - US$99 in the US (the price varies by country).
  - A retake is allowed after 24 hours.
- The course uses current names and facts:
  - Microsoft Entra ID and Entra External ID, and Microsoft Defender for Cloud.
  - Azure Copilot (formerly Microsoft Copilot in Azure).
  - Flex Consumption for Functions.
  - The retired Basic public IP, the retired TCO calculator and the retiring Azure Blueprints.
  - New VNets get private subnets by default.
  - Inter-zone data transfer is free.

## Content checks

- `python3 tools/validate.py --renderer .renderer`: 0 errors, 0 warnings. `python3 -m tools.curriculum check`:
  0 problems. Unit tests: 108 ran, OK (4 skipped). All were run again after the review fixes.
- **Bundle:**
  - 13 sections.
  - 53 lessons:
    - 33 new shared Azure lessons `az-core.01`–`.33`, course-neutral and listed in `generator/inputs/azure-shared.md`.
      CB26 (AZ-104), CB27 (AZ-305) and CB28 (AZ-401) reuse them.
    - 15 course-only lessons.
    - 5 reused `core-exam` lessons.
  - 10 labs in the learner's own Azure account, each with its cost and clean-up.
  - 13 quizzes (130 questions).
- **Import dry run (wm-content #59):** 48 lessons new, 5 shared by key, 10 labs new, 13 quizzes new, 130 questions,
  2 free previews; the 8 old sections were left in place until the replace.

## Independent reviews and fixes

Agents that did not write the content reviewed it for accuracy, split by sections. Every finding was fixed and
ingested again before the merge.

**Review A (sections 1–7), 14 findings.**

Content fixes:
- `az-core.03`: inter-zone data transfer is no longer charged (it was an error).
- The labs' B1s fallback is now `Standard_B2ats_v2` (x64), in lab 05-1, lab 04-1 and lesson `.11`.
- `az-core.14`: no more unmanaged VM disks.
- `az-core.07`: Windows 11 multi-session only.
- `az-core.09` and `az-core.10`: shared lessons no longer point to course lessons or labs.
- `az-core.12`: the private endpoint address is consistent.
- `az-core.04`: subscription billing is described per subscription, not as a separate invoice.
- Lesson `.06`: VMs are billed per second, and Flex Consumption is named.
- Lesson `.03`: the MFA claim is hedged.
- Quiz 01 Q5: notes that commonly used preview features can appear on the exam.

Two findings needed no change:
- `course_title` in the source `video.json` files: the renderer sync blanks it in every job (P10-41).
- The YouTube text in shared lessons: `retarget` rebuilds it per course.

**Review B (sections 8–13 and the mock pack), 10 findings.**

Content fixes:
- `az-core.29`: Arc-enabled PostgreSQL is retired, so only SQL Managed Instance enabled by Azure Arc is named.
- `az-core.29`: the shared lesson no longer names AZ-900.
- `az-core.27`: Azure Copilot.
- `az-core.21` and `az-core.23`: neutral wording instead of "for the exam".
- Lab 10-1: stop before the delete if the lock isn't listed.
- Quiz 13 Q10: a self-contradicting stem.

Mock pack fixes:
- E2Q19: Data Box Heavy is retired.
- E1Q5: the explanation now matches the options.
- Domain weights changed to 28/38/34.

## Mock tests

- The existing pack `azure-fundamentals-az-900` was refreshed in place: 2 × 45 questions, split 13/17/15 by domain.
- Review B checked all 90 answers. 88 needed no change, and the fixes are listed above.
- `mock_import.validate` passes.
- `import_mock_tests` (run 51397778313) filled the certification's empty fields. It printed no link line, so the main
  course was already on the certification's prep plan.

## Existing learners and the replace

- **Before the import:**
  - The course was Coming soon with 55 old lessons (no videos), 11 quizzes and 4 labs.
  - It had 305 active enrolments (302 manual, 3 from free orders worth ₹0).
  - Learner records on the old lessons: 2 lesson-progress rows and 1 bookmark.
- **Owner decision (CB30-01a): "Replace; tiny progress is fine".**
- **Two safe-path fixes**, reviewed by the parent and approved by the owner:
  - **#344:** `--clear-progress` also backs up and clears lesson bookmarks on removed lessons.
  - **#357:** a bare render claim (no upload, no video) no longer blocks `--replace` and is removed with its lesson by
    the existing cascade; a pipeline row with an upload still refuses the run. The bare claims came from
    `claim_video_lessons`, which had also claimed the old lessons.
  - The full backend suite passes locally (148 tests) and in CI.
- **Replace (import run 51483938384, after a matching dry run):**
  - The backup was written to Blob first (`course-backups/microsoft-azure-fundamentals-20261224T013701Z-….json`).
  - 2 progress rows and 1 bookmark were cleared.
  - 55 lessons, 11 quizzes, 4 labs and 8 sections were removed.
  - All 53 new lessons, which have videos, were kept.
- **After (`course_learner_records`, run 51484407205):**
  - 13 sections, 53 lessons, 13 quizzes, 10 labs.
  - 53 lesson videos.
  - **Enrolments still 305** (302 manual, 3 free).
  - 1 progress row remains, on a lesson that is also linked from another course, so it was kept.

## Short duplicate course retired

- `retire_course azure-fundamentals-az-900-prep microsoft-azure-fundamentals` was run as a dry run and then with
  `--apply` (run 51394245781). The tool came from CB29, #331.
- Result: the course went from COMING_SOON to ARCHIVED, with 0 learners to enrol and no other links to move.
- `/courses/azure-fundamentals-az-900-prep` and every path under it return **308** to
  `/courses/microsoft-azure-fundamentals` (#336), checked live.

## Videos

- The renderer sync PR (#106) added 48 jobs, all with `course_title: ""` and English only. The slug is in
  `jobs/order.txt` after the earlier courses.
- `claim_video_lessons` claimed the lessons. `daily` runs were dispatched by hand under the queue rule (only when no
  run was pending), and all 48 jobs rendered and uploaded across runs 51395059297, 51412997892 and 51425412619.
- The 5 reused lessons already had videos. The live data shows 53 of 53 lessons with a video.
- **Stills (P10-42):** opening (2 s) and end (last second) stills of the 5 reused `core-exam` jobs were rendered
  locally with `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills 2,<end> --no-voice`.
  - The title cards show only "WebMagic Informatica", the lesson title and its subtitle.
  - The end cards show "Thanks for learning with us / See you in the next lesson".
  - No course is named, and no logos other than the brand appear.

![Reused lessons' opening and end stills](screenshots/cb30-reused-stills.png)

## Live checks (Playwright, Chromium, logged out, 24 Dec 2026, after publishing)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹149 "Log in to enroll", no Coming soon, 53 lesson and 10 lab links, "53 video lessons (3 hr 43 min)"; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 (free preview) | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 (free preview) | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| A paid lesson | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Old short course URL | 308 to the main course | same |

The first attempt hit a 502/500 while another PR's deploy was finishing (other course pages briefly failed too).
The run was repeated once the site was back, and every check passed.

![Course page, desktop](screenshots/cb30-course-desktop.png)
![Course page, iPhone 13](screenshots/cb30-course-iphone13.png)
![Lesson 01, logged out, iPhone 13](screenshots/cb30-lesson-iphone13.png)
![Lab 01-1, logged out, iPhone 13](screenshots/cb30-lab-iphone13.png)

## Publishing

`set_course_price_and_publish microsoft-azure-fundamentals 149 publish` was run as a dry run (51484658818: price
8000.00 → 149 INR, COMING_SOON → PUBLISHED) and then with `--apply` (51484926169). The price is ₹149 because the
course has more than 50 lessons (53).
