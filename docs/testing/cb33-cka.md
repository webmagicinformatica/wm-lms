# CB33: CKA: Certified Kubernetes Administrator Exam Prep (`cka-exam-prep`)

Test report for the rebuilt CKA course, its refreshed mock pack and its launch (23–24 Dec 2026). The brief is
`docs/briefs/cb33.md`; the plan is BLUEPRINT v70; the tracker section is CB33-00…13.

## What shipped

- **Course:** 14 sections, 75 video lessons, 15 labs and 14 quizzes (140 questions), on the CNCF CKA curriculum v1.37
  (github.com/cncf/curriculum) and its five domains (Troubleshooting 30%, Cluster Architecture 25%, Services and
  Networking 20%, Workloads and Scheduling 15%, Storage 10%).
  - 29 new lessons: `k8s-admin.01–.25` (shared family owned by this course, registered in
    `generator/inputs/k8s-shared.md`, wm-content #72) and `cka-exam-prep.01–.04` (the exam, two domain reviews,
    working tasks on the exam's ssh-per-host setup).
  - 46 reused lessons: CB31's `k8s-core.*`, CB34's `k8s-dev.*`, CB35's `k8s-security.*` and `core-exam.*`.
  - Labs run on three local Multipass VMs (`cp1`, `w1`, `w2`): kubeadm v1.36 install with containerd 2.3 and Calico,
    upgrade to v1.37, etcd snapshot and restore with `etcdutl`, RBAC and CSRs, Helm/Kustomize/cert-manager,
    scheduling and autoscaling, Services and CoreDNS, NGINX Gateway Fabric 2.9, NetworkPolicies, storage, two
    troubleshooting labs and a 60-minute timed mock exam. Lab images are multi-arch (Apple silicon works).
- **Mock pack:** `kubernetes-cka.json` refreshed in place (2 practice exams × 40 questions, 120-minute timer, 66% pass
  mark), imported with `import_mock_tests` (#362).
- **Cover:** `course_images/cka-exam-prep.jpg` in the house style: Kubernetes in the centre; tool icons around it. No
  drawn logos.
- **Retired:** `kubernetes-essentials-cka-ckad` goes into this course with `retire_course`; the `RETIRED_COURSES`
  redirect is #361 (with the owner). Applying the retirement waits for #361 so the old page never 404s.
- **Site fix:** mock-test answer options that are code blocks now scroll inside the option (see below).

| Section | Lessons | Labs |
|---|---:|---:|
| 1 Start here: the CKA exam and your practice cluster | 5 | 1 |
| 2 The cluster from an administrator's view | 5 | 0 |
| 3 Installing a cluster with kubeadm | 6 | 2 |
| 4 Cluster lifecycle: upgrades, etcd, certificates and high availability | 6 | 2 |
| 5 Access control: RBAC, service accounts and admission | 4 | 1 |
| 6 Helm, Kustomize, CRDs and operators | 5 | 1 |
| 7 Workloads: deployments, configuration and self-healing | 7 | 1 |
| 8 Resources, autoscaling and scheduling | 5 | 1 |
| 9 Pod networking, Services and CoreDNS | 6 | 1 |
| 10 Ingress, the Gateway API and Network Policies | 7 | 1 |
| 11 Storage | 4 | 1 |
| 12 Troubleshooting applications, logs and resource usage | 6 | 1 |
| 13 Troubleshooting clusters, nodes and networking | 4 | 1 |
| 14 Final review and exam strategy | 5 | 1 |

## Existing learners

`course_learner_records cka-exam-prep` (run 51472919149): 0 enrolments, 0 orders, 0 progress. The `retire_course`
dry run (run 51465455898) archives `kubernetes-essentials-cka-ckad` and enrols its 1 active learner in this course at
no charge.

## Checks before merging

| Check | Result |
|---|---|
| `tools/ingest_answers.py cka-exam-prep --check-only` | 58 ok (29 lessons, 15 labs, 14 quizzes), 0 problems |
| wm-content `tools/validate.py --renderer` | 0 errors, 0 warnings (1,950 video scripts, renderer `validate-jobs --strict`) |
| wm-content unit tests | 108 run, OK (4 skipped); Library checks on #78 green |
| Import dry run on #78 ("Import to the site") | pass: 29 new lessons, 46 shared by key, 15 labs, 14 quizzes |
| Mock pack validator (`mock_import.validate`) | valid |
| Frontend (option fix) | `tsc --noEmit` clean, ESLint clean, `next build` passes |

## Reviews

Two independent technical reviews of the written content, split by sections, found 30 and 25 issues; all fixed (one
rejected as based on a stale draft). Notable fixes:

- tasks follow the current exam's model: an `ssh <host>` per task with kubectl preconfigured there, no `use-context`;
- Kubernetes v1.36+ needs containerd 2.x, so nodes install the official containerd 2.3.8 and runc 1.6.1 binaries
  (Ubuntu's apt package is 1.7);
- the kubelet takes its cgroup driver from the runtime (v1.34+); cgroup v1 nodes fail by default (v1.35+);
- etcd 3.6 removed `etcdctl snapshot restore/status`: restores use `etcdutl`;
- kube-proxy IPVS mode is deprecated since v1.35 (KEP-5495);
- `kubectl autoscale --cpu=70%` (`--cpu-percent` is deprecated);
- Gateway API TLSRoute (v1.5) and TCPRoute/UDPRoute (v1.6) are in the standard channel;
- amd64-only images (`hpa-example`, `polinux/stress`) replaced with multi-arch ones.

The site fix had its own review by a separate agent: no findings (all four option containers checked, light and dark
mode).

## Import and videos

- wm-content #78 merged; the main import updated the course: 14 sections, 29 new lessons, 46 shared by key, 15 labs,
  140 quiz questions; Coming soon.
- `set_course_images cka-exam-prep` (run 51465725813): cover uploaded.
- Renderer #119 (sync): 29 English jobs, every one `course_title: ""`; `cka-exam-prep` appended to `jobs/order.txt`
  after `ckad-exam-prep`. Checks `job-files`, `no-internal-hosts` and `sample` green.
- `claim_video_lessons` (run 51465251362): 29 claimed. `daily` dispatched by hand once (limit 100) when one run was in
  progress and none queued; later runs finished the queue.
- The renderer's `state/published.json` lists all 29 new lesson ids; `course_learner_records` reports 75 of 75
  lessons with a video.

### Stills of reused lessons (P10-41/42)

- Every reused lesson's video was published after the re-render cutoff in `state/rerender.json`
  (22 Dec 2026 17:28 UTC), so none predates the "no video names a course" rule.
- The 46 reused jobs were rendered locally to stills (`RENDER_FAKE_VOICE=1 … --stills auto --no-voice`). Each sheet
  pairs a lesson's title card with its end card:
  - [`cb33-reused-stills-1.jpg`](screenshots/cb33-reused-stills-1.jpg)
  - [`cb33-reused-stills-2.jpg`](screenshots/cb33-reused-stills-2.jpg)
  - [`cb33-reused-stills-3.jpg`](screenshots/cb33-reused-stills-3.jpg)
  - [`cb33-reused-stills-4.jpg`](screenshots/cb33-reused-stills-4.jpg)
- Title cards show only the brand, the lesson title and subtitle (with a tool icon on some); end cards say "Thanks for
  learning with us / See you in the next lesson". `core-exam.05`'s title names exams ("CKA, LFCS and lab tasks"),
  not a course.
- A search of the 46 narrations for `this course|exam prep|CKAD|CKS|GH-\d+|next section|Zero to Pro|for beginners`
  found nothing.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/cka-exam-prep` | 200, Coming soon, "Notify me", 75 lessons (about 6 hr 46 min), 15 labs, 14 quizzes, "Practice for CKA"; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| `/courses/kubernetes-essentials-cka-ckad` (to be retired) | 200; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| `/certifications/kubernetes-cka` | 200; prep plan; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| `/mock-tests/kubernetes-cka` | 200, 2 exams, 80 questions, 120 min, 66%; 1440 = 1440; 0 errors | **496 ≠ 390: failed** (fixed below) |

![Coming soon, desktop](screenshots/cb33/pre-desktop-courses_cka-exam-prep.png)
![Coming soon, iPhone 13](screenshots/cb33/pre-iphone13-courses_cka-exam-prep.png)

### The pack page on phones

Sample question 4 on the pack page has YAML answer options (pod anti-affinity). Options are rendered with
`miniMarkdown` outside `prose`, so the `<pre>` neither wrapped nor scrolled and the long
`requiredDuringSchedulingIgnoredDuringExecution` line made the page 496px wide on a 390px phone. Other packs have no
code-block options, so this was the first page to show it.

Fix: `OPTION_HTML_CLASS` in `frontend/src/lib/mini-markdown.ts` (code blocks get `max-w-full overflow-x-auto`, a panel
background and small type; inline code keeps its chip) used by all four option renderers: the public sample question,
the attempt review, the exam runner and the admin question browser. With the built CSS applied to the live page on
iPhone 13: 390 = 390, every `<pre>` ends at 344px and scrolls inside its option.

![Pack page with the fix, iPhone 13](screenshots/cb33/iphone13-pack-option-code-fixed.png)

The fix shipped in #375. After the deploy the live pack page measured 390 = 390 on iPhone 13, with the YAML options
scrolling inside their blocks.

## Publish and retire (24 Dec 2026, about 01:30 UTC)

- `set_course_price_and_publish cka-exam-prep 149 publish`: dry run (run 51472674012) printed
  "price 0.00 -> 149 INR; status COMING_SOON -> PUBLISHED; launch announcement"; `--apply` (run 51484757658):
  "saved; 1 launch announcement(s) sent".
- `retire_course kubernetes-essentials-cka-ckad cka-exam-prep --apply` (run 51485064813), after the redirect #361
  merged and deployed: `kubernetes-essentials-cka-ckad` COMING_SOON → ARCHIVED; its 1 active learner enrolled in
  `cka-exam-prep` at no charge; "Saved."
- `/courses/kubernetes-essentials-cka-ckad` answers 308 → `/courses/cka-exam-prep`.

## Live checks after publishing

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/cka-exam-prep` | 200, ₹149, "Log in to enroll"; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| lesson 1 (free preview) | 200, opens logged out, "Free preview", video player; 0 errors | 390 = 390; 0 errors |
| lab 1 (free preview) | 200, opens logged out, "Free preview"; 0 errors | 390 = 390; 0 errors |
| lesson 3 (paid) | redirects to `/login?next=…`; 0 errors | 390 = 390; 0 errors |
| `/mock-tests/kubernetes-cka` | 200; 1440 = 1440; 0 errors | **390 = 390** (was 496); 0 errors |
| `/certifications/kubernetes-cka` | 200; 0 errors | 390 = 390; 0 errors |
| `/courses/kubernetes-essentials-cka-ckad` | 308 → `/courses/cka-exam-prep`; 0 errors | same; 0 errors |

The ₹199 on the course page is the mock pack's "buy just this mock test" price.

![Published, desktop](screenshots/cb33/post-desktop-course.png)
![Published, iPhone 13](screenshots/cb33/post-iphone13-course.png)
![Lesson 1, iPhone 13](screenshots/cb33/post-iphone13-lesson1.png)
![Lab 1, iPhone 13](screenshots/cb33/post-iphone13-lab1.png)
![Pack page, iPhone 13](screenshots/cb33/iphone13-mock-tests_kubernetes-cka.png)
