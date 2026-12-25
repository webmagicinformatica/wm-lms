# Test report: CB50 "Platform Engineering and SRE"

Course `platform-engineering-and-sre` (row 50 of curriculum-resume; it was an empty Coming-soon shell). Built 25 Dec
2026 in one session from the brief `docs/briefs/cb50.md`. It was written in the session: no API key, at most one
subagent at a time, and no paid Curriculum or `mock` run. It is not an exam course, so it has no mock pack. Live at
`/courses/platform-engineering-and-sre`, ₹129.

## Research basis

Read on 25 Dec 2026 (details in BLUEPRINT v94): Google's SRE book and workbook (SLOs, error budgets, multi-window
burn-rate alerts, toil, incident response, postmortems), the Sloth, OpenSLO and Pyrra docs, the Backstage docs (new
frontend system, software templates, TechDocs), the 2025 DORA report and DORA's five metrics, the CNCF platform
engineering maturity model and platforms white paper, the Kyverno, Argo CD ApplicationSet, Chaos Mesh, k6 and
kube-prometheus-stack docs, and Kubernetes ValidatingAdmissionPolicy (GA in 1.30).

## Content checks

- **Size:** 12 sections, 46 lessons, 15 labs and 12 quizzes (120 questions).
  - 32 new shared lessons `pe-sre.01–.32` (registry `generator/inputs/pe-sre-shared.md`, course-neutral), and 2
    course-only lessons (start here, capstone).
  - 12 reused library lessons: `cloudnative.15`, `.11`, `core-obs.05`, `.06`, `obs-prometheus.35`, `.36`,
    `core-cicd.05`, `gitops-argo.01`, `.15`, `core-iac.06`, `llmops-running-ai-in-production.22`, `.24`.
  - Labs: all in the learner's own GitHub Codespace on a kind cluster with the podinfo service, no cloud account:
    lab setup (01-1), an SLO document and budget calculator (02-1), Prometheus SLIs (03-1), Sloth burn-rate alerts
    (03-2), k6 and an HPA (04-1), an incident game day (05-1), a blameless postmortem (06-1), Chaos Mesh (06-2), a
    platform discovery charter (07-1), Backstage catalog and TechDocs (08-1), a Backstage golden path template
    (08-2), Kyverno guardrails (09-1), Argo CD ApplicationSet team environments (09-2), DORA metrics in Python
    (10-1) and a capstone review (12-1).
- **Lab commands checked:** podinfo 7.1.0 metrics and its `PODINFO_RANDOM_ERROR` split, Sloth output (15 recording
  rules and 2 alerts, `promtool` "17 rules found"), the burn-rate factors, the kube-prometheus-stack values, the
  Chaos Mesh chart values, the k6 scripts (container) and the review script were run in containers here. kind itself
  cannot run in this sandbox, so cluster steps follow the tools' current docs.
- **Narration and titles:** English only; 636–710 spoken words per new lesson; `course_title` is "" in every new job.
  No logos drawn; products are named plainly.
- **Checks:**
  - `tools/validate.py`: 0 errors and 0 warnings.
  - `python3 -m tools.curriculum check`: 0 problems.
  - wm-content unit tests: OK (108 tests).
  - CI "Library checks" and the Import dry run passed on wm-content #156.

## Independent reviews and fixes

Two separate reviewers each read half the course: sections 1–6 and sections 7–12. Every finding was fixed and
checked again. The main fixes:

- **Labs**
  - 03-2: the page alert keeps firing for a while after errors stop because of the 30m/6h pair; the guide now
    explains both window pairs, and the arithmetic was corrected (0.2 × 6 ÷ 16 ≈ 7.5%). A `rebuild.sh` was added.
  - 04-1: the load test targets `/api/info`, outside the SLI, so the SLO is not burned by the test.
  - 05-1 and 06-1: the injected error rate is about one in three requests (about 11% are 5xx); the budget numbers,
    k6 duration and the 4xx teaching point were corrected.
  - 06-2: the Chaos Mesh Schedule is paused, not deleted, so the experiment records stay; one controller replica and
    no DNS server for a 4-core Codespace; an abort rule on the 1-minute SLI.
  - 09-1: Kyverno policies use per-rule `validate.failureAction`, with an apply-retry note; 09-2: the quota output is
    explained; 10-1: recovery-time wording; 12-1: correct `dora.py` arguments, k6 through a port-forward (the
    Kyverno guardrail rejects `kubectl run` pods without requests), and a Due column in the plan.
  - 07-1 moved after the third lesson of its section, where the ideas it uses are taught.
