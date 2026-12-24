# CB35: CKS: Certified Kubernetes Security Specialist Exam Prep

Course `cks-exam-prep`, built in one session (wave 7, alongside CB31–CB34). Plan: BLUEPRINT "Course build: CKS"
(v72). Tracker: CB35-00 … CB35-12. Content: wm-content #69 (shared registry) and #77 (course). LMS: #365 (mock
pack, cover, plan). Renderer: #116 (41 jobs).

## What is live before the build

`course_learner_records cks-exam-prep` (run 51433569213): Coming soon, ₹0, no sections, lessons, quizzes or labs;
0 enrolments, 0 orders, 0 progress rows or bookmarks. Nothing to protect, so nothing was backed up or replaced.

## Research

- CNCF curriculum `cncf/curriculum` `cks/README.md` (changed 11 Dec 2026), Kubernetes v1.37: Cluster Setup 15%,
  Cluster Hardening 15%, System Hardening 10%, Minimize Microservice Vulnerabilities 20%, Supply Chain Security 20%,
  Monitoring, Logging and Runtime Security 20%.
- Linux Foundation exam pages: 15–20 hands-on tasks, 2 hours, pass 67%, an active CKA first, two attempts and two
  simulator sessions, PSI Bridge remote desktop, allowed docs (Kubernetes, Falco, etcd, bom, Cilium, Istio, NGINX
  Ingress Controller).
- Transcribed to wm-content `generator/inputs/exam-guides/cks-exam-prep.md`. ingress-nginx was retired in March 2026,
  so the ingress lesson and lab use Cilium's built-in ingress and name Gateway API.

## Content

| Part | Count | Notes |
|---|---|---|
| Sections | 11 | Six domains, start here and exam readiness |
| Lessons | 51 | 36 new shared `k8s-security.05–.40`, 5 course-only `cks-exam-prep.01–.05`, 10 reused |
| Labs | 17 | One free practice cluster: kubeadm v1.36, containerd 2.x, Cilium, two Multipass VMs; upgrade to v1.37; 60-minute mini exam |
| Quizzes | 11 | 110 questions |
| Mock pack | 2 × 40 | `kubernetes-cks`, 120 min, 67% pass mark, weighted 6/6/4/8/8/8 |

