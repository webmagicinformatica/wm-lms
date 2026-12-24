# CB38: Google Cloud Foundation

Course `google-cloud-foundation`, built in one session. Plan: BLUEPRINT "Course build: Google Cloud Foundation"
(v76). Tracker: CB38-00 … CB38-10. Content: wm-content #86. Renderer: #122 (38 jobs).

## What is live before the build

`course_learner_records google-cloud-foundation` (run 51482293946): Coming soon, ₹0, no sections, lessons, quizzes
or labs; 0 enrolments, 0 orders, 0 progress rows, bookmarks, notes, ratings or lab progress. Nothing to protect, so
nothing was backed up or replaced.

## Research

- Not an exam course: a hands-on foundation on the December 2026 console and gcloud (SDK 570, checked locally,
  every command and flag in the labs checked against `gcloud … --help`).
- Current names and facts, each checked on Google's documentation:
  - Log Analytics is now **Observability Analytics** (June 2026); `gcp-core.33` uses the new name.
  - **Deployment Manager** reached end of support in 2026 and is closed to new users; `gcp-core.34` teaches
    Infrastructure Manager and Terraform.
  - In-use external IPv4 addresses are billed; CSEK is deprecated; Cloud NGFW with secure tags;
    `gcloud storage` instead of `gsutil`; Cloud Run functions; Gemini Enterprise Agent Platform.
  - Project labels: GA `gcloud projects update` has no labels flags, so labs use `gcloud alpha projects update`
    or the console (IAM & Admin > Labels).
  - A disk's CMEK key can be changed without downtime only if the disk already uses CMEK; moving to CMEK means a new
    disk from a snapshot.
- Looker Studio's rename to Data Studio (relayed from CB39) doesn't affect this course: it names only Looker.

## Content

| Part | Count | Notes |
|---|---|---|
| Sections | 10 | Start here; billing; IAM; Compute Engine; networking; storage and data; Cloud Run and events; GKE; operations; security and wrap-up |
| Lessons | 47 | 36 new shared `gcp-core.01–.36`, 2 course-only `google-cloud-foundation.01–.02`, 9 reused |
| Labs | 17 | In the learner's own project in Cloud Shell, from a budget alert to deleting the project |
| Quizzes | 10 | 100 questions |

- Reused: `gcp-start.01/.02`, `gcp-iam.01`, `gcp-ops.04/.05`, `gcp-security.01/.02`, `core-containers.01`,
  `k8s-core.01`.
- `gcp-core.*` is registered in `generator/inputs/gcp-shared.md`; CB40 (Associate Cloud Engineer) reuses
  `gcp-core.01–.35`.
- Everything was written in the session (no API key, no paid workflow, no `mock` stage) and saved through
  `tools/ingest_answers.py`, which runs the generator's own checks and the renderer's `validate-jobs --strict`.
  English narration only.
- Labs keep costs near zero: small machine types, one region, a clean-up step in every lab, and a final clean-up lab
  that lists what's left and deletes the project.

## Checks

- `python3 tools/validate.py --renderer …`: 0 errors, 0 warnings.
- `python3 -m tools.curriculum check google-cloud-foundation`: 0 problems.
- `python3 -m unittest discover -s tools/tests -t .`: 108 tests OK (4 skipped).
- wm-content #86: "Library checks" and "Import to the site" (dry run: 38 new lessons, 9 shared, 17 labs, 10
  quizzes, 100 questions, 2 free previews) green. The first CI run failed because the local `.renderer` symlink
  had been committed by mistake; it was removed from the branch and CI passed.

## Independent reviews

Two agents that did not write the content reviewed it, split by sections. Every finding was fixed and re-checked,
except a suggested `#!/bin/bash` line, which the house rule against exclamation marks rules out (the startup-script
example uses a comment line instead).

**Review 1 (sections 1–5, quizzes 01–05, labs 01-1 to 05-2).**
- Labels: `gcloud projects update` has no labels flags; lessons and labs now use `gcloud alpha projects update`
  or the console path.
- Cloud Shell keeps gcloud settings only per session: lab 01-1 now writes `PROJECT_ID` and the project, region and
  zone settings into `~/.bashrc`, and restores the original configuration after the configurations step.
- CMEK wording on disks; in-use external IPs are billed; sustained use discounts added to the discounts slide; a cue
  keyword that never appeared in its line.
- Captions spelled acronyms with spaces ("I A M"); captions now read IAM, IAP, GA, SA, IP and KSA, and the spelled
  form stays only in the spoken text.
- Labs: private VMs had no route to package mirrors (Cloud NAT added in 04-1 and removed in 05-2); `apt-get` with a
  timeout over IAP; the app server runs under `systemd-run`; autohealing wording; lab dependencies named.
