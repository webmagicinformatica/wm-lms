# CB9 Certified Argo Project Associate (CAPA) Exam Prep: test report (23 Dec 2026)

**What was built:** the whole `capa-argo-exam-prep` course in `wm-content`: 11 sections, 54 lessons, 17 labs and
11 quizzes (110 questions). Each lesson has `lesson.md` notes and an English `video.json`, with no Hindi (owner, 22 Dec).
- **Lessons:** 6 are reused (`core-exam.01/.02/.04/.06/.07/.08`), 22 are new shared lessons (`gitops-argo.01`–`.22`,
  covering Argo CD and Argo Rollouts) and 26 belong to this course only (Workflows, Events, the start and the review).
- **Labs:** 17 free labs on a local kind cluster or a GitHub Codespace, each with "Check your work" and "Clean up".
  Across the labs the learner deploys with Argo CD from their own fork of the Argo CD example apps, builds DAG and
  map-reduce workflows with artifacts in MinIO, releases with canary and blue-green Rollouts plus analysis, and starts
  a workflow from an Argo Events webhook.
- **Sections:** they follow the four domains of the CNCF CAPA curriculum, read on 22 Dec: Argo Workflows 36%,
  Argo CD 34%, Argo Rollouts 18% and Argo Events 12%. They match current releases: Argo CD v3.6, Workflows v4.1,
  Rollouts v1.11 and Events v1.9.

**Written in Claude Code sessions with subagents, no Anthropic API (owner, 22 Dec: "use claude code usage").**
- **How:** the generator's free dry run (`content --dry-run`) wrote the prompts; writer agents answered them in the
  generator's own formats. A small harness then fed every answer through the generator's `check()` and `save()`.
  So the files are identical in format to an API run, and build-bundle, the import and the renderer sync treat them
  the same.
- **Cost:** the dry run estimated about US$18 for 76 calls. Nothing was paid.

