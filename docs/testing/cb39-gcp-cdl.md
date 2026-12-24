# CB39: Google Cloud Digital Leader Exam Prep (`google-cloud-digital-leader`), test report

24 Dec 2026. The course was rebuilt end to end in one session from the exam guide launched 12 Aug 2026, then published at ₹149.

## What is live before the build

- Run 51482346695 (`course_learner_records`) showed the course before the build:
  - Coming soon, ₹1,500.
  - 16 sections, 42 old lessons (no videos, none shared), 8 quizzes, 8 labs.
  - 9 enrolments, all manual; 0 orders.
  - 1 lesson-progress row and 3 community posts (1 learner, on 1 old lesson).
- The certification `google-cloud-digital-leader` existed with empty exam fields. There was no mock pack.

## Content (wm-content #85)

- **Structure:** 15 sections, 60 lessons, 15 quizzes (150 questions) and 10 short labs, following the guide's six sections (18/18/18/18/18/10%).
- **New lessons (49):**
  - 45 shared `gcp-cdl.*` concept lessons, registered in `generator/inputs/gcp-shared.md`.
  - 4 course-only lessons: the exam overview, 2026 product names with the study kit, and two final reviews.
- **Reused lessons (11):** `core-exam.02`, `.06`, `.07`; `core-ai.01`; `gcp-ai.06`, `.07`, `.08`, `.10`; `core-security.02`, `.05`; `gcp-start.02`.
- **How it was written:** in the session, with at most one subagent at a time and no API key. Everything was saved through `tools/ingest_answers.py`, which runs the renderer's `validate-jobs --strict` and the style, quiz and lab checks.
- **Checks:**
  - `tools/validate.py`: 0 errors, 0 warnings.
  - `python -m tools.curriculum check google-cloud-digital-leader`: 0 problems.
  - Unit tests: 108 OK, 4 skipped.
  - PR checks: "Library checks" and the "Import to the site" dry run both passed.

## Independent reviews

1. **Sections 1–7.** Fixed:
   - five wrong quiz answer keys (my own option-length patch had moved the correct text without updating the key);
   - "Two labs" changed to "Three labs";
   - lab UI paths and a clean-up step;
   - Cloud SQL high-availability wording;
   - Dataplex Universal Catalog name;
   - giveaway distractors.
2. **Sections 8–15.** All 80 answer keys were correct. Fixed:
   - the six-Rs lab contradicted the lesson (the HR system is now *reimagine*; replatform is "move and improve");
   - the Security Command Center lab now warns against starting a Premium or Enterprise trial;
   - Model Armor is now described as part of AI Protection;
   - lab 08-1 moved after the BigQuery ML lesson;
   - section numbers taken out of the final-review titles;
   - SQL code removed from the BigQuery ML lesson (no-code rule);
   - the GKE hype line removed;
   - MFA / 2SV wording;
   - the region placeholder in lab 09-2 and the Spot VM step plus saved estimate in lab 13-1;
   - Agent Platform API and the hierarchy's benefits added;
   - quiz 08 distractors replaced and quiz wording fixed.
3. **Mock pack accuracy.** No wrong keys. Fixed:
   - eight cloud-concept questions moved from the data domain to section 1;
   - new data-domain questions for the gaps: data types, openness, Cloud Storage, AlloyDB, Autoclass, Looker, Managed Service for Apache Spark, relational vs NoSQL;
   - duplicates replaced;
   - a reference that returned 404 and some weak references replaced;
   - answer positions balanced to 13–15 per position in each exam;
   - "multiple-select" dropped from the exam facts.
4. **wm-lms #419 (replace import clears community posts).** No bugs found. A shared-lesson case was added to the test after the review.

## Import and replace

- **Merge import:** merging wm-content #85 imported the course as Coming soon, with 49 new lessons, 11 shared lessons, 15 quizzes and 10 labs.
- **First replace attempt:** the replace with `clear_progress` was refused (dry run 51491579395) because of the 3 community posts. The owner chose to delete them (option B, recorded as CB39-06a), and wm-lms #419 added that to `--clear-progress`.
- **Dry run** 51533052890: would back up the course, then delete 3 community posts and 1 lesson-progress row, and remove 16 sections, 42 lessons, 8 quizzes and 8 labs.
- **Import** 51533383377: the backup was written to `course-backups/` first, then the same changes were made.
- **Learner records afterwards** (run 51533546475):
  - 15 sections, 60 lessons, 15 quizzes, 10 labs.
  - Enrolments `{'MANUAL/ACTIVE': 9}`, unchanged; 0 orders.
  - 0 community posts.
  - Lesson videos `{'S3': 60}`.

## Videos

