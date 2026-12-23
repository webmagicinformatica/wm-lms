# CB31 Kubernetes: Zero to Pro: test report (23 Dec 2026)

**What was built:** the course `kubernetes-for-beginners` in `wm-content`. Its content was replaced with a hands-on
path from containers to production on Kubernetes v1.38 (current since 16 Dec 2026). There is no mock pack.

- **Size:** 10 sections, 45 lessons, 18 labs and 10 quizzes (100 questions).
  - Each new lesson has `lesson.md` notes and an English `video.json`. There is no Hindi narration.
- **Lessons:**
  - 36 new shared lessons, `k8s-core.01`–`.34`, plus `core-containers.01`–`.02`. They are written course-neutral and
    registered in `generator/inputs/k8s-shared.md`, so CKA, CKAD, KCNA and CKS reuse them.
  - 2 lessons belong to this course only: `kubernetes-for-beginners.01` (start here) and `.02` (production readiness
    checklist and where to go next).
  - 7 are reused from the library: `core-containers.03`, `core-cicd.05`, `gitops-argo.01` and `k8s-security.01`/`.03`,
    plus CB35's `k8s-security.06` (NetworkPolicy) and `.23` (securityContext).
- **Labs:** 18 labs build one app, Tasklist (Flask API, nginx web, Redis, later Postgres), on the learner's own
  three-node kind cluster in a GitHub Codespace, from `docker build` to a Helm-packaged, hardened production release.
  Each lab has a cost note and clean-up; the Codespace stays within the free monthly allowance.
- **Current to December 2026:**
  - **Kubernetes:** v1.38 (version skew, native sidecars, in-place resize, the kuberc file); kube-proxy nftables and
    the deprecated ipvs mode.
  - **Networking:** Gateway API v1.6 with Envoy Gateway v1.10, and what replaced Ingress NGINX (retired March 2026).
  - **Tools and images:** Helm 4 (OCI charts), metrics-server v0.9.2, postgres:18 and redis:8.12.

**Written in the session, not by the Claude API.** There was no API key, and at most one subagent ran at a time.
Everything was saved with `tools/ingest_answers.py`, which uses the same `check` and `save` code as the API path. No
paid Curriculum or `mock` run.

**Lab commands were run before they were written down:**
- **API server:** every manifest passed a server dry run against a local v1.38 API server with the Gateway API
  v1.6.2 CRDs. Pod Security `restricted` was enforced where the labs enforce it.
- **Images:** the app and database images ran under Docker with a read-only root, as the hardened Pods do.
- **Helm:** the chart was installed with Helm 4.3.3.
- kind itself can't start in this sandbox, because nested runc fails.

**PRs:**
- wm-content #76: content, merged.
- wm-lms #371: plan v73, tracker, cover. This report is in a later PR.
- wm-course-renderer #117: 38 jobs.

## Learner records and the replace

- **Before** (`course_learner_records`, run 51433571181):
  - Coming soon, ₹250, 32 old lessons.
  - 173 active enrolments (172 manual, 1 free) and one ₹0 order.
  - No lesson, lab or quiz progress, bookmarks, notes or ratings.
- **Decision** (brief rule, BLUEPRINT "Decisions agreed"): replace the old lessons on the safe import path, backup
  first. Everyone enrolled keeps access.
- **Replace dry run, then import** (run 51451838981):
  - The current structure (16 sections) was backed up to Blob first.
  - Removed: 32 old lessons, 6 old sections and 1 old quiz.
  - Kept: the 7 lessons that already had a video.
