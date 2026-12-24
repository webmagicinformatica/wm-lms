# CB32: KCNA: Kubernetes and Cloud Native Associate Exam Prep (test report)

**Course:** `kcna-exam-prep`. It filled an empty Coming-soon shell: `course_learner_records` (run 51433561015) showed
0 enrolments, 0 orders and 0 progress, so nothing was replaced.

**Where it was built:**
- **Content:** wm-content #79, with the shared-lesson registry in #70.
- **Plan and cover:** wm-lms #360.
- **Mock pack:** wm-lms #368.
- **Videos:** renderer #120.

**How it was written:** in-session, with no API key, at most one subagent at a time, and no paid Curriculum or
`mock` stage.

## What was built

- **Curriculum followed:** the KCNA curriculum in force since 24 November 2025, read from the CNCF curriculum
  repository and the Linux Foundation pages on 23 Dec 2026 and transcribed to wm-content
  `generator/inputs/exam-guides/kcna-exam-prep.md`. It has four domains:
  - Kubernetes Fundamentals 44%
  - Container Orchestration 28%
  - Cloud Native Application Delivery 16%
  - Cloud Native Architecture 12% (observability moved here)
- **Structure:** 14 sections, 75 lessons, 14 quizzes (140 questions) and 8 labs.
- **New lessons:** 20.
  - Shared: `cloudnative.01–.15` and `core-containers.07`, registered in `generator/inputs/k8s-shared.md`.
  - Course-only, 4:
    - `kcna-exam-prep.01`, the exam and its four domains
    - `.02–.04`, rapid reviews of the domains
- **Reused lessons:** 55, as written. They come from:
  - CB31: `k8s-core.*`, `core-containers.01/.02`
  - CB34: `k8s-dev.13/.17`
  - CB35: `k8s-security.*`
  - the library: `core-exam.*`, `core-containers.03`, `core-obs.*`, `obs-prometheus.01`, `gitops-argo.01`,
    `core-security.10`
- **Labs:** 8 short labs on one kind cluster (`kcna`), using kind v0.33.0, kubectl v1.38.0 and Helm v4.3.3 in a
  Codespace:
  - architecture tour
  - Deployments, Jobs and DaemonSets
  - configuration, probes and scheduling
  - Services, DNS and NetworkPolicy
  - RBAC and Pod Security Admission
  - PersistentVolumeClaims
  - fixing broken workloads
  - Helm and Kustomize
- **Mock pack:** `kubernetes-kcna`, with two practice exams of 60 questions each (26/17/10/7 questions per
  domain), 90 minutes and 75% to pass. It creates the certification and links the course to it.
- **Cover:** made in the house style (`docs/design/course-images/render.js`): a Kubernetes centre mark, with Helm,
  Argo, Prometheus, OpenTelemetry, containerd and Podman tiles. Uploaded by `set_course_images` (run 51441844597).

## Checks on the content

| Check | Result |
|---|---|
| `tools/ingest_answers.py` (every lesson, quiz and lab, plus the mock parts) | all ok |
| `tools/validate.py --renderer` | 0 errors, 0 warnings |
| `python3 -m tools.curriculum check kcna-exam-prep` | 0 problems |
| Unit tests (`unittest discover -s tools/tests`) | 108 ran, OK (4 skipped) |
| wm-content CI "Library checks" and the PR import dry run | pass |
| `app.services.mock_import.validate` on the pack | no problems |

### Independent reviews

Every finding below was fixed and re-checked. Each review was done by an agent that wrote none of the material it
checked.

**Lessons, review A (sections 1–7; 24 findings, 3 MUST):**
- the domain-weight change was missing from the exam lesson
- the date bound service account tokens became the default
- the namespace in the Argo CD example
- smaller wording fixes

**Lessons, review B (sections 8–14; 11 findings):**
- OpenTelemetry is shown as graduated (since May 2026, checked on cncf.io) in four lessons.
- Continuous delivery and continuous deployment are kept apart.
- A Pushgateway note was added.

**Labs (1 MUST, 11 SHOULD):**
- a `grep` cut off the Role's verbs
- waits added before status reads
- a fallback when the cluster doesn't come back after a Codespace stop
- busybox `nslookup` AAAA note and 30-second delete note
- `helm version --short`
- `kubectl rollout status` before reading Deployments
- the NodePort fallback uses the node IP

**The labs could not be executed in the writing sandbox.** That sandbox uses cgroup v1, and kind's kubelet refuses
to start there even with `failCgroupV1: false`. Codespaces use cgroup v2. The reviewer therefore checked every
command, YAML block and expected output line by line, against kubernetes.io, kind, Helm, the podinfo chart and
CB31's guides, which use the same tools.

**Quizzes (3 MUST, 41 SHOULD):**
- an explanation that pointed at the wrong option
- an imprecise fraction
- a distractor that was also defensible
- 41 questions where the right option was the longest, rebalanced