- Reused: `core-exam.05/.07/.08`, `core-security.10`, `devsecops-secure-the-pipeline.19/.25`, `k8s-security.01–.04`.
- Shared registry `generator/inputs/k8s-shared.md` (wm-content #69). CKA (CB33) reuses `k8s-security.06/.14/.15/.17`.
- Everything was written in the session (no API key, no paid workflow, no `mock` stage) and saved through
  `tools/ingest_answers.py`, which runs the generator's own checks and the renderer's `validate-jobs --strict`.
  English narration only. Exam-tagged lessons have **Exam tips**.

## Checks

- `python3 tools/validate.py --renderer …`: 0 errors, 0 warnings.
- `python3 -m tools.curriculum check cks-exam-prep`: 0 problems.
- `python3 -m unittest discover -s tools/tests -t .`: 108 tests OK (4 skipped).
- Mock pack: the LMS validator (`mock_import.validate`) passes; at most 2 of 32 single-answer questions per exam have
  the right answer as the clearly longest option.
- wm-content #77: "Library checks" and "Import to the site" (dry run) green. Renderer #116: `job-files`, `sample`,
  `no-internal-hosts` green.

## Independent reviews

Two agents that did not write the content reviewed it, split by sections; every finding was fixed and re-checked.

**Review 1 (sections 1–6, quizzes 01–06, labs 01-1 to 06-1, Practice Exam 1): 2 HIGH, 7 LOW.**
- HIGH: lab 01-1 installed Ubuntu's containerd 1.7; recent Kubernetes needs containerd 2.x. It now installs
  `containerd.io` from Docker's apt repository, checks the version starts with `2.`, and says what to do if the
  `SystemdCgroup` line is missing.
- HIGH: mock Practice Exam 1 Q5's explanation referred to "the second option" (options are shuffled) and named the
  wrong one; now worded by content.
- LOW: bound service account tokens are the default since v1.22 (not v1.24), and their real expiry is extended by
  default; the ingress redirect code is 308 for ingress-nginx and 301 for Cilium; lab 05-2 now runs
  `kubeadm upgrade node` before the drain, as in the docs; the cluster lesson's slide shows
  `cilium install --set ipam.mode=kubernetes`; "an active CKA" everywhere; `kubectl convert` is a plugin.

**Review 2 (sections 7–11, quizzes 07–11, labs 07-1 to 11-1, Practice Exam 2): 4 HIGH, 8 LOW.**
- HIGH: the audit-investigation worked example grepped `shop:api`, but wide output shows `shop/api`.
- HIGH: its "Try it" used `kubectl --token` on the control plane, which still sends the admin client certificate;
  it now uses a token-only `curl`.
- HIGH: the immutable-container example wrote to a path the image can't write anyway; it now uses `/etc/nginx`.
- HIGH: the registry allowlist in lab 09-2 didn't match `pods/ephemeralcontainers`, so `kubectl debug` could bypass
  it; the policy and lesson `k8s-security.33` now cover it.
- LOW: KubeLinter output sample, SBOM formats slide, quiz 10 Q8 wording (now Credential access only) and Q3
  explanation, complete upgrade steps in the domain review, a pinned nginx tag in lab 07-1, and the mini exam's
  Falco pods pinned to `worker1`.

## Videos

- No video names a course (P10-41/44): the renderer sync writes `course_title: ""` for all 41 jobs (checked on a
  job file in #116), and the renderer ignores the field for older jobs.
- **Stills (P10-42):** opening and end stills of the 10 reused lessons' jobs, rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills auto --no-voice`. Title cards show "WebMagic
  Informatica", the product icon where the job has one, the lesson title and subtitle; end cards say "Thanks for
  learning with us" and "See you in the next lesson", or (two DevSecOps lessons) the next topic of their first
  course. No course name appears. `core-exam.05` names CKA and LFCS as examples of hands-on exams, which is its topic.

  ![Reused lessons, stills 1](screenshots/cb35-reused-stills-1.jpg)
  ![Reused lessons, stills 2](screenshots/cb35-reused-stills-2.jpg)

- `claim_video_lessons cks-exam-prep` (run 51448030131): 41 lessons claimed for 7 days.
- Renderer `daily` dispatched by hand under the queue rule (no `daily` run pending or queued): run 51448126739,
  limit 100.

## Mock tests and cover

- `import_mock_tests` (run 51447810419): "CKS › Practice Exam 1: 40 questions", "Practice Exam 2: 40 questions";
  the existing certification `kubernetes-cks` was filled where empty and linked to the course.
- Cover: `docs/design/course-images/render.js` (house style): Kubernetes in the centre; Falco, Cilium, Trivy,
  Istio, etcd and containerd tiles (Simple Icons, CC0). `set_course_images cks-exam-prep` (run 51447967657)
  uploaded it.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | Coming soon, "Notify me", "Practice for" card, "51 lessons · 17 labs · 11 quizzes"; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Pack page `/mock-tests/kubernetes-cks` | practice test, 40 questions, 120 min, 67% pass mark, "Buy just this mock test"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Coming soon, iPhone 13](screenshots/cb35-pre-courses_cks-exam-prep-iphone13.png)
![Mock-test pack, iPhone 13](screenshots/cb35-pre-mock-tests_kubernetes-cks-iphone13.png)

## Videos in

- Renderer `daily` run 51448126739: 43 jobs, all successful (plan, 41 videos, publish). The renderer's
  `state/published.json` lists all 41 CKS lesson ids.
- The live course API lists all 51 lessons as video with a duration, 3 hr 55 min in total.

## Publish (CB35-12)

`set_course_price_and_publish cks-exam-prep 149 publish`:
- Dry run (51457855627): "price 0.00 -> 149 INR; status COMING_SOON -> PUBLISHED; launch announcement".
- `--apply` (51458638771): "saved; 1 launch announcement(s) sent".
- 51 lessons puts the course in the large size band (more than about 50 lessons), so ₹149.
- Free previews: lesson 1 (the CKS exam overview) and lab 01-1 (building the practice cluster); `set_free_previews`
  dry run (51458769053) found both already on.

After the 5-minute public cache:

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹149, "Log in to enroll", no Coming soon, "Practice for" card, "51 video lessons (3 hr 55 min)"; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lesson 03 (paid) | redirects to `/login`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Pack page | "Buy just this mock test", 40 questions, 120 min, 67%; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

Not checked: paid lessons and labs from inside, because there is no learner test login. The labs were not run on a
real cluster; steps whose details can change (Cilium ingress values, package sources) point to the current docs.

![Published, desktop](screenshots/cb35-post-course-desktop.png)
![Published, iPhone 13](screenshots/cb35-post-course-iphone13.png)
![Lesson 01, logged out, iPhone 13](screenshots/cb35-post-lesson01-iphone13.png)
![Lab 01-1, logged out, iPhone 13](screenshots/cb35-post-lab01-iphone13.png)