- **After** (run 51451973532): 10 sections, 45 lessons, 10 quizzes and 18 labs. **Enrolments are still 173** (172
  manual, 1 free), and there is no learner progress.

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer ../wm-course-renderer` | **0 errors, 0 warnings** |
| `python3 -m tools.curriculum check kubernetes-for-beginners` | **0 problems** |
| `python3 -m unittest discover -s tools/tests -t .` | **OK** (4 skipped) |
| PR #76 "Library checks" and "Import to the site" (dry run) | **pass**; would add 10 sections, 38 new lessons, 7 shared by key, 18 labs, 10 quizzes |

## Independent reviews

1. **Sections 1–5** (lessons, labs 01-1 to 05-3, quizzes 01–05). The reviewer dry-ran all 37 manifests on the v1.38
   API server and re-ran the lab steps in Docker. **2 blockers**, 5 should-fix and 10 nits, all fixed:
   - **Blocker, lab 03-1:** the sidecar (root) created the shared log file first, so every `/api` call from the
     non-root API failed with 500. The sidecar now waits for the file with `tail -F`.
   - **Blocker, lab 04-1:** after `rollout undo` the "no drift" check could never pass, because the Deployment's own
     labels stay at the broken version. The step now re-applies the file and explains why.
   - **Should-fix:**
     - the `redis-cli` "blocked" tests hung for about 2 minutes, and now take `-t 3`;
     - a `git rm` of an uncommitted folder failed;
     - "no FAIL lines" during rollouts was promised without a `preStop` pause;
     - the quiz 05 Q5 explanation was wrong;
     - the opening lesson's narrated quiz mixed up a crashed container and a failed machine.
   - **Nits:** busybox DNS tests now use full names; old image tags (nginx 1.27, busybox 1.36, alpine 3.20); the
     Gateway status wording; the restartPolicy override; the StatefulSet `maxUnavailable` status; and others.
2. **Sections 6–10** (lessons, labs 06-1 to 10-2, quizzes 06–10). The reviewer checked continuity from lab to lab
   and dry-ran every hardened manifest and the rendered chart under enforced `restricted` (no warnings).
   **2 blockers**, 6 should-fix and 13 nits, all fixed:
   - **Blocker, lab 10-2:** a base64 database password can contain `/` and break `DATABASE_URL` (about 1 in 3
     installs). The lab now uses `openssl rand -hex 16`, and lab 06-2 warns against such characters.
   - **Blocker, lab 07-1:** `kubectl describe pod pod/<name>` is rejected. It is now `kubectl describe <pod/name>`.
   - **Should-fix:**
     - the topology spread now has `matchLabelKeys: [pod-template-hash]`, so old Pods don't skew a rollout;
     - finished CronJob Pods are removed before Pod Security is enforced, so no warnings appear;
     - lab 10-2 waits for the HPA to reach three Pods;
     - preempted Pods are deleted, not sent back to Pending;
     - `kubectl drain` doesn't evict one Pod at a time;
     - there are five Kubernetes certifications (KCSA was missing).
   - **Nits:**
     - `--interactive=false` on the remaining deletes;
     - Tasklist spelling;
     - a pinned metrics-server URL;
     - the Deprecated API Migration Guide is now in the notes;
     - the notes now carry every fact the narration adds;
     - and others.
3. **Notes from other course builds:**
   - **CB33:** busybox DNS short names and the EndpointSlice wording were fixed. "Stable in v1.38" stays, because
     this course teaches v1.38.
   - **Parent:** the ipvs deprecation version (v1.35), `etcdctl snapshot`, `--cpu-percent` and amd64-only images were
     checked: none of these problems appear in this course.
4. **Narration and pronunciation:** 28 lessons had `say` overrides that bypass `pronounce.json`. All were
   redundant, so they were removed, and the renderer's rules now apply.

## Renders

- **Renderer PR #117:**
  - 38 jobs, all `course_title: ""`.
  - `kubernetes-for-beginners` appended to `jobs/order.txt`, after `cks-exam-prep`.
  - CI passed: no-internal-hosts, job-files and the sample render.
- **`claim_video_lessons kubernetes-for-beginners`** (run 51454667476): 38 lessons claimed.
- **`daily` runs:** one run dispatched by hand (limit 100), queued behind a running one with nothing else waiting.
  Together with the queued runs, it rendered all 38 jobs by 23:08 UTC.
- **`course_learner_records`** (run 51463378305): **lesson videos 45/45**, enrolments still 173.

## Every video names no course (P10-41/42)

- **Jobs:** the 38 new jobs have `course_title: ""`. So do the CB35 jobs for `k8s-security.06` and `.23`, which are
  queued under `cks-exam-prep`.
- **Old course titles in reused jobs:** the reused `core-containers.03`, `k8s-security.01`, `k8s-security.03` and
  `core-cicd.05` jobs still carry their first course's title in the job file. The renderer ignores the field, and
  their videos were published after the 22 Dec 17:28 cutoff (22 Dec 20:44 and 23:12 UTC).
- **Stills of the start and end of all 7 reused lessons**, made with the current renderer (`--stills auto
  --no-voice`):
  - Title cards show only "WebMagic Informatica", the lesson title and subtitle.
  - End cards say "Thanks for learning with us".
  - No course name appears.
- **Spoken outros:** every reused lesson's last line is a self-contained "Try it" with no next topic.

![Reused lessons, stills 1](screenshots/cb31-reused-stills-1.jpg)
![Reused lessons, stills 2](screenshots/cb31-reused-stills-2.jpg)

## Cover

`node docs/design/course-images/render.js kubernetes-for-beginners` (house style):
- **Centre:** Kubernetes.
- **Tiles:** Docker, Helm, Envoy, PostgreSQL, Redis and Prometheus. The Redis, PostgreSQL and Envoy icons are new
  Simple Icons (CC0).

`set_course_images kubernetes-for-beginners` (run 51455820731) uploaded it after #371 deployed.

## Live check before publishing (Playwright, Chromium, logged out, 23 Dec 22:5x UTC)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/kubernetes-for-beginners` | 200, "Coming soon", "45 lessons", new cover and tool badges; 1440 = 1440, 0 console errors | 390 = 390, 0 errors |

## Publish

`set_course_price_and_publish kubernetes-for-beginners 129 publish` (45 lessons, so the ~35–50 band):
- dry run (run 51463447341), then `--apply` (run 51463575626);
- ₹250 → ₹129, Coming soon → Published;
- 0 launch announcements: nobody had joined the waitlist.

## Live check after publishing (Playwright, Chromium, logged out, 23 Dec 23:4x UTC)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/kubernetes-for-beginners` | 200, ₹129, "45 video lessons (3 hr 36 min)", "Log in to enroll"; 1440 = 1440, 0 console errors | 390 = 390, 0 errors |
| lesson 1 (free preview, 4:28 video) | 200; plays logged out (4 s played, captions track loaded, no media error); 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| a lab (Troubleshooting drill) | 200; logged out it shows the login page, because labs are for enrolled learners; 1440 = 1440, 0 errors | 390 = 390, 0 errors |

The course page served the cached Coming-soon version for up to 5 minutes after publishing (the public data cache),
then showed the published one.

![Course, desktop](screenshots/cb31-course-desktop.jpg)
![Course, iPhone 13](screenshots/cb31-course-iphone13.jpg)
![Lesson 1, desktop](screenshots/cb31-lesson-desktop.jpg)
![Lesson 1, iPhone 13](screenshots/cb31-lesson-iphone13.jpg)

## Not tested

- **Labs as a learner:** a lab page wasn't opened logged in, because this check runs without an account. The
  lab guides render through the same lab page as every other course.

- The labs were not run end to end on a real kind cluster: kind can't start in this sandbox. Every manifest, chart
  and command was checked as described above, and two reviewers read every lab line by line.
- No Hindi narration (English only, by the brief).