- Quizzes 01, 03 and 04: right answers were often the longest option; options rebalanced.

**Review 2 (sections 6–10, quizzes 06–10, labs 06-1 to 10-2).**
- Deployment Manager is past end of support (not "being retired").
- Lab 07-1: a concrete fix for a Cloud Build permission error (grant `roles/cloudbuild.builds.builder` to the
  Compute Engine default service account); lab 08-1: the exact `artifactregistry.reader` grant for
  `ImagePullBackOff`, and `roles/container.defaultNodeServiceAccount` if node logs or metrics are missing.
- Lab 09-1 clean-up removes the log sink's BigQuery grant and the local source folder; lab 10-2 lists the
  Google-created leftovers (`cloud-run-source-deploy`, `gcf-artifacts`, build buckets) that deleting the project
  removes.
- `gcp-core.31`: nodes pull from Artifact Registry by default only while their service account keeps its default
  roles.
- Captions show `gs://…` and `REGION-docker.pkg.dev` rather than spelled-out letters.
- The closing lesson uses `$PROJECT_ID` instead of a sample project ID and points at the clean-up lab.
- Reused lessons: `gcp-security.02` caption on the `latest` alias (most recently created version, even if
  disabled); a cue keyword in `gcp-ops.05`.
- Quizzes 06, 09 and 10: answer lengths rebalanced and an explanation updated.

## Videos

- No video names a course (P10-41/44): the renderer sync wrote `course_title: ""` in all 38 job files (checked on
  the #122 branch), and the 9 reused lessons' jobs (Cloud DevOps Engineer and Kubernetes for Beginners) also have
  `""`.
- **Stills (P10-42):** opening and end stills of the 9 reused lessons' jobs, rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills auto --no-voice`. Title cards show "WebMagic
  Informatica", the product icon where the job has one, the lesson title and subtitle; end cards say "Thanks for
  learning with us" and "See you in the next lesson". No course name appears.

  ![Reused lessons, stills 1](screenshots/cb38-reused-stills-1.jpg)
  ![Reused lessons, stills 2](screenshots/cb38-reused-stills-2.jpg)

- Renderer #122: 38 new jobs, `google-cloud-foundation` added to the end of `jobs/order.txt`; all 38 pass
  `validate-jobs`.
- `claim_video_lessons google-cloud-foundation` (run 51494883883): 38 lessons claimed for 7 days.
- Renderer `daily` dispatched by hand under the queue rule (no `daily` run pending or queued; one running):
  run 51495199712, limit 100.

## Cover

The course already has its house-style cover (`docs/design/course-images/render.js`, Google Cloud mark in the centre;
Cloud Storage, Kubernetes, Docker, server, database and shield tiles), and the live page shows it. Nothing to
upload.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | Coming soon, "Notify me", "47 lessons", "17 labs", "10 quizzes"; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |

![Coming soon, iPhone 13](screenshots/cb38-pre-course-iphone13.jpg)

## Videos in

- Renderer `daily` run 51495199712: 100 jobs, all successful. The renderer's `state/published.json` lists all 38
  new lesson ids; the 9 reused lessons already had their videos.
- The live course page shows "47 video lessons (3 hr 28 min)".

## Publish (CB38-10)

`set_course_price_and_publish google-cloud-foundation 129 publish`:
- Dry run (51503178989): "price 0.00 -> 129 INR; status COMING_SOON -> PUBLISHED; launch announcement (waitlist
  email and push)".
- `--apply` (51504148291): "saved; 1 launch announcement(s) sent".
- 47 lessons is the medium size band (about 35–50 lessons), so ₹129.
- Free previews (set by the import): lesson 1 (Start here) and lab 01-1.

After the 5-minute public cache:

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹129, "Log in to enroll", no Coming soon, "47 lessons · 17 labs · 10 quizzes", "47 video lessons (3 hr 28 min)"; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 | opens logged out, "Free preview", 4:00 video; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| A paid lesson | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

Not checked: paid lessons and labs from inside, because there is no learner test login. The labs were not run in a
real Google Cloud project from this session; every command and flag was checked against `gcloud --help` (SDK 570),
and steps that depend on organisation policy (default service account roles) say what to grant if they fail.

![Published, desktop](screenshots/cb38-post-course-desktop.jpg)
![Published, iPhone 13](screenshots/cb38-post-course-iphone13.jpg)
![Lesson 01, logged out, iPhone 13](screenshots/cb38-post-lesson01-iphone13.jpg)
![Lab 01-1, logged out, iPhone 13](screenshots/cb38-post-lab01-iphone13.jpg)
