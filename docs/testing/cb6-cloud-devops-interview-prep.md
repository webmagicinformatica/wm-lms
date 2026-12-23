# CB6 test report: Cloud and DevOps Interview Prep: Resume, Projects and Interviews

Course `cloud-devops-interview-prep`: 10 sections, 45 lessons, 18 labs and 10 quizzes (100 questions). Each lesson
has `lesson.md` notes and an English `video.json`. It isn't an exam course, so there's no mock-test pack.

- **Lessons:** 3 are reused from the library (`gh-platform.11`, `core-exam.08`, `core-ai-risk.07`). 7 are new
  shared lessons (`core-career.01`–`.07`) and 35 belong to this course only.
- **Labs:** 18 labs in the learner's own GitHub account. They build a `career-kit` repository, a profile README, a
  GitHub Pages site and a `devops-portfolio-app` that runs in Codespaces (tests, Docker image, CI, Terraform
  `validate`, Prometheus and Grafana).
- **Written in this Claude session, not with the API key** (owner, 22 Dec). The generator's free dry run produced
  the 70 prompts, which would have cost about US$16 through the API; that paid run never happened. Seven writing
  agents wrote the answers, and each went through the generator's own `check` and `save` code, so the files are
  in the generator's exact formats. Meta records `written_by: "claude-session"`.

## Checks (wm-content #23)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer ../wm-course-renderer` (includes the renderer's `validate-jobs --strict`) | 0 errors, 0 warnings |
| `python3 -m tools.curriculum check cloud-devops-interview-prep` | 0 problems |
| Quiz checks (`schemas.quiz_problems`: answer length and position) | clean |
| Library checks (CI) on the PR | success |
| Labs run end to end in a container (sections 5, 6 and 8) | 3 pytest tests pass, container healthy, Prometheus target UP, `terraform fmt -check` and `validate` pass |
| Version pins named in labs | every one exists (actions/checkout@v7, setup-python@v7, docker/login-action@v4, metadata-action@v6, build-push-action@v7, hashicorp/setup-terraform@v4, flask 3.1.3, gunicorn 27.0.1, pytest 9.2.0, prometheus-client 0.26.0, grafana 12.4.16, prometheus v3.16.0, nginx 1.28-alpine) |

## Independent reviews

Two review agents read different halves (sections 1–4 and 7; sections 5, 6 and 8–10). Neither wrote any of the
content. They found no invented job-market figures and no factual errors that changed what a learner would do.
Every finding was fixed and checked again:

| Area | Finding | Fix |
|---|---|---|
| Resume (section 2, lab 02-1) | Fresher example put the internship before projects | Projects, education, internship; the lab labels the career-switcher order and adds a note for freshers |
| Quizzes 02–08 | In several questions the right answer was the longest option | Options rebalanced (02 Q2/Q4, 03 Q6/Q7, 04 Q4, 05, 06, 07 Q7, 08) |
| Lessons 18 and 23 | `dig` may not be installed | Added a fallback for when `dig` is missing |
| Lesson 19 | Internet gateway named as if every cloud had one | "(through an internet gateway on AWS)" |
| Lesson 26 | A required-check story learners never built | Made it conditional, pointing to Settings > Rules > Rulesets; `pytest -q` output and the image line corrected |
| Lab 04-1 | Pages menu not set | `header_pages: - index.md` |
| Lab 05-3 | Nested code fences broke the guide | Four-backtick outer fence |
| Lab 08-2 | Old nginx tag; two notes layouts | `nginx:1.28-alpine` and a note on both layouts |
| Lesson 16, 29 and others | Market claims too strong | Softened ("often", "many") |
| `gh-platform.11` (reused) | "instead of whatever you changed most recently" was inaccurate | "instead of the repositories GitHub picks for you" |

## Import

- **Dry run on #23** (run 51225525727): would create, Coming soon; 10 sections, 42 new lessons, 3 shared lessons,
  18 labs, 10 quizzes, 100 questions.
- **Import on merge** (run 51247886578): `created` with the same counts. The page showed "Coming soon".
- Actions were stopped 02:05–04:20 UTC by GitHub billing (Y-41). The owner cleared it by making the repos public.

![Coming soon, iPhone 13](screenshots/cb6-comingsoon-iphone13.png)

## Renders

- **Renderer sync:** wm-course-renderer #91 added 42 CB6 jobs, English only, every `course_title` `""`.
- **Claims:** `claim_video_lessons cloud-devops-interview-prep` claimed 42.
- **Every video names this course or no course (P10-41):** the reused `gh-platform.11` job named GitHub
  Foundations (GH-900) Exam Prep. Renderer #85 set it to `""` and #87 fixed the pin wording. Then
  `rerender_video_lessons` ran (dry run, then `--apply`), and daily run 51257073260 rendered it again.
  `core-ai-risk.07` and `core-exam.08` already had `""` and had been rendered again on 22 Dec.
- **New lessons:** daily run 51287397446 (limit 100) rendered all 42, 42 of 42 succeeded. Each dispatch followed
  the shared-queue rule (no dispatch while a run was waiting).
- **wm-content Video report** (run 51295086136): `cloud-devops-interview-prep`, 45 lessons, 45 keyed, **45 with
  English video**, 18 labs, every lesson has video: **yes**.

## Publish

`set_course_price_and_publish cloud-devops-interview-prep 129 publish`: dry run 51295428991 (price 0 → ₹129,
COMING_SOON → PUBLISHED, launch announcement), then `--apply` in run 51296080616: saved, 1 launch announcement
sent.

## Live checks (logged out, Playwright)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/cloud-devops-interview-prep` (published) | ₹129, 45 video lessons (3 hr 23 min), 18 labs, 10 quizzes (100 questions); scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390, 0 errors |
| A lesson, `/lessons/8611b460…` (lesson 1) | sends a logged-out visitor to Log in, as designed; 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| A lab, `/labs/6ff7abbb…` (first lab) | sends a logged-out visitor to Log in, as designed; 1440 = 1440, 0 errors | 390 = 390, 0 errors |

No free previews are ticked, so a logged-out check can't open a lesson or a lab. Suggested to the owner: tick the
first lesson and the first lab as free previews in Admin, as for the other courses.

![Published, desktop](screenshots/cb6-published-desktop.png)
![Published, iPhone 13](screenshots/cb6-published-iphone13.png)
![Lesson, logged out, iPhone 13](screenshots/cb6-lesson-login-iphone13.png)
