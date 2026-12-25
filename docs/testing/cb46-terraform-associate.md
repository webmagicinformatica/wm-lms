# Test report: CB46 "HashiCorp Terraform Associate (004) Exam Prep"

Course `hashicorp-certified-terraform-associate` (existing Coming-soon course, renamed and its content replaced).
Built 25 Dec 2026 in one session from the brief `docs/briefs/cb46.md`: written in the session (no API key, at most one
subagent at a time, no paid Curriculum or `mock` run), English only. The duplicate `terraform-associate-004-prep` was
retired into it (owner decision, audit C7). Live at `/courses/hashicorp-certified-terraform-associate`, ₹149.

## Research basis

- Checked 25 Dec 2026 on developer.hashicorp.com (certification page, 004 exam content list and its "content
  differences between 003 and 004", learning path, sample questions) and releases.hashicorp.com. Transcribed in
  wm-content `generator/inputs/exam-guides/hashicorp-certified-terraform-associate.md`.
- Exam facts: 004 is current; 1 hour, online proctored, English; true/false, multiple choice and multiple answer; tests
  Terraform 1.12 and includes HCP Terraform; USD 70.50 plus taxes; valid 2 years; HashiCorp publishes no question
  count, weights or pass mark. 8 objectives, 37 sub-objectives (003 had nine objectives); new in 004: 4f `depends_on`
  and `create_before_destroy`, 4g custom conditions, 4h ephemeral values and write-only arguments, 8c workspaces and
  projects. Terraform 1.17.3 is the current release; features after 1.12 are flagged as "not tested".

## What was built

- 12 sections by objective, 59 lessons: 53 reused with their videos (all 43 `tf-core.*` from CB45, `core-iac.01`–`.03`,
  `core-security.06`, six `core-exam.*`) and 6 new exam-only lessons `tf-assoc.01`–`.06` (641–686 narrated words each).
- 12 section quizzes (120 questions); 16 written labs in the learner's own `tf-assoc-lab` Codespace (Terraform 1.12.2,
  Docker-in-Docker; providers docker ~> 4.7, random, local, tls, vault; Vault 2.2.3 and SeaweedFS as an S3 backend in
  containers). 14 labs were run end to end on Terraform 1.12.2 and Docker; the two HCP Terraform labs need an
  account and were checked against the docs, `fmt`/`validate` and the Terraform 1.12.2 source.
- Mock pack `hashicorp-terraform-associate` refreshed in place (wm-lms #515): 2 × 57 questions, per exam
  5/6/10/13/6/6/5/6 by objective (weights from the sub-objective count, ours), 10 questions replaced for 004 topics,
  two true/false items, answer-length and punctuation cues removed (58 questions had the right answer clearly
  longest; now 0). `import_mock_tests` run 51736289512: Practice Exam 1 and 2, 57 questions each.
- Certification facts (`update_certification_path --apply`): no published question count, fee plus taxes, online
  proctored in English, checked 25 Dec. Cover image (render.js) set with `set_course_images --replace` (51736501244).

## Checks

- wm-content: `tools/validate.py` 0 errors, 0 warnings; `curriculum check` 0 problems; 108 unit tests OK (4 skipped);
  `ingest_answers.py` checks on every lesson, quiz and lab; PR checks and import dry run green (#155).
- Mock pack: importer validator valid; right answer never more than 1.25× the longest wrong option.
- Two independent reviews, split by sections, each re-running every Docker lab on Terraform 1.12.2:
  - Sections 1–6: 2 errors fixed (003 had nine objectives, not eight; the four new 004 topics as HashiCorp words
    them) and 8 minor (a precondition in lab 06-2 that could never fail made testable and re-run; graph order in lab
    02-1; provider lines in lab 03-1; two quiz explanations; DynamoDB locking deprecated but still working).
  - Sections 7–12 and the mock pack: `tfe_outputs` isn't governed by remote state sharing (fixed in `tf-assoc.03`,
    the shared `tf-core.41` notes and the outline); `init` and module versions; final-review pointers; HCP Terraform
    via the `cloud` block; quiz 09 wording; 2 wrong mock explanations; mock coverage widened (import blocks,
    `-generate-config-out`, `TF_LOG_PATH`), giveaway cues removed.

## Existing learners and the retired course

- Before: 8 enrolments (2 FREE, 6 MANUAL), one unpaid ₹5000 Razorpay order, 0 progress (run 51726421278);
  `terraform-associate-004-prep`: 1 FREE enrolment, 0 progress (51726431743). Owner rule: replace.
- Replace import 51734570152 after a dry run (backup `course-backups/hashicorp-certified-terraform-associate-
  20261225T054855Z-….json`): 45 old lessons, 8 quizzes, 9 sections removed.
- `retire_course` dry run 51734753841, `--apply` 51734856981: `terraform-associate-004-prep` ARCHIVED, its learner
  enrolled in the main course at no charge. Redirect line in `RETIRED_COURSES`: wm-lms #514, for the parent session.
- After: 9 active enrolments (8 + 1), nobody lost access (`course_learner_records` after rendering).

## Videos

- Renderer #136: 6 English jobs, `course_title: ""`, slug added to `jobs/order.txt`. `claim_video_lessons` claimed 6
  (51735402296). No `daily` run was pending or running, so one was dispatched by hand, limit 100 (51735496218): all 6
  rendered and published. `course_learner_records`: 59 of 59 lessons with video.
- Reused videos (P10-42): all 53 were published on or after 22 Dec. Six `core-exam.*` jobs still carry a
  `course_title`, but the renderer has ignored it since 22 Dec. Opening and end stills of all 53, and of the 6 new
  jobs, were rendered with the current renderer (`--no-voice`): title cards show only the brand, the lesson title and
  subtitle; end cards say "Thanks for learning with us / See you in the next lesson". No course name appears.

![Reused lessons' opening and end stills, 1 of 2](screenshots/cb46-reused-stills-1.jpg)
![Reused lessons' opening and end stills, 2 of 2](screenshots/cb46-reused-stills-2.jpg)
![New lessons' opening and end stills](screenshots/cb46-new-stills.jpg)

## Publishing

- `set_course_price_and_publish` dry runs 51736762983 and 51736825100, `--apply` 51736895375: price 5000 → ₹149 (59
  lessons, over ~50), COMING_SOON → PUBLISHED.

## Live checks (Playwright, Chromium, logged out, 25 Dec 2026, after publishing)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹149 "Log in to enroll", 12 sections · 59 lessons · 16 labs · 12 quizzes, 9 students, 2 free previews; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 (free preview) | opens logged out, "Free preview", video player (4:31); 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 (free preview) | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| A paid lesson | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

Finding: in "Tools you'll learn", SeaweedFS (only the labs' state backend) showed a letter ("S") instead of a logo. Fixed: removed from the course's tools (wm-content #157, in-place import 51738827525); the page now lists Docker, Terraform, Git, GitHub Codespaces, GitHub, HashiCorp Vault and HCP Terraform, all with logos.

![Course page, desktop](screenshots/cb46-course-desktop.jpg)
![Course page, iPhone 13](screenshots/cb46-course-iphone13.jpg)
![Lesson 01, logged out, iPhone 13](screenshots/cb46-lesson-iphone13.jpg)
![Lab 01-1, logged out, iPhone 13](screenshots/cb46-lab-iphone13.jpg)