- **Renderer sync** (renderer #121): 49 English jobs, all with `course_title: ""`, and `google-cloud-digital-leader` appended to `jobs/order.txt`.
- **Claims:** `claim_video_lessons` (run 51492031038) claimed 91 lessons, the 42 old ones as well. This is harmless: a bare claim doesn't block the replace and is removed with its lesson.
- **Rendering:** I started `daily` 51492267904 by hand, with no `daily` run pending or queued. It published all 49 jobs, checked against `state/published.json`.
- **Total:** 60 lessons with video, 12 hr 27 min in all.
- **No video names a course** (P10-41/44):
  - The narration and slides of the 11 reused lessons were searched for course names. The only matches are the `course_slug`, `course_url` and `course_title` fields of their older jobs.
  - The renderer doesn't put those fields on screen; the stills below confirm it.
- **Stills (P10-42):** the opening and end of each of the 11 reused lessons, rendered locally with `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills auto --no-voice`.
  - Title cards show the brand, the product icon where the job has one, the lesson title and the subtitle.
  - End cards say "Thanks for learning with us / See you in the next lesson".
  - No course name appears.

  ![Reused lessons, stills 1](screenshots/cb39-reused-stills-1.jpg)
  ![Reused lessons, stills 2](screenshots/cb39-reused-stills-2.jpg)

## Mock pack and cover (wm-lms #390)

- **Pack:** `google-cloud-digital-leader.json` has 2 × 55 single-answer questions, 90 minutes, 10/10/10/10/10/5 by domain. `mock_import.validate` returned OK.
- **Import:** `import_mock_tests` (run 51495032889) printed "NEW pack". It filled the certification's empty description, official URL, duration, questions, fee and delivery fields. The course is linked to the certification.
- **Cover:** made with `render.js`. The centre is the Google Cloud mark; the tiles are BigQuery, Gemini, Kubernetes and the shield, database and chart glyphs. No hand-drawn logo.
- **Setting the cover:** `set_course_images` skipped the course because it already had an old cover, so I ran it again with `--replace` and the new cover was set.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/google-cloud-digital-leader` | 200, Coming soon, "Notify me", 60 lessons (about 12 hr 27 min), 10 labs, 15 quizzes, "Practice for Cloud Digital Leader"; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| `/certifications/google-cloud-digital-leader` | 200; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| `/mock-tests/google-cloud-digital-leader` | 200, 110 questions; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Coming soon, desktop](screenshots/cb39/pre-desktop-course.jpg)
![Coming soon, iPhone 13](screenshots/cb39/pre-iphone13-course.jpg)

## Publish

- **Dry run:** `set_course_price_and_publish google-cloud-digital-leader 149 publish` (run 51533911333): ₹1,500 → ₹149, Coming soon → Published.
- **Apply:** `--apply` (run 51533997160): saved, with 0 launch announcements sent.
- **Price:** ₹149 follows the price-by-size rule for courses of more than 50 lessons.

## Live checks after publishing

The course page kept showing the cached Coming-soon page for a few minutes after publishing. The final pass below was taken once it refreshed.

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/google-cloud-digital-leader` | 200, ₹149, "Log in to enroll", no Coming soon, 60 lessons, 10 labs, 15 quizzes; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| Lesson 1 (free preview) | 200; opens logged out; "Free preview"; video player (4:13); 0 errors | 390 = 390; 0 errors |
| Lab 1 (free preview) | 200; opens logged out; "Free preview"; 0 errors | 390 = 390; 0 errors |
| Lesson 4 (paid) | Redirects to `/login`; 0 errors | 390 = 390; 0 errors |
| `/mock-tests/google-cloud-digital-leader` | 200, 110 questions; 0 errors | 390 = 390; 0 errors |
| `/certifications/google-cloud-digital-leader` | 200; 0 errors | 390 = 390; 0 errors |

The ₹199 on the course page is the price for buying the mock pack on its own.

![Published, desktop](screenshots/cb39/post-desktop-course.jpg)
![Published, iPhone 13](screenshots/cb39/post-iphone13-course.jpg)
![Lesson 1, iPhone 13](screenshots/cb39/post-iphone13-lesson1.jpg)
![Lab 1, iPhone 13](screenshots/cb39/post-iphone13-lab1.jpg)
![Mock pack, iPhone 13](screenshots/cb39/post-iphone13-mock-pack.jpg)

## Notes

- **Community posts:** I first recorded the old course's 3 community posts as course-level. They were on an old lesson, and that is why the first replace was refused. The tracker row was corrected.
- **YouTube titles:** they end with "| <course title>" where the title fits. This is the standard jobfile behaviour, not on-screen text.
- **Hedged facts:** the shared lessons hedge facts that differ by machine type or service, such as live migration on most VMs and sustained use discounts on some machine types.
