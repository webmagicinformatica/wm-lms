# CB8 GitHub Administration (GH-100) Exam Prep: test report (23 Dec 2026)

**What was built:** the course `github-administration-gh-100-exam-prep` in `wm-content`, plus a mock-test pack.

- **Size:** 15 sections, 79 lessons, 21 labs and 15 quizzes (150 questions).
  - Each new lesson has `lesson.md` notes and an English `video.json`. There is no Hindi narration.
- **Practice exams:** two 60-question exams.
- **Lessons:**
  - 35 reused from the library: `core-exam.*`, `core-security.02/.09`, `gh-admin.01/.02`, `gh-platform.06`,
    `gh-collab.05–.07`, `gh-security.*` and `gh-actions.*`.
  - 25 new shared lessons: `gh-admin.03`–`.23` and `gh-actions.58`–`.61`.
  - 19 lessons belong to this course only.
- **Labs:** 21 labs in a free GitHub organization the learner owns. The practice repositories are public, so the
  security features cost nothing.
  - Steps that need GitHub Enterprise Cloud are marked optional: enterprise policies, SAML, audit log streaming,
    custom organization roles and enterprise teams.
  - Tasks that only exist on GitHub Enterprise Server are shown in lessons, not labs.
- **Exam source:** Microsoft Learn study guide for GH-100, with skills as of July 2026 (page of 30 Nov 2026).
  - The five domain weights are 15–20, 10–15, 25–30, 20–25 and 10–15 %. The exam is 100 minutes and the pass mark
    is 700.
  - Transcribed to `generator/inputs/exam-guides/`.

**Written in the session, not by the Claude API** (owner, 22 Dec: "use Claude Code usage").
- Subagents wrote answers to the generator's dry-run prompts. Each answer went through `ContentRun.check` and
  `save`, the same code the API path uses, so every lesson passes the renderer's `validate-jobs --strict` and the
  style checks.
- No paid run was started. The dry run had estimated the API cost at about US$18.

**PRs:**
- wm-lms: #245 (plan, BLUEPRINT v39), #267 (GH-100 pack and tracker), and this report.
- wm-content: #26 (course).
- wm-course-renderer: #89 (the shared sync PR; GH-100 added 44 jobs).

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer` | **0 errors, 0 warnings** |
| `python3 -m tools.curriculum check github-administration-gh-100-exam-prep` | 0 problems |
| `content --dry-run` after writing | 0 items to write; 60 shared lessons already written are reused |
| Unit tests (`tools/tests`) | 107 OK, 4 skipped |
| Secrets, LMS hostnames, SAS URLs in the new content | none |
| CI on #26 ("Library checks", "Import to the site" dry run) | green |

**The CI run was delayed.** It first failed to start because of the GitHub Actions billing block (Y-41). It was
re-run once the owner made the repositories public.

## Reviews (independent, split by sections)

Four reviewers checked every new lesson, quiz and lab against docs.github.com. Each fixed what it found, re-checked
the item through the generator and logged it. A fifth reviewer checked the mock-test pack.

| Reviewer | Sections | Findings fixed |
|---|---|---|
| A | 3, 4, 5, 8 | 13 |
| B | 7, 9, 13, 14, 15 | 18 |
| C | 10–12 | 7 |
| D | 1, 2, 6 | 20 |
| Mock | both practice exams | 5 duplicates rewritten, 2 explanations fixed, 4 references changed |

**The most serious findings, all fixed:**
- **2FA enforcement:** a lab said that requiring 2FA removes members who don't have it. They stay members but can't
  reach resources until they turn it on; only outside collaborators are removed.
- **Push protection bypass:** a quiz key put bypass reviewers on Global settings. The docs now put them in a custom
  security configuration's **Bypass privileges**. The shared lesson `gh-security.22` had the same mistake; its notes
  are fixed, and its video is a follow-up (CB8-10).
- **Azure private networking:** a lesson said you could practise it in an Enterprise Cloud trial. It needs larger
  runners, which the trial doesn't include.
- **Audit log on Enterprise Server:** several lessons said audit log streaming and the audit log API are Enterprise
  Cloud only. Recent Enterprise Server releases have both.
- **Restoring deleted repositories:** a lesson said only a backup brings back a deleted repository. Enterprise
  owners can restore one for 90 days.
- **Token expiry:** both kinds of personal access token can be set to never expire. Organizations accept
  fine-grained tokens that expire within 366 days by default.
- **App managers** can't install or uninstall apps.
- **Support entitlements:** only enterprise owners can add them.
- **Artifact and log retention:** 1 to 400 days on any plan, not only on Enterprise Cloud.
- **Lab 09-1** expected access errors on public repositories that never appear. It now tests with writes.
- **Lab 07-2** contradicted lab 05-2's admin bypass for pull requests.
- **Quiz answer lengths:** in quizzes 02, 03, 04, 05, 06, 08, 09 and 15 the right answer was too often the longest
  option. Options were rebalanced; no keys changed.

**Product names:** abbreviations in scene titles, bullets and diagram nodes (GHES, GHEC, EMU, ARC, Entra) are
spelled out in full, under the owner's logo rule.

## Import

- **Before:** the course didn't exist on the site, so there were no learner records.
- **Import dry run on #26:** "would create (Coming soon)": 44 new lessons, 35 lessons shared with another course,
  21 labs and 15 quizzes.
- **Import on merge:** the course was created as Coming soon. The live catalogue shows 79 lessons, 21 labs and
  15 quizzes.
- **Renderer sync:** 44 English job files, all with `course_title: ""` and no hostnames. The renderer's
  `no-internal-hosts` check passed, and #89 was merged.
- **Claims:** `claim_video_lessons github-administration-gh-100-exam-prep` claimed 44 lessons.
- **Renders:** the 44 new lessons rendered in `daily` run 51270911287 (44 of 44 succeeded). The live catalogue then
  showed a video duration on all 79 lessons, 6 h 29 min of video in total.

## Every video names no course (P10-41/42/43)

- **The 13 older reused videos:** they were made before the re-render cutoff (22 Dec 17:28 UTC). The P10-43 daily
  runs re-rendered all 13 before publishing; at the end, all 35 reused lessons had videos newer than the cutoff.
- **Reused jobs still name a course:** 29 of the 35 reused lessons' job files still have a non-empty `course_title`
  (GH-200, GH-900, GH-500, Git, DevSecOps or CI/CD). Since renderer #80 the field is never drawn: `src/job.js`
  forces `courseTitle = ""`.
- **Stills of all 35 reused jobs** were made with the current renderer
  (`RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills 2,<end-1> --no-voice`).
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle.
  - End cards say "Thanks for learning with us / See you in the next lesson".
  - No course name appears.
- **Narration search:** a search of the 35 narrations for
  `this course|GH-\d{3}|exam prep|next section|Zero to Pro|DevSecOps: Secure|CI/CD with GitHub Actions` found
  nothing.

![Reused lessons, stills 1](screenshots/cb8-reused-stills-1.jpg)
![Reused lessons, stills 2](screenshots/cb8-reused-stills-2.jpg)

## Mock-test pack

**What it contains:** `github-administration-gh-100.json`.
- Two exams of 60 questions each.
  - Domain counts are 11 / 8 / 18 / 15 / 8, following the official weights.
  - There are 9 and 7 multiple-answer questions.
- The time limit is 100 minutes.
- It creates the certification **GitHub Administration** (`github-administration-gh-100`) and links the course.

**How it was checked and imported:**
- `app.services.mock_import.validate`: no errors.
- `import_mock_tests`:
  - "NEW certification GitHub Administration (github-administration-gh-100), published".
  - It linked the course.
  - It added Practice Exam 1 and 2, 60 questions each.
- **Pass mark:** the pack had no `pass_percent`, so the site showed the default 72%. GH-100 passes at 700 of 1000,
  so this PR sets `pass_percent: 70`, as the Azure packs do. `import_mock_tests` runs again after this PR deploys.

## Live check (Playwright, Chromium, logged out)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/github-administration-gh-100-exam-prep` (Coming soon) | 200, "Practice for GH-100" card, 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| a lesson (`/courses/…/lessons/<id>`) | redirects to `/login`, as it should; 0 errors | same |
| a lab (`/courses/…/labs/<id>`) | redirects to `/login`, as it should; 0 errors | same |
| `/mock-tests/github-administration-gh-100` | 200, 2 exams, 120 questions, 100 min; 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| `/certifications/github-administration-gh-100` | 200, course and practice tests listed; 1440 = 1440, 0 errors | 390 = 390, 0 errors |

