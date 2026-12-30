# Test report: CB48 "GitOps with Argo CD"

Course `gitops-with-argo-cd` (row 48 of curriculum-resume). It was an empty Coming-soon course. Built 25 Dec 2026 in
one session from the brief `docs/briefs/cb48.md`, and written in the session: no API key, at most one subagent at a
time, and no paid Curriculum or `mock` run. It is a hands-on Argo CD course, not an exam course, so it has no mock
pack. The CAPA exam course stays as it is. Live at `/courses/gitops-with-argo-cd`, ₹149.

## What was live before

`course_learner_records` (run 51726323694) showed: Coming soon, ₹0, 0 sections, 0 lessons, 0 enrolments, 0 orders
and 0 progress. There was nothing to replace or retire.

## Research basis

The research was done on 25 Dec 2026 and is recorded in wm-content `generator/inputs/gitops-shared.md` (#154). It
covers:

- **Argo CD:** 3.6.7 is the current release, and 3.7.0-rc1 is out. The upgrade notes from 2.14 → 3.0 through
  3.5 → 3.6 were read. They cover annotation tracking by default, fine-grained `update`/`delete` RBAC, logs RBAC,
  OCI sources and the server-side diff.
- **Argo Rollouts:** 1.11.0.
- **Argo CD Image Updater:** 1.5.1, the `ImageUpdater` CRD.
- **Argo CD Agent:** pre-1.0, so it is taught as an option to watch.

## Content checks

- **Size:**
  - 12 sections, 52 lessons, 24 labs and 12 quizzes (120 questions).
  - 29 lessons are new: 26 shared `gitops.01–.26` lessons and 3 that belong only to this course.
  - 23 lessons are reused from the library (`gitops-argo.*`, `k8s-*`).
- **Labs:**
  - The labs run in a GitHub Codespace with a kind cluster, Argo CD 3.6.7 and the learner's own `gitops-lab` repo.
  - Every guide was run against Argo CD 3.6.7 in a test cluster.
  - Three parts were not run end to end, and were written from the parts that were tested: the full namespace
    restore in lab 11-4, and the cluster rebuild and the GitHub promotion PR in lab 12-1.
- **Validation:**
  - `tools/validate.py` found 0 errors and 0 warnings.
  - `python -m tools.curriculum check` found 0 problems.
  - The unit tests passed (4 skipped).
  - `tools/ingest_answers.py` checked all 65 items.
- **Language and titles:**
  - Everything is in English only.
  - `course_title` is "" in every job, including the reused lessons' jobs.
  - No narration names an exam or the course.

## Reviews

Two independent agent reviews were run, and every finding was fixed (wm-content #158).

**Sections 1–6** found 3 must-fix issues:

- The Image Updater override in lab 05-3 had no effect.
  - The override has to name the kustomize image entry with `manifestTargets.kustomize.name`. Without it, the
    override loses to the `web` entry.
  - Retested live: the override became `web=nginx:1.30.9`, and the Deployment ran that image.
- Pushes were rejected after CI's own commits. The lab now runs `git pull --rebase` first.
- Lesson .01's title named the course.

It also found 6 should-fix issues and some nits. They covered Codespace restart steps, the `kubectl apply` premise,
PreSync wording, Progressing before Degraded, the default polling interval, `type: oci`, and workflow action
versions.

**Sections 7–12** found 2 must-fix issues:

- A Codespace restart lost the sealing key and hand-set state. The backup of the key is now kept, and lab 02-1 has
  a full rebuild recipe.
- The capstone narration named an exam.

It also found 6 should-fix issues: the 09-1 finalizer, the export scope in gitops.26, `SkipDryRunOnMissingResource`,
`oncePer`, the controller rollout status, and quiz 11 Q10.

**Also fixed:** ApplicationSet apps carry the resources finalizer. Lab 11-4 therefore sets
`preserveResourcesOnDeletion: true` before the `argocd` namespace is deleted. This was tested: the finalizers were
removed from the live apps.

## Import

- The wm-content #158 dry run showed what the import would change:
  - 12 sections, 29 new lessons and 23 shared by key.
  - 24 labs, 12 quizzes and 120 questions.
  - 2 free previews: lesson 01 and lab 01-1.
- After the merge, Import to the site (run 51745599972) made the same changes. The course stayed Coming soon.
- **Cover:** the cover already existed, showing the Argo mark with Kubernetes, Git, GitHub, Helm and Actions tiles,
  and was kept.

## Videos

**Rendering:**

- Renderer #138 added 29 English jobs, all with `course_title: ""`, and added the slug to the end of
  `jobs/order.txt`.
- `claim_video_lessons` claimed 29 lessons (run 51746989054).
- Under the queue rule, nothing was dispatched by hand:
  - When the claim finished, a `daily` run was already running (51738251960) and another was pending behind it.
  - The `daily` runs that followed (51749571082 and 51751089026) rendered and published all 29 jobs.
  - The renderer's `state/published.json` lists all 29.

**Reused videos:**

- All 23 reused lessons already had published videos.
- Their jobs have `course_title: ""`, and their narration names no exam or certification.

**Stills (P10-42):**

- Opening (1 s) and end stills of all 23 reused jobs were rendered with the current renderer (`--no-voice`).
- The openings show only the brand and the lesson title. The ends show the brand outro.
- No course name appears.

![Reused lessons' opening and end stills, 1 of 2](screenshots/cb48-reused-stills-1.jpg)
![Reused lessons' opening and end stills, 2 of 2](screenshots/cb48-reused-stills-2.jpg)

## Live checks

### Before publishing (Coming soon)

The course page was checked at desktop 1440 and on an iPhone 13. It returned 200, with no horizontal scroll
(1440 = 1440, 390 = 390) and 0 console errors. It showed "Coming soon", "Notify me", 52 lessons, 24 labs, 12 quizzes
and 20 hr 9 min.

![Course page before publishing, iPhone 13](screenshots/cb48/pre-iphone13-course.jpg)

### After publishing (Playwright, Chromium, logged out, 25 Dec 2026)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | 200; ₹149 "Log in to enroll", no Coming soon, "52 video lessons", 24 labs, 12 quizzes (120 questions); 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 (free preview) | opens logged out, "Free preview", video player (4:00) with chapters and captions; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 (free preview) | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| A paid lesson (02) | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

**Tool icons:** "Tools you'll learn" shows official logos for Kubernetes, Git, Prometheus, GitHub Actions, GitHub
Codespaces, Argo Rollouts, Argo CD, Helm, kind and Kustomize. **Sealed Secrets** and **External Secrets Operator**
show a letter ("S", "E") instead of a logo. This was reported to the parent session, because the icons are set
site-wide (`set_tool_icons`).

The course page also shows a "Practice for CAPA" card. It links to the existing CAPA mock tests, as the course's
"Who this is for" mentions CAPA. That is expected and is not a mock pack built for this course.

![Course page, desktop](screenshots/cb48/post-desktop-course.jpg)
![Course page, iPhone 13](screenshots/cb48/post-iphone13-course.jpg)
![Tools you'll learn, desktop](screenshots/cb48/post-desktop-tools.jpg)
![Lesson 01, logged out, desktop](screenshots/cb48/post-desktop-lesson.jpg)
![Lesson 01, logged out, iPhone 13](screenshots/cb48/post-iphone13-lesson.jpg)
![Lab 01-1, logged out, desktop](screenshots/cb48/post-desktop-lab.jpg)
![Lab 01-1, logged out, iPhone 13](screenshots/cb48/post-iphone13-lab.jpg)

## Publishing

1. `set_course_price_and_publish gitops-with-argo-cd 149 publish` ran first as a dry run (51757035672). It showed:
   price 0.00 → 149 INR, COMING_SOON → PUBLISHED, and the launch announcement.
2. It then ran with `--apply` (51757103575). That saved the change and sent 1 launch announcement.

The price is ₹149 because the course is large (52 lessons, over 50).

## Notes

- **Accepted nits:**
  - The reused CAPA lessons keep their "Exam tips" sections.
  - The YouTube metadata in jobs names the course or CAPA. That text is for uploads, is not in the video, and has
    the same form in every course.
- **Lab videos:** not recorded; the brief does not require them.
