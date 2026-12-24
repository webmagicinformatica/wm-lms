# Test report: CB45 "Terraform: Zero to Pro"

Course: `terraform-for-beginners`, published 24 Dec 2026 at ₹129:
https://webmagicinformatica.com/courses/terraform-for-beginners

**Where the work is:**
- Content: wm-content #90 (shared `tf-core` registry) and #99 (course).
- Plan and tracker: wm-lms #395 (BLUEPRINT v83).
- Cover: #404. Tracker: #411 and #421 (this report).
- Videos: renderer #129.
- Tracker items: CB45-00 to CB45-10.

**How it was written:** in this session, in the generator's formats, with at most one subagent at a time. The paid
Curriculum workflow and the API key were not used. Not an exam course, so there is no mock-test pack.

## Facts basis (checked 24 Dec 2026)

**Terraform releases:**
- Terraform 1.17.3 is current.
- 1.17 (21 Oct 2026): variables and locals in provider requirements, `-minimal-refresh`, Terraform Policy GA.
- 1.16: import blocks in modules, the `terraform_data` store block.
- 1.15: `deprecated` on variables and outputs, `convert()`, const variables and literal locals in module `source`
  and `version`.
- 1.14: `terraform query`, list resources, actions.
- Earlier: ephemeral values (1.10), write-only arguments (1.11), S3 `use_lockfile` (DynamoDB locking deprecated).

**Licence:** BUSL 1.1 since 1.6. OpenTofu is the MPL 2.0 fork under the Linux Foundation. IBM completed its
acquisition of HashiCorp in Feb 2025. The course states these facts without taking sides.

**HCP Terraform Free:**
- 500 managed resources and 1 concurrent run.
- Data sources, `null_resource` and `terraform_data` don't count.
- No policy sets.
- The legacy free plan ended on 31 Mar 2026.

**Terraform Associate (004):** tests Terraform 1.12 in 1 hour. Each `tf-core` lesson is mapped to an objective in
`generator/inputs/tf-shared.md`, so the Associate course (row 46) can reuse them.

**Lab images:** the MinIO image is no longer on Docker Hub. The state-store labs therefore use SeaweedFS
(`chrislusf/seaweedfs:4.59`), whose conditional writes support `use_lockfile`.

## Content and checks

**Bundle:**
- 10 sections.
- 50 lessons:
  - 43 new shared `tf-core.01`–`.43`;
  - 3 new shared `core-iac.01`–`.03`;
  - 2 course-only: `.01` start here, `.02` production checklist;
  - 2 reused: `core-security.06`, `core-iac.06`.
- 16 labs.
- 10 quizzes (100 questions).

**Labs:**
- All 16 run in the learner's own GitHub Codespace: a dev container with Terraform 1.17.3 and Docker in Docker.
  The last two use a free HCP Terraform organization.
- Every lab was run end to end in a sandbox with the real binary and Docker before its guide was written.
- Providers used: kreuzwerker/docker 4.7.0, random, local, tls, http and vault 5.14.0, with the Vault 2.2.3 dev
  server and a SeaweedFS S3 store.
- The capstone's `terraform test` was run: 3 passed. After the review fix, the changed default was run as well:
  3 passed.

**Automated checks:**
- `python3 tools/validate.py --renderer .renderer`: 0 errors, 0 warnings.
- `python3 -m tools.curriculum check terraform-for-beginners`: 0 problems.
- Unit tests: 108 ran, OK (4 skipped).
- All were run again after the review fixes.

