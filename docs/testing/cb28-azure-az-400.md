# CB28: Agentic DevOps Engineer Expert (AZ-401) Exam Prep (test report)

**Course:** `designing-and-implementing-microsoft-devops-solutions`, retitled from the AZ-400 course. The owner decided
on 23 Dec to switch to AZ-401 (CB28-03).

**Where it was built:**
- **Content:** wm-content #68, with the registry in #61.
- **Mock pack:** wm-lms #348.
- **Videos:** renderer #113.

**How it was written:** in-session, with no API key, at most one writing subagent at a time, and no paid
Curriculum or `mock` stage.

## What was built

- **Structure:** 16 sections, 100 lessons, 16 quizzes (160 questions) and 15 labs.
- **New shared Azure DevOps lessons:** 30 (`az-devops.01–.30`), registered in `generator/inputs/azure-shared.md`.
- **Course-only lessons:** 31.
  - `.01` introduces AZ-401 and says plainly that it is in **beta**.
  - `.02` explains that AZ-400 closes on **1 Feb 2027** and what that means.
  - `.26–.29` cover Azure SRE Agent, the Azure Copilot Observability Agent, the Copilot cloud agent hand-off, and
    agent logs and audit.
- **Reused lessons:** 33 from the library (GitHub Actions, GHAS, Copilot, Git, CI/CD, DevSecOps, exam skills), plus
  6 sibling Azure lessons: `az-core.30/.33` from CB30 and `az-admin.18/.27/.29/.43` from CB26.
- **Labs:** 15, built as one Azure DevOps and GitHub project that grows from lab to lab: Boards, Repos policies,
  YAML pipelines, environments and checks, Artifacts, slots and feature flags, Bicep, workload identity
  federation, Key Vault, GHAS, Application Insights, and Copilot cloud agent logs.
- **Mock pack:** `azure-devops-engineer-az-401`, with two practice exams of 50 questions each.
  - Questions per domain: 9 / 6 / 18 / 8 / 9, following the 15–20 / 10–15 / 35–40 / 15–20 / 15–20 % weights.
  - 100 minutes, 70 % to pass.
  - Creates the published certification "Microsoft Certified: Agentic DevOps Engineer Expert (AZ-401)" and links
    the course to it.

## Checks on the content

| Check | Result |
|---|---|
| `tools/ingest_answers.py --check-only` (every lesson, quiz and lab) | all ok |
| `tools/validate.py --renderer .renderer` | 0 errors, 0 warnings |
| `python3 -m tools.curriculum check <slug>` | 0 problems |
| Unit tests (`unittest discover -s tools/tests`) | 108 ran, OK (4 skipped) |
| wm-content CI "Library checks" and the PR import dry run | pass |
| `app.services.mock_import.validate` on the pack | no problems |

### Independent reviews

Two reviewers, neither of them a writer, split the course by sections. Every finding was fixed and re-checked.

**Sections 1–8 (51 items, 18 findings):**
- **Arithmetic:** the study-plan hours didn't add up.
- **Facts brought up to date:**
  - DORA now lists five metrics.
  - `fetchTags: true` is needed for `git log` over tags.
  - The GitHub self-hosted runner charge history now points to the pricing page.
- **Consistency:** the worktree hotfix now follows upstream first, and the rule needs a `pull_request` trigger
  for the required check.
