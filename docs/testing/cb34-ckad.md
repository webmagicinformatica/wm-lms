# CB34: CKAD: Certified Kubernetes Application Developer Exam Prep (`ckad-exam-prep`)

Test report for the rebuilt CKAD course, its refreshed mock pack and its launch (23–24 Dec 2026). The brief is
`docs/briefs/cb34.md`; the plan is BLUEPRINT v71; the tracker section is CB34-00…12.

## What shipped

- **Course:** 15 sections, 66 video lessons, 15 labs and 15 quizzes (150 questions), on the CNCF CKAD curriculum v1.37
  (github.com/cncf/curriculum) and its five domains.
  - 21 new lessons: `k8s-dev.01–.18` (shared family owned by this course, registered in
    `generator/inputs/k8s-shared.md`) and `ckad-exam-prep.01–.03` (the exam, two timed drills).
  - 45 reused lessons: 30 of CB31's `k8s-core.*`, 8 of CB35's `k8s-security.*`, `core-containers.03/.06` and
    `core-exam.*` (study plan, hands-on exams, mock tests, exam day, after you pass).
  - Labs run on a local kind cluster in a GitHub Codespace (kindnet enforces NetworkPolicy, so no second CNI).
- **Mock pack:** `kubernetes-ckad.json` refreshed in place (2 practice exams × 40 questions, 90-minute timer),
  linked to the course with `link_courses`.
- **Cover:** `course_images/ckad-exam-prep.jpg`, house style: Kubernetes in the centre; Helm, Docker, Podman, Bash,
  a shield and a key around it. No drawn logos.
- **Price:** ₹149 (66 lessons), published 24 Dec 2026.

| Section | Lessons | Labs |
|---|---:|---:|
| 1 Start here: the CKAD exam and your practice cluster | 5 | 1 |
| 2 Kubernetes essentials for application developers | 7 | 1 |
| 3 Container images: define, build and modify | 4 | 1 |
| 4 Workloads: choose and use the right resource | 7 | 1 |
| 5 Multi-container Pods and volumes | 4 | 1 |
| 6 Deployments, rolling updates and release strategies | 3 | 1 |
| 7 Helm and Kustomize | 4 | 1 |
| 8 Probes, logs and monitoring | 3 | 1 |
| 9 Debugging and API deprecations | 4 | 1 |
| 10 Configuration: ConfigMaps and Secrets | 3 | 1 |
| 11 Resources, quotas and extending Kubernetes | 3 | 1 |
| 12 Security for applications | 5 | 1 |
| 13 Services and network policies | 6 | 1 |
| 14 Ingress and the Gateway API | 3 | 1 |
| 15 Exam strategy and timed practice | 5 | 1 |

## Existing learners

`course_learner_records ckad-exam-prep` (run 51433556903): 0 enrolments, 0 progress, 0 purchases. Nothing to carry
over; the counts went to the parent session.

## Checks before merging

| Check | Result |
|---|---|
| wm-content `tools/validate.py --renderer` | 0 errors, 0 warnings (1,921 video scripts checked by the renderer, `--strict`) |
| `python -m tools.curriculum check ckad-exam-prep` | 0 problems |
| wm-content unit tests (Library checks on #75) | pass (3 skipped). First run failed `test_every_course_file_is_stable_when_saved_again`: the course file still marked the shared lessons `kind: reuse` once they existed; re-saved from the library, then green |
| Import dry run on #75 ("Import to the site") | pass |
| Quizzes: "right answer clearly the longest" | every quiz within the limit (≤ 3) |
| Mock pack validator (`mock_import.validate`) | valid; longest-answer giveaways cut from 24 to 0 |

## Reviews

Two independent reviews of the written content, split by sections (1–8 and 9–15), plus an accuracy review of the
mock pack.

- **Content:** 37 findings. All fixed except two that were confirmed correct: quiz 12 Q8 (the standard answer) and
  Helm 3's support date (security fixes until 10 Feb 2027, helm.sh/blog/helm-v3-end-of-life). Notable fixes:
  - `kubectl kustomize edit` doesn't exist: replaced with an `images:` entry;
  - the NetworkPolicy lab moved from a second Calico cluster to the course's kind cluster (kindnet enforces policies);
  - the Traefik lab pins the chart `--version` and explains the values layout;
  - `curlimages/curl:latest` pinned to 8.11.1;
  - probe timing in a quiz corrected to about 20 s.
- **Mock pack:** 4 questions replaced (Podman OCI images, CronJob `timeZone`, Helm OCI install, Gateway HTTPRoute),
  E2Q38 moved to EndpointSlices, 2 answer keys, 3 explanations and 9 minor wording issues fixed.
- **Facts from CB33's reviews** (IPVS deprecation in v1.35, etcd 3.6 `etcdctl`, `kubectl autoscale --cpu`, amd64-only
  stress images): none appear in this course's content.