The same pass corrected the lesson table in `cloudnative.12`: Kyverno is graduated (March 2026), and Cloud Native
Buildpacks is incubating. It also fixed the KCSA name and the patch-window wording.

**Mock pack (2 MUST, 13 SHOULD):**
- A probes question had two right answers; it was rewritten.
- The kube-proxy explanation no longer offers IPVS (deprecated since v1.35).
- Five questions repeated a topic across the two exams; they were replaced or narrowed.
- Seven references were corrected.
- Two questions were retagged to the right domain.
- Eight github.com reference links are blocked by the writing sandbox's proxy. They were kept, and the pack's report
  says so.

## Import (CB32-06)

wm-content #79 was dry-run on the PR, merged, and imported on main (Import run 51466170801).

Result: `kcna-exam-prep` updated, with:
- 14 new sections
- 20 new lessons and 55 shared with another course (by key)
- 8 labs
- 14 quizzes (140 questions)
- 2 free previews

## Videos (CB32-07, CB32-08)

- **Jobs:** the renderer sync (run 51466334911) opened renderer #120 with 20 English jobs.
  - Every job has `course_title: ""`.
  - `kcna-exam-prep` was appended to `jobs/order.txt` after `cka-exam-prep`.
  - The 55 reused lessons already had their videos.
- **Claim:** after #120 merged, `claim_video_lessons kcna-exam-prep` (run 51467150269) claimed 20 lessons.
- **Daily runs:** `daily` was dispatched by hand under the queue rule, only when no run was pending.
- **Reused lessons (P10-42):** I made stills of all 55 reused lessons with the current renderer
  (`RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills auto --no-voice`, with `course_title` blanked as the
  sync does). The sheets show each lesson's first and last still.
  - **Title cards:** "WebMagic Informatica", the lesson title and its subtitle.
  - **End cards:** "Thanks for learning with us" and "See you in the next lesson".
  - **No course name** appears on any card.
  - **Narration and scene search:** every narration and scene plan was searched for
    `this course|in the course|exam prep|Zero to Pro|CKA|CKAD|CKS|KCNA|next section|DevSecOps: Secure|Next:`.
    Nothing was found.

![Reused lessons, stills 1](screenshots/cb32-reused-stills-1.jpg)
![Reused lessons, stills 2](screenshots/cb32-reused-stills-2.jpg)
![Reused lessons, stills 3](screenshots/cb32-reused-stills-3.jpg)
![Reused lessons, stills 4](screenshots/cb32-reused-stills-4.jpg)

## Live check (Playwright, Chromium, logged out)

**While Coming soon (24 Dec, 00:0x UTC):**

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/kcna-exam-prep` | 200. Title "KCNA Exam Prep: Kubernetes and Cloud Native Associate Course". Shows "Coming soon" and the four-domain description. 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| `/mock-tests/kubernetes-kcna` | 200. Shows 2 exams, 120 questions, 90 min, 75%, and the four domains with weights. 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| `/certifications/kubernetes-kcna` | 200. Shows the exam facts (90 minutes, about 60 questions, USD 250 with a retake, PSI). 1440 = 1440, 0 errors | 390 = 390, 0 errors |

![Course page, desktop](screenshots/cb32-course-desktop.jpg)
![Course page, iPhone 13](screenshots/cb32-course-iphone13.jpg)
![Practice tests, iPhone 13](screenshots/cb32-mock-iphone13.jpg)
![Certification, desktop](screenshots/cb32-cert-desktop.jpg)

**After publishing (24 Dec, about 00:45 UTC):**

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| course page | 200. "Buy just this course ₹149". "Free preview" on lesson 1. 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| lesson 1, a free preview (`/lessons/9ce31def-…`) | 200. The 4:51 video player and "Free preview". 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| lab 1, a free preview (`/labs/18171799-…`, "Create a kind cluster and tour the control plane") | 200. Shows "Free preview" and the full guide. 1440 = 1440, 0 errors | 390 = 390, 0 errors |

![Published course, desktop](screenshots/cb32-pub-course-desktop.jpg)
![Lesson 1, iPhone 13](screenshots/cb32-pub-lesson-iphone13.jpg)
![Lab 1, iPhone 13](screenshots/cb32-pub-lab-iphone13.jpg)

## Videos: result

- **Rendered:** `daily` run 51468950022, dispatched by hand under the queue rule, rendered all 20 KCNA jobs
  (20/20 video jobs succeeded).
- **Confirmed:** an import dry run (wm-content run 51474531036) then reported **"lessons with a video kept: 75"**
  of 75.

## Publishing (CB32-12)

Priced by size: 75 lessons is the large band (over ~50), so ₹149.

- **Dry run:** `set_course_price_and_publish kcna-exam-prep 149 publish` (run 51474675457) showed price
  0.00 → 149 INR, status COMING_SOON → PUBLISHED, and a launch announcement.
- **Applied:** `--apply` (run 51474812980) printed "saved; 1 launch announcement(s) sent".
- **Live:** https://webmagicinformatica.com/courses/kcna-exam-prep