- **Labs:**
  - Lab 04 now has a way through for a learner working alone (the requester can't approve).
  - Lab 05 has a `pipx` fallback.
  - Lab 08 adds `npmAuthenticate` to its step template.
- **Quizzes:** option lengths rebalanced, so the right answer isn't the longest.

**Sections 9–16 (41 items, 22 findings):**
- **Broken lab:** lab 09's feature flag used `Microsoft.Percentage`, which the JavaScript library doesn't have. It
  now uses a small custom filter.
- **Workload identity federation:** now taught with the Microsoft Entra issuer. The Azure DevOps issuer retires on
  1 July 2027.
- **Hotfix in the final review:** now upstream first.
- **Defender for Cloud:** pull request annotations are for IaC findings only.
- **Azure DevOps (GHAzDO):** the GitHub Advanced Security enablement paths are corrected.
- **Quizzes:** about 25 option-length giveaways and some weak distractors fixed.
- **Node:** labs 03, 06, 07, 08, 09 and 14 moved to Node 22 LTS.

**Mock pack (independent accuracy review):**
- **Wrong key:** 1 fixed. The question on stories with no development links now uses External Link Count = 0.
- **Outdated facts:** 4 fixed.
  - Copilot secrets now live under Agents, with the `COPILOT_MCP_` prefix.
  - Workload identity federation uses the Entra issuer.
  - DORA metric names updated.
  - "Azure Copilot" replaces the old name.
- **Ambiguous question:** 1 fixed.
- **Length giveaways:** about 60 fixed.
- **References:** 7 broken or redirected links replaced. Every reference now returns 200 on the right page
  except `github.com/Azure/login`, which this session's proxy blocks; the repository is real.

## Import (CB28-08)

- **Merge import:** wm-content #68 was dry-run on the PR, merged, and imported as Coming soon.
- **Replace:** a manual Import with replace, dry-run first and then applied.
  - Backed up first to `course-backups/designing-and-implementing-microsoft-devops-solutions-20261223T184639Z-cb8598d112f1.json`.
  - Removed 109 old lessons, 9 quizzes and 12 sections, none with videos.
- **`course_learner_records` afterwards:**
  - Status: COMING_SOON.
  - Content: 16 sections, 100 lessons, 16 quizzes, 15 labs.
  - Enrolments: **106**, unchanged (105 manual, 1 free).
  - Orders: no money taken.
  - Progress: one lesson-progress row, on a lesson shared with another course.

## Videos (CB28-09)

- **Jobs:** renderer #113 added 61 jobs, English only with `course_title: ""`. The slug is last in
  `jobs/order.txt`, and `claim_video_lessons` claimed all 61.
- **Daily runs:** dispatched by hand with limit 100 under the queue rule. Each was queued only when no other run
  was pending.
- **Reused lessons (P10-42):** I made stills of the opening and the end of all 39 reused lessons with the current
  renderer (`RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills auto --no-voice`, first and last still).
  - **Title cards:** "WebMagic Informatica", the lesson title and its subtitle. No course name appears.
  - **End cards:** "Thanks for learning with us" with "See you in the next lesson".
  - **Exceptions:** two DevSecOps-course lessons say "Next: …", naming their own course's next topic.
    These are `devsecops-secure-the-pipeline.08` ("Next: Least privilege and role-based access") and
    `.13` ("Next: testing in the pipeline and quality gates"). They are already rendered in their own course and
    name no course, so they are left as they are.
  - **Narration search:** the 39 narrations were searched for
    `this course|GH-\d{3}|AZ-\d{3}|exam prep|next section|Zero to Pro|DevSecOps: Secure|CI/CD with GitHub Actions`.
    Nothing was found.
  - **Old product name:** the reused `gh-copilot.29` still says "Copilot coding agent" on its title card (it is
    the GH-300 course's lesson). The course's own lessons use "Copilot cloud agent (formerly coding agent)".

![Reused lessons, stills 1](screenshots/cb28-reused-stills-1.jpg)
![Reused lessons, stills 2](screenshots/cb28-reused-stills-2.jpg)

**Result:** all 61 new lessons were rendered and published to Blob by 21:41 UTC.
- The daily runs used were 51412997892, 51425412619 and 51435397691, together with other sessions' runs.
- An import dry run then reported **"lessons with a video kept: 100"** of 100.

## Live check (Playwright, Chromium, logged out)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/designing-and-implementing-microsoft-devops-solutions` (Coming soon) | 200. Title "AZ-401 Agentic DevOps Engineer Expert Exam Prep (replaces AZ-400)". Says "beta" and 1 February 2027. Shows 100 lessons. 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| a lesson (`/courses/…/lessons/<id>`), while Coming soon | redirects to `/login`, as it should; 0 errors | same |
| `/mock-tests/azure-devops-engineer-az-401` | 200, 2 exams of 50 questions; 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| `/certifications/azure-devops-engineer-az-401` | 200; 1440 = 1440, 0 errors | 390 = 390, 0 errors |

**After publishing:**

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| course page | 200, ₹149, "Free preview" on lesson 1; 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| lesson 1, a free preview (`/lessons/1abe3120-…`) | 200, plays the 4:54 video, shows "Free preview"; 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| lab 1, a free preview (`/labs/336a6863-…`) | 200; 1440 = 1440, 0 errors | 390 = 390, 0 errors |

![Published course, desktop](screenshots/cb28-published-desktop.png)
![Lesson 1, iPhone 13](screenshots/cb28-lesson-iphone13.png)
![Lab 1, iPhone 13](screenshots/cb28-lab-iphone13.png)

![Course page, desktop](screenshots/cb28-courses-desktop.png)
![Course page, iPhone 13](screenshots/cb28-courses-iphone13.png)
![Practice tests, iPhone 13](screenshots/cb28-mock-tests-iphone13.png)

## Publishing (CB28-12)

Priced by size: 100 lessons is the large band, so ₹149.

- **Dry run:** `set_course_price_and_publish designing-and-implementing-microsoft-devops-solutions 149 publish` showed
  price 8000.00 → 149 INR and status COMING_SOON → PUBLISHED.
- **Applied:** `--apply` (run 51445728683) printed "saved; 0 launch announcement(s) sent".
- **Live:** https://webmagicinformatica.com/courses/designing-and-implementing-microsoft-devops-solutions