## Import and videos

- wm-content #75 merged after CB31's `k8s-core.*` (#76) and CB35's `k8s-security.*` lessons reached main. Import:
  21 new lessons, 45 shared by key, 15 labs, 150 quiz questions; Coming soon.
- `import_mock_tests` (run 51447810419): CKAD › Practice Exam 1 and 2, 40 questions each; course linked (no
  "no course with slug" warning).
- `set_course_images ckad-exam-prep` (run 51458935547): cover uploaded.
- Renderer #118 (sync): 21 English jobs, every one `course_title: ""`; `ckad-exam-prep` appended to `jobs/order.txt`.
  `claim_video_lessons` (run 51460179341): 21 claimed. `daily` dispatched by hand once (run 51460336354, limit 100)
  when no run was queued; later runs finished the queue.
- The renderer's `state/published.json` lists all 21 new CKAD lesson ids, and every `kubernetes-for-beginners` and
  `cks-exam-prep` job, which cover the shared lessons. 66 of 66 lessons have a video.

### Stills of reused lessons (P10-41/42)

The 45 reused lessons' jobs were rendered locally to stills (`--stills auto --no-voice`). Each sheet pairs a
lesson's title card with its end card:

- [`cb34-stills-1.png`](screenshots/cb34-stills-1.png)
- [`cb34-stills-2.png`](screenshots/cb34-stills-2.png)
- [`cb34-stills-3.png`](screenshots/cb34-stills-3.png)

Title cards show only the brand, the lesson title and the subtitle (with the Kubernetes or Prometheus tool icon on
some); end cards say "Thanks for learning with us". A search of the narration for other course names found none.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/ckad-exam-prep` | 200, Coming soon, "Notify me", 66 lessons, about 14 hr 32 min; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| `/mock-tests/kubernetes-ckad` | 200, 80 questions, 90 min; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| `/certifications/kubernetes-ckad` | 200; prep plan: Docker: Zero to Pro → Kubernetes: Zero to Pro → CKAD (step 3, Coming soon); 0 errors | 390 = 390; 0 errors |

![Coming soon, desktop](screenshots/cb34-pre-course-desktop.png)
![Coming soon, iPhone 13](screenshots/cb34-pre-course-iphone13.png)
![Mock-test pack, iPhone 13](screenshots/cb34-pre-pack-iphone13.png)

## Publish

- `set_course_price_and_publish ckad-exam-prep 149 publish`: dry run (run 51469596824) printed
  "price 0.00 -> 149 INR; status COMING_SOON -> PUBLISHED; launch announcement"; `--apply` (run 51470196196):
  "saved; 1 launch announcement(s) sent". Lesson 1 and lab 1 are free previews.

## Live checks after publishing (24 Dec, 00:2x UTC)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/ckad-exam-prep` | 200, "Buy just this course ₹149", 66 lessons · 15 labs · 15 quizzes; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| lesson 1 (free preview) | 200, opens logged out, video 4:02; 0 errors | 390 = 390; 0 errors |
| lab 1 (free preview) | 200; 0 errors | 390 = 390; 0 errors |
| `/mock-tests/kubernetes-ckad` | 200, 80 questions, 90 min; 0 errors | 390 = 390; 0 errors |
| `/certifications/kubernetes-ckad` | 200; 0 errors | 390 = 390; 0 errors |

- The first desktop load right after publishing still showed the cached Coming-soon page; a reload a minute later
  showed ₹149. The ₹199 on the course page is the mock pack's "buy just this mock test" price.

![Published, desktop](screenshots/cb34-post-course-desktop.png)
![Published, iPhone 13](screenshots/cb34-post-course-iphone13.png)
![Lesson 1, iPhone 13](screenshots/cb34-post-lesson1-iphone13.png)
![Pack page, desktop](screenshots/cb34-post-pack-desktop.png)