**Import dry run (wm-content #99):** 48 lessons new, 2 shared by key, 16 labs new, 10 quizzes new, 100 questions,
2 free previews.

## Independent reviews and fixes

Two agents that did not write the content reviewed it, split by sections. Both checked doubtful claims with
Terraform 1.17.3, and every finding was fixed and ingested again before the merge.

**Review A (sections 1–5): 22 findings, 5 of them must-fix.**

Must-fix:
- `core-iac.03`: Google Cloud Infrastructure Manager is a managed service that runs Terraform, not a native template
  language.
- `tf-core.04`: block labels. `data` blocks also have two labels.
- `tf-core.04`: the Try it now adds `required_providers` before `init`. Without it, init looked for `hashicorp/docker`.
- `tf-core.16`: the Try it variable gets a default, so `terraform console` evaluates it.
- Quiz option lengths: no right answer is the single longest option any more.

Nice-to-have, all fixed:
- `tf-core.21`: lifecycle wording.
- `tf-core.05`: `h1:` and `zh:` lock-file hashes.
- `tf-core.11`: provisioners are not meta-arguments.
- `tf-core.02`: MPL "up to and including 1.5".
- Examples pin `nginx:1.29`.
- Lab 03-1, 04-1 and 05-2 wording and commands.
- Quiz 05: now has a provisioner question for its uncovered focus item.
- The answers to the in-video quizzes were almost all B; their positions are now rotated.

**Review B (sections 6–10): 13 findings, 7 of them must-fix.**

Must-fix:
- `tf-core.37` and quiz 08: in a `run` block, **apply** is the default command, not plan.
- Lab 08-1: the network is imported by its full ID, matching `tf-core.35` and the provider docs.
- Lab 08-2: `terraform init` runs again before the tests that call the setup module.
- Lab 10-2: the test is updated together with the new default, and run before the push.
- `tf-core.42` and `.43`: run tasks can attach before or after the plan and the apply. Tasks after the plan run before
  the policy checks.
- `core-iac.06` (shared, also used by three other courses): a forward reference became a course-neutral sentence.

Nice-to-have, all fixed:
- Lab 09-1: the deprecation warning on the KV data source is mentioned, and the soft delete is described correctly.
- `tf-core.40`: a repeated sentence.
- `tf-core.41`: variable set scopes.
- `tf-core.30`: edits inside a local module need no new `init`.
- Quiz 07: wording.

## Existing learners and the replace

**Before** (`course_learner_records`, run 51498085420):
- The course was Coming soon at ₹250, with 6 sections, 21 lessons without videos and 3 quizzes.
- 147 active enrolments: 146 manual and 1 free (a ₹0 order). No money was taken.
- No progress, quiz attempts, lab progress or community posts.

**Owner rule (brief):** replace.

**Replace:**
- Merging #99 imported the new content alongside the old.
- A replace dry run (51513292996) came first, then the replace import (run 51513439060).
- The backup was written to Blob first (`course-backups/terraform-for-beginners-20261224T050215Z-….json`).
- 21 lessons, 3 quizzes and 6 sections were removed.

**After** (run 51514177931): 10 sections, 50 lessons, 10 quizzes, 16 labs. **Enrolments still 147** (146 manual,
1 free).

No older short or duplicate course was retired. `terraform-associate-004-prep` belongs to the Terraform Associate
course (row 46) and was left alone.

## Videos

- The sync opened renderer #129 with 48 jobs. Every job has `course_title: ""` and English only. The slug was added
  to `jobs/order.txt` after the earlier courses. #129 was merged after its checks passed.
- `claim_video_lessons` (run 51514778454) claimed 48 lessons.
- One `daily` run was already rendering, so one run was dispatched by hand (51515303360, limit 100) to wait behind it.
  All 48 jobs rendered and uploaded successfully.
- **Result:** `course_learner_records` run 51531272399 shows 50 of 50 lessons with a video. The 2 reused lessons
  already had theirs.

**Stills of the reused lessons (P10-42):** the course links LMS lessons `cad975bd…` (`core-security.06`) and
`cc129096…` (`core-iac.06`). Their jobs live under `jobs/devsecops-secure-the-pipeline/`.
- The `core-iac.06` job file still carries `course_title: "DevSecOps: Secure the Pipeline"`. The renderer never draws
  `course_title` (`src/job.js`), so this doesn't reach the screen.
- Opening (2 s) and end stills were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills … --no-voice`.
- The title cards show only "WebMagic Informatica", the lesson title and its subtitle.
- The end cards show "Thanks for learning with us / See you in the next lesson".
- No course is named, and no logo other than the brand appears.

![Reused lessons' opening and end stills](screenshots/cb45-reused-stills.jpg)

## Live checks (Playwright, Chromium, logged out, 24 Dec 2026)

**Before publishing**, the Coming-soon course page passed at both sizes:
- no horizontal scroll and 0 console errors;
- the new cover, and "50 lessons (about 4 hr 3 min)", "16 guided hands-on labs", "10 quizzes (100 questions)".

While a course is Coming soon, a logged-out visitor's lesson and lab links go to the login page. So the full checks
ran after publishing, as for CB30. The page cache refreshes after 5 minutes.

**After publishing:**

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹129 "Log in to enroll", no Coming soon, 50 lesson and 16 lab links, "50 video lessons (4 hr 3 min)"; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 (free preview) | Opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 (free preview) | Opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| A paid lesson (Expressions) | Redirects to `/login`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Course page, desktop](screenshots/cb45-course-desktop.png)
![Course page, iPhone 13](screenshots/cb45-course-iphone13.png)
![Lesson 01, logged out, iPhone 13](screenshots/cb45-lesson-iphone13.png)
![Lab 01-1, logged out, iPhone 13](screenshots/cb45-lab-iphone13.png)

## Publishing

`set_course_price_and_publish terraform-for-beginners 129 publish` was run as a dry run (51531881870: price
250.00 → 129 INR, COMING_SOON → PUBLISHED), then with `--apply` (51532126197). The price is ₹129 because the course
has 50 lessons (the medium band, about 35–50).
