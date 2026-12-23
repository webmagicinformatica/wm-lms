# CB14 test report: LLMOps: Running AI in Production

Course `llmops-running-ai-in-production`, row 12 of `curriculum-resume.md`. Plan: BLUEPRINT v50. Tracker: CB14-xx.
Written in a Claude Code session with subagents (owner, 22 Dec: no API key), 23 Dec 2026.

## What was built

- **Before:** the live course was a Coming-soon shell with no sections. The import dry run showed only additions
  (10 new sections), so nothing was replaced and no learner records were in the way.
- **Size:** 10 sections, 46 lessons (about 3 h 32 min of video), 13 labs, 10 quizzes (100 questions).
  - 11 reused library lessons: `core-ai.03/.08/.12`, `core-obs.01/.04/.05/.06`, `core-ai-risk.02/.04`,
    `core-security.06`, `core-cicd.05`.
  - 35 course-only lessons, written in the generator's formats and saved with `tools/ingest_answers.py` through the
    generator's own checks (renderer `validate-jobs --strict`, style, quiz and lab checks). The free dry run had
    58 items; the API would have cost about US$13.68, but it was not used.
- **Labs:** the learner's own `llmops-lab` repository in a 4-core GitHub Codespace, with small open models
  (`qwen2.5:1.5b`, `qwen2.5:0.5b`) in Ollama. No API key, no credit card, no cloud account.

## Tests

| Check | Result |
|---|---|
| `tools/validate.py --renderer` | 0 errors, 0 warnings |
| `python3 -m tools.curriculum check llmops-running-ai-in-production` | 0 problems |
| wm-content unit tests | 107 run, OK (4 skipped) |
| Labs run end to end | 11 of 13 run in a test copy of the learner's repository, one commit per lab, against a real Ollama in Docker (promptfoo 0.128.0, Jaeger 2.23.0, Prometheus v3.17.0, promtool, actionlint) |
| Lab 10-1 (kind) | kind can't start in the sandbox (cgroup v1). Manifests checked with kubeconform (8 of 8 valid), the Dockerfile image built and run against Ollama, the `kubectl patch` path checked with `--local` |
| Lab 05-2 and 10-2 GitHub steps | Workflow validated with actionlint; action tags `checkout`, `setup-python`, `setup-node` and `upload-artifact` `@v6` confirmed to exist; not run on github.com |
| Import dry run on wm-content #35 | 10 sections new, 35 lessons new, 11 shared by key, 13 labs, 10 quizzes; nothing replaced |
| Import on merge | run 51284680888, success |

## Independent reviews

Two reviewer agents, neither of which wrote the content, split the course by sections. Every finding was fixed and
re-saved through the checks.

- **Sections 1–5:**
  - Lessons 9, 11, 12, 14 and 17 contradicted the labs (cache TTL, model config, triage counter, eval file path,
    CI gate exit code).
  - The workflow's actions were on Node 20 tags and moved to `@v6`.
  - Eight quiz options gave the answer away by being the longest.
  - Lesson 6 used "SLO" before SLOs are taught.
- **Sections 6–10:**
  - The attack eval file had unquoted YAML questions with commas, which promptfoo would have cut short.
  - Lab 09-1 showed a wrong metric count.
  - Lesson 35 and quiz 10 used a blocker rule that contradicted the worked example.
  - Lab 10-1 set its `change-cause` annotation in the wrong order.
  - Lesson 27's budget code didn't match the lab.
  - Lesson 19 described a traffic pattern that can't happen.
  - Eight quiz options gave the answer away.
  - One unverified claim about GKE Inference Gateway was removed.
- **Fixed by the session after both reviews:**
  - Fallback answers are no longer cached under the primary model's key (labs 03-1 to 09-1).
  - Lab 05-1's eval questions are quoted.
  - The Ollama image is pinned in labs 01-1 and 05-2.
- **Left as is:** none of substance. Ollama is described as "perfect for learning" in one line, which is mild and
  was kept.

## Videos (P10-41/42)

- **New jobs:** renderer #97 added 35 jobs, all with `course_title: ""`. 35 lessons were claimed (run 51285853859)
  and rendered by `daily` runs 51305812887 and 51333447520. After that, `claim_video_lessons` claimed 0 (run
  51347581536), so all 46 lessons have their video.
- **Reused jobs:**
  - 9 have `course_title: ""`.
  - `core-ai-risk.04` and `core-cicd.05` still carry another course's title. The renderer never draws
    `course_title` (`src/job.js`).
  - All 11 videos were published after the P10-43 cutoff (22 Dec 17:28Z).
  - Their narration names no course (checked).
- **Stills:** opening (2 s) and end (last second) stills of all 11 reused jobs were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills 2,<end> --no-voice`. None shows a course name.

![Reused lessons, stills 1](screenshots/cb14-reused-stills-1.jpg)
![Reused lessons, stills 2](screenshots/cb14-reused-stills-2.jpg)

## Live check (Playwright, Chromium, logged out, before publishing)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/llmops-running-ai-in-production` | Coming soon, curriculum with the new lesson titles, scrollWidth 1440 = clientWidth, 0 console errors | 390 = 390, 0 errors |

A Coming-soon page links no lessons or labs. Those are checked after publishing, below.

![Course, desktop](screenshots/cb14-course-desktop.png)
![Course, iPhone 13](screenshots/cb14-course-iphone13.png)

## Publishing

- **Price:** ₹129 (46 lessons, the medium band; owner-authorised in the brief).
- **Dry run** (`set_course_price_and_publish llmops-running-ai-in-production 129 publish`, run 51348103230):
  price 0.00 → 129 INR, COMING_SOON → PUBLISHED, launch announcement (waitlist email and push).
- **`--apply`:** run 51431617314, started by the parent session while this session's run waited on a permission
  prompt. Its log, checked here, reads "price 0.00 -> 129 INR; status COMING_SOON -> PUBLISHED … saved; 1 launch
  announcement(s) sent".
- **Live check after publishing** (Playwright, logged out):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹129, "Log in to enroll", no "Coming soon", 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| A lesson (`…/lessons/c414e7f4-…`) | loads, 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| A lab (`…/labs/8a67cb19-…`) | loads, 1440 = 1440, 0 errors | 390 = 390, 0 errors |

![Published, desktop](screenshots/cb14-published-desktop.png)
![Published, iPhone 13](screenshots/cb14-published-iphone13.png)
![Lesson, iPhone 13](screenshots/cb14-lesson-iphone13.png)
![Lab, iPhone 13](screenshots/cb14-lab-iphone13.png)