- **Lessons:** Grafana Cloud's SLO feature named correctly; burn-rate tables described as Sloth's defaults; HNC
  (archived) removed from the multi-tenancy lesson; retry arithmetic and quiz answers fixed; facts said only in the
  narration were added to the reading notes.
- **Quizzes:** distractors lengthened so the right answer is not the longest; quiz 06 Q9 and quiz 12 Q2 rewritten.

## Existing learners

`course_learner_records` (run 51726302095): Coming soon, ₹0, no sections, lessons, enrolments, orders or progress.
Nothing to replace; the import filled the empty course. Before publishing (run 51744180346): still 0 enrolments and
0 progress.

## Import

- wm-content #156 dry run: 12 sections, 34 new lessons, 12 lessons shared by key, 15 labs, 12 quizzes, 120
  questions, 2 free previews.
- After the merge, the import made the same changes (Import to the site, run 51735351524). The course stayed Coming
  soon until it was published.
- Cover: tiles changed to the course's tools (Backstage in the centre; Kubernetes, Prometheus, Grafana, Argo, Helm,
  GitHub) in wm-lms #516, and set with `set_course_images --replace` (run 51738016920).

## Videos

- **Rendering:**
  - Renderer #137 added 34 English jobs (`course_title: ""`) and the slug to the end of `jobs/order.txt`.
  - `claim_video_lessons` claimed 34 lessons (run 51736290088).
  - A `daily` run was already waiting when the lessons were claimed, so none was dispatched then; once nothing was
    running or waiting, one was dispatched by hand with limit 100 (51738251960).
    All 34 succeeded; one job sat on its package-install step for about 2 hours and then finished.
  - After the run, `course_learner_records` (51750968644) showed all 46 of 46 lessons with video.
- **Reused videos:** all 12 already had published videos. `core-cicd.05` and `core-iac.06` still carry a
  `course_title` in their older jobs, but the renderer no longer draws it (the stills below confirm that).
- **Stills (P10-42):** opening and end stills of all 12 reused jobs were rendered with the current renderer
  (`--no-voice`). Title cards show only the brand, the lesson title and the subtitle; end cards say "Thanks for
  learning with us". No course name appears. The two LLMOps end cards say "Next: alerting without noise" and "Next:
  token economics" (their own course's next topic); this is noted, not changed, as in earlier builds.

![Reused lessons' opening and end stills, 1 of 2](screenshots/cb50-reused-stills-1.jpg)
![Reused lessons' opening and end stills, 2 of 2](screenshots/cb50-reused-stills-2.jpg)

## Live checks (Playwright, Chromium, logged out, 25 Dec 2026, after publishing)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹129 "Log in to enroll", no Coming soon, "46 video lessons (3 hr 34 min)", 15 labs, 12 quizzes (120 questions); scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 (free preview) | opens logged out, "Free preview", video player; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 (free preview) | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| A paid lesson | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

- `/courses/platform-engineering-and-sre/opengraph-image` returns the new cover with "46 lessons" and "15 hands-on
  labs".
- **Findings, reported to the parent (site-wide, not changed here):**
  - In "Tools you'll learn", Sloth, k6, Chaos Mesh and Backstage show a letter instead of a logo.
  - The share image says "16 h of video": `opengraph-image.tsx` uses `total_duration_seconds`, which adds lab and
    quiz time to the video time (the course page says 3 hr 34 min of video).
- For a few minutes after publishing, the course page still showed Coming soon (the five-minute public data cache).

![Course page, desktop](screenshots/cb50-course-desktop.jpg)
![Course page, iPhone 13](screenshots/cb50-course-iphone13.jpg)
![Lesson 01, logged out, desktop](screenshots/cb50-lesson-desktop.jpg)
![Lesson 01, logged out, iPhone 13](screenshots/cb50-lesson-iphone13.jpg)
![Lab 01-1, logged out, desktop](screenshots/cb50-lab-desktop.jpg)
![Lab 01-1, logged out, iPhone 13](screenshots/cb50-lab-iphone13.jpg)

## Publishing

`set_course_price_and_publish platform-engineering-and-sre 129 publish` ran first as a dry run (51751215297): price
0.00 → 129 INR, COMING_SOON → PUBLISHED, with the launch announcement. It then ran with `--apply` (51751499578), which
saved the change and sent 1 launch announcement. The price is ₹129 because the course is medium sized (46 lessons,
between about 35 and 50).