**Lesson and lab pages weren't seen from inside.** There's no learner test login, and no free-preview lesson or lab
is ticked (the same as CB1 and CB2).

![Course, desktop](screenshots/cb8-course-desktop.png)
![Course, iPhone 13](screenshots/cb8-course-iphone13.png)
![Pack page, iPhone 13](screenshots/cb8-pack-iphone13.png)
![Certification, desktop](screenshots/cb8-cert-desktop.png)

## Published (23 Dec)

- **Price:** ₹149, by size (79 lessons, above 50), as the owner authorised.
- **Publish:** `set_course_price_and_publish github-administration-gh-100-exam-prep 149 publish`.
  - Dry run 51281119222: price 0.00 → 149 INR, COMING_SOON → PUBLISHED, launch announcement.
  - `--apply` run 51281206200: "saved; 1 launch announcement(s) sent".
- **Live check after the 5-minute public cache (08:05 UTC):**
  - The course page shows ₹149 and "Log in to enroll", with no "Coming soon".
  - The certification page shows ₹149.
  - On desktop 1440×900 and iPhone 13, scrollWidth equals clientWidth, with 0 console errors.
  - Logged out, a lesson and a lab still redirect to `/login`.

![Published, desktop](screenshots/cb8-published-desktop.png)
![Published, iPhone 13](screenshots/cb8-published-iphone13.png)

## Open notes

- **CB8-10:** the `gh-security.22` video still says push protection bypass reviewers live on Global settings. The
  notes are fixed. Re-render it with the next batch of shared-lesson fixes.
- **Reviewer notes left open:**
  - The 403 message "Resource not accessible by personal access token" in lab 03-2 matches GitHub's real wording but
    isn't on a docs page.
  - The REST docs give the scope for `orgs/<org>/installations` as `admin:read`. The lab 09-2 fallback uses
    `admin:org`, untested.
  - `./run.sh --jitconfig`, and the Default runner group blocking public repositories until "Allow public
    repositories" is ticked, rest on product knowledge; the fetched docs don't show them.
  - The audit log event name an organization ruleset produces isn't documented, so lab 06-1 says it "may" show no
    repository.
- **Free previews:** none are ticked. Suggested to the owner: lesson 1 and lab 01-1.