**PRs:**
- wm-content #25: the course, the exam guide transcription, the outline and the practice-exam pack.
- wm-course-renderer #91: the 48 video jobs, shared with other courses' sync.
- wm-lms #244: the plan (BLUEPRINT v40).
- wm-lms #265: the pack and the tracker.
- wm-lms: this PR.

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer …` (renderer `validate-jobs --strict` on every script) | **0 errors, 0 warnings** |
| `python3 -m tools.curriculum check capa-argo-exam-prep` | 0 problems |
| `build-bundle` | 11 sections, 54 lessons, 11 quizzes (110 questions), 17 labs |
| Unit tests | 107 OK (3 skipped) |
| CI on PR #25: "Library checks" and "Import to the site" (dry run) | green, after Actions came back (see below) |

**Blocked for about two hours:** from 02:05 to about 04:20 UTC on 23 Dec, GitHub Actions started no jobs on the
private repos because of a billing problem (Y-41). The owner made the repos public, and the jobs on #25 were re-run.

## Independent reviews and fixes

Two reviewers checked their sections against the upstream docs and source, cloned at the current releases. Neither
had written that part. A third reviewer checked the practice exams.

| Area | Finding | Outcome |
|---|---|---|
| Writers' brief (before review) | The outline had old facts: a 180 s reconciliation interval, no default for the sync retry limit, and a `sync-waves` example with no Deployment | fixed in the lessons and the outline: 120 s plus up to 60 s jitter; retried 5 times by default (`application.sync.retry.limit`) |
| `gitops-argo.07` | the retry text needed the default limit and setting name | fixed |
| Lab 02-1 | Log out is on the User Info page, top right | fixed |
| Lab 03-1, 05-2, quiz 05 | wording of what the earlier lab left behind (the guestbook syncs, the leftover `guestbook-ui` Deployment); one quiz explanation | fixed |
| Lesson .25 (Workflows review) | listed six template types and asked for "eight"; lesson .08 also teaches `containerSet` | fixed: nine types, `containerSet` added to notes, narration and scene |
| Lesson .26 (Rollouts review) | named three AnalysisRun results; `gitops-argo.21` teaches four | fixed: Error added (too many measurement errors in a row, also aborts) |
| Lesson .24 | narration said "the service account at the top" while the on-screen code shows it at the bottom | fixed |
| Lab 09-1 | re-installs the Rollouts plugin that the first lab already installs | note added: skip to step 4 if `kubectl argo rollouts version` works |

**Checked and correct (sections 6–11):**
- **Workflows:** the quick-start manifest and auth mode, the MinIO port and Secret, and the rule that the namespace
  `artifact-repositories` ConfigMap wins over the controller default. Also the executor Role, which is why lab 06-2
  needs its extra ConfigMap permissions.
- **Workflow runs:** the artifact download names, the `artgc` clean-up pod, the `depends` results, the `say(0:asha)`
  node names, `{{retries}}`, and the map-reduce word count of 17.
- **Rollouts:** the getting-started Rollout's 8 steps, an abort leaving it Degraded, the order of pre-promotion
  analysis, and the AnalysisRun `-pre` name and Failed message.
- **Events:** the `eventbus-default-js` name, the webhook's `success` reply, the source and sensor labels, and the RBAC files.
- **Quizzes 06–11:** all 60 questions are correct.

## Practice exams (mock tests)

- **Pack:** `argo-capa`, two 60-question practice exams of 90 minutes. The 22/20/11/7 questions follow the domain
  weights, and every answer is explained with links to the official docs.
  - 114 reference links were checked, and none failed.
  - The pack passes the site's own `validate()` with 0 errors.
  - No pass mark is set: the Linux Foundation doesn't publish one.
- **Accuracy review:**
  - Domain 4, exam 1, Q7 was replaced with a "choose two" question on Sensor triggers.
  - Domain 2, exam 2, Q14's explanation on annotation tracking was corrected.
- **Answer-length cue:** in 38 of 101 single-answer questions the right answer was the longest option. 17 options
  were rewritten, so now it is 22 of 101, about what chance gives with four options. No right answer changed.
- **`import_mock_tests`** (wm-lms run 51252444592):
  - It created the certification "Certified Argo Project Associate (CAPA)" (`argo-capa`, published), with an
    official link, a fee of USD 250 with one retake, online proctoring and about 60 questions.
  - It linked the course as "Exam prep" and created the pack with Practice Exam 1 and 2, 60 questions each.

## Import, videos and publishing

- **Import on merge** (wm-content run 51249027254): `created`. 11 sections, 48 new lessons, 6 lessons shared by key,
  17 labs and 11 quizzes (110 questions) were added, and 48 lesson keys and 17 lab keys were set. The course was
  Coming soon. Before merging, main moved twice; the only conflicts were in the derived `used_by` lists of the
  `core-exam` lessons, which were rebuilt with `validate --fix`.
- **Renderer sync** (run 51249411862): the 48 English job files went into wm-course-renderer #91, with no `.hi`
  files. Its CI (job-files, no-internal-hosts, sample) passed, and it was merged.
- **Course names (P10-41):** every one of the 48 jobs has `course_title: ""`. The 6 reused `core-exam` jobs already
  had `""` (CB3-07).
- **`claim_video_lessons`** (wm-lms run 51250855098): 48 lessons were claimed. The 6 reused lessons already had videos.
- **Renders:** the renderer's shared `daily` workflow was used, keeping to the one-waiting-run rule.
  - Run 51290566722 made 32 CAPA videos and run 51297807030 made 16, all successful.
  - `state/published.json` lists all 48, about 220 minutes of video.
- **wm-content Video report** (run 51322585163): `capa-argo-exam-prep` has 54 lessons, 54 keyed, **54 with English
  video**, 0 Hindi (none planned) and 17 labs. Every lesson has video: **yes**.
- **Publish:**
  - The dry run (wm-lms run 51321704559) showed price 0 → ₹149 and Coming soon → Published.
  - `--apply` (run 51322828260) answered "saved; 1 launch announcement(s) sent".
  - ₹149 follows the size rule: over about 50 lessons.

## Live check (Playwright, Chromium, logged out, after publishing)

Pages: the course, the first lesson (a free preview), the first lab (a free preview) and the certification. Each was
checked at desktop 1440×900 and on iPhone 13.

| Page | Desktop | iPhone 13 |
|---|---|---|
| `/courses/capa-argo-exam-prep` | 200, scrollWidth = clientWidth 1440, no console errors | 200, 390 = 390, no console errors |
| `/courses/capa-argo-exam-prep/lessons/<first lesson>` | 200, no horizontal scroll, no console errors | same |
| `/courses/capa-argo-exam-prep/labs/<first lab>` | 200, no horizontal scroll, no console errors | same |
| `/certifications/argo-capa` | 200, no horizontal scroll, no console errors | same |

- **Course page:** "11 sections · 54 lessons", about 11 hr 28 min, 17 labs and quizzes. It also shows the
  practice-exam offer ("2 full-length exams … Or buy just this mock test for ₹199").
- **First lesson:**
  - It opens without login, marked "Free preview", with the chapter bar.
  - The video plays: 4:45 (285 s), English captions, `readyState` 4, served from the site's video pipeline.
  - The sidebar shows section 1 with 7 items and 38 minutes.
- **First lab:** "Lab: Create a kind cluster and fork the Argo CD example apps" opens without login, marked
  "Free preview", with the Goal and "Where and cost" sections.
- **Certification page:** the exam facts (90 minutes, about 60 multiple-choice questions, USD 250 with one retake,
  online and proctored) and a one-step prep plan that links the course.

Screenshots in `docs/testing/screenshots/`: `cb9-{course,lesson,lab,certification}-{desktop,phone}.png`.
