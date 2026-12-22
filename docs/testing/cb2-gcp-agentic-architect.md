# CB2 Google Cloud Professional Agentic Architect Exam Prep: test report (22 Dec 2026)

**What was built:** the whole `google-cloud-professional-agentic-architect-exam-prep` course in `wm-content`:
10 sections, 53 lessons, 17 labs and 10 quizzes (100 questions). Each lesson has `lesson.md` notes and an English
`video.json`. **No Hindi**: the owner's decision of 22 Dec.
- **Lessons:** 7 are reused from the library, 7 are new shared lessons (`gcp-ai.01`–`.05`, `core-ai-risk.04`,
  `core-exam.05`) and 39 belong to this course only.
- **Labs:** short labs in the learner's own Google Cloud project, each with clean-up steps. Across the labs the
  learner builds one support-desk agent, with ADK, BigQuery, Cloud Run, Cloud Trace and Model Armor.
- **Sections:** they follow the five domains and weights of the official exam guide. The guide was read on 21 Dec
  and transcribed to `generator/inputs/exam-guides/`.

**Written by the Claude API** through the new Curriculum workflow (P10-09), using the wm-content Actions secret.
- Run 51043553430, Batch API: 73 items, all ok after 3 retries, 76 calls.
- **US$11.52** (lessons $9.39, labs $1.38, quizzes $0.75). The dry run estimated about $8.71.

**PRs:**
- wm-content #12: the Curriculum workflow and the exam guide in the writer's context.
- wm-content #13: the course.
- wm-course-renderer #78: 46 video jobs.
- wm-lms: the plan (BLUEPRINT v30) and this PR.

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer .renderer` (renderer `validate-jobs --strict` on every script) | **0 errors, 0 warnings** |
| `python3 -m tools.curriculum check <slug>` | 0 problems |
| `build-bundle` | 10 sections, 53 lessons (all with notes), 10 quizzes (100 questions), 17 labs (all full guides) |
| Unit tests | OK |
| CI on PR #13: "Library checks" and "Import to the site" (dry run) | green |

## Import

- **Learner records:** the course was an empty Coming-soon shell, so no records were in the way and `replace` wasn't needed.
- **Import dry run on PR #13:** it would add 10 sections, 46 new lessons, 7 shared lessons and 17 labs, and remove nothing.
- **Import on merge (run 51049152631):** `updated`. 10 sections, 46 new lessons, 7 lessons shared by key, 17 labs and
  10 quizzes (100 questions) were added, and 46 lesson keys and 17 lab keys were set. The course stays **Coming soon**.
- **Renderer sync (run 51049259240):** opened wm-course-renderer #78 with 46 English job files and no `.hi` files.
  The 7 reused lessons already have their videos. The renderer CI passed (job-files, no-internal-hosts, sample), and the PR was merged.
- **`claim_video_lessons`** (wm-lms run 51050183353): 46 lessons claimed for 7 days.
- **Rendering:** the renderer's daily run was started by hand on 22 Dec (run 51050293867) and renders up to 30 videos a run.
  - **Not checked yet:** whether the videos end up attached. That shows over the next two daily runs.

## Live check (Playwright, Chromium, logged out)

`https://webmagicinformatica.com/courses/google-cloud-professional-agentic-architect-exam-prep` was checked at desktop 1440×900 and on iPhone 13:
- **Content:** the new copy, "10 sections · 53 lessons", 17 labs, 10 quizzes (100 questions), the highlights,
  outcomes and curriculum, with Coming soon and "Notify me".
- **No horizontal scroll** at either size: scrollWidth = clientWidth, 1440 and 390.
- **No console errors.**
- **Cache:** the first desktop load showed the old page from the site's cache. A minute later it showed the new course.
- **Lesson and lab pages:** they stay locked while the course is Coming soon, so they were not opened. Check them once it is published.
- **Length:** the sidebar says "53 lessons (about 5 hr 15 min)", which counts the video lessons only. "Planned length:
  about 11 hr 45 min" also counts the labs and quizzes. Both are correct, but the owner may want to know.

Screenshots in `docs/testing/screenshots/`: `cb2-course-{desktop,phone}.png`, `cb2-curriculum-{desktop,phone}.png`.

## Independent review (two agents that didn't write the content) and fixes

All findings below were fixed, after which validate and check were clean again.

| Area | Finding | Outcome |
|---|---|---|
| Lab chain (04-1 → 09-2) | **Names didn't match between labs:** the agent folder was `support_agent` in some places and `support_desk` in others; the venv was `.venv` or `~/adk-venv`; lab 05-2 used a `help_centre` dataset where the earlier lab built `helpdesk` | fixed: `~/agent-lab/support_desk`, `~/adk-venv` and `helpdesk.article_embeddings` everywhere, lessons included |
| Lab 08-2 | `REGION` came from `run/region`, which no lab sets, so it was empty | fixed: `us-central1`, as in 08-1 |
| Lessons 30, 31 | the trace role went to `support-agent-sa`, a service account that doesn't exist, and the deploy ran as the default account | fixed: `support-agent`, plus a `--service-account` update step |
| Lesson 32 | the code retried 400, 401 and 403 errors, although the text says permanent errors must not be retried | fixed: only timeouts, 429 and 5xx are retried |
| Lesson 26 | the Try it crashed with a KeyError on `tag` | fixed: the step asks for a `tag` |
| `gcp-ai.03` | the example used `sub_agents`, which transfers control, while the text describes a tool call | fixed: `AgentTool`, with a line on the difference |
| Web preview | "Preview on port 8000" isn't a menu item | fixed: Web preview → Change port → 8000 (8 files) |
| Clean-up | the TensorBoard (lab 07-2) and the `run-sources` bucket (lab 08-2) were left behind | fixed: delete commands added |
| Lab 09-1 | the API was never enabled on the CLI path; the refusal text always mentioned card numbers; the helper shadowed `screen` | fixed |
| Lessons 08, 38, 03, 04, 06, 13, 16, 18, 20 | missing `iamcredentials` enable; the Logs Explorer steps used gcloud flags; small wording and count slips; one model id without a "use a current model" note | fixed |
| Lab 07-1 | the out-of-scope case can fail only on wording | a note explains what to do |
| Quizzes 02, 04, 07, 10 | the session-state question needed "a key with no prefix" and the `user:` answer; one weak distractor; a Hindi example (changed to Spanish); quiz 10 Q10 duplicated quiz 09 Q3 | fixed; Q10 now asks about identity propagation |
| `gcp-ai.01`, lesson 17 | empty YouTube summaries | written |

**Checked and correct:**
- The ADK and SDK names and flags, against current PyPI wheels: `SequentialAgent`, `ParallelAgent`, `LoopAgent`,
  `AgentTool`, `adk deploy cloud_run`, `adk eval` and its default criteria, `AgentEvaluator`, `to_a2a`,
  `RemoteA2aAgent`, `vertexai.evaluation` and `agent_engines.create`.
- The Model Armor REST fields, the PAB rules, OAuth flows and Cloud Audit Logs.
- In every quiz, the marked answer is right and the explanations match.

**Still open:**
- **Lesson 35:** whether PAB `resources=` takes the project number rather than the id. The lesson already says to check `--help`.
- **Menu names:** the product is changing quickly (Agent Platform and Vertex AI naming), so menu names are confirmed when the labs are run.

## After publishing (22 Dec)

The owner said to publish at ₹149 once every lesson had its video.
- **Videos:** a second render run (51064165665) attached the last 16 of the 46 new videos, and the 7 reused lessons
  already had theirs. `claim_video_lessons` (run 51066213875) then claimed 0 lessons, so all 53 have a video.
- **Publishing:** `set_course_price_and_publish google-cloud-professional-agentic-architect-exam-prep 149 publish`
  - Dry run (51066315610): price 0 → 149 INR, COMING_SOON → PUBLISHED.
  - `--apply` (51066416244): "saved; 1 launch announcement(s) sent".

Playwright ran logged out at desktop 1440×900 and iPhone 13:
- **Course page:** "₹149" and "Log in to enroll", with "53 lessons · 17 labs · 10 quizzes" and no Coming soon.
  The first desktop load was still the cached page; a minute later it was live.
- **A lesson and a lab**, opened logged out, redirect to `/login?next=…` as they should.
- **No horizontal scroll** (1440/1440 and 390/390) and **no console errors**.
- **Not checked:** the lesson and lab pages from inside, because there is no learner test login.
- **No free previews are ticked yet.** Suggested to the owner: the first lesson and the first lab.

Screenshots: `cb2-live-{course,lesson,lab}-{desktop,phone}.png`.

## Mock tests (22 Dec, CB2-11..14)

The owner asked for a mock test for this exam, recommended on the course page.
- **Pack:** two practice exams of 60 questions, split by the official section weights (8/10/20/13/9), with 10 "Choose two" questions in each.
  - Written by the Claude API with the wm-content `mock` stage (wm-content #17), for **US$9.20** over two runs.
  - The first run ($4.43) lost its finished parts to a bug in the new stage. Finished parts are now saved and never paid for twice, and the owner OK'd the second run.
- **Checks:**
  - The backend validator passes on all 9 packs.
  - Two independent reviews found no wrong answer keys and no false facts. 7 near-duplicate questions were replaced, Exam 2 Q20 no longer relies on Skill Registry serving coding agents, and the references now point to current docs (all URLs fetched).
  - The right answer is now the longest option in 15/50 and 9/50 single-answer questions, down from 34 and 37.
  - A third agent re-checked the new questions: OK.
- **Import:** `import_mock_tests` (run 51130643838) logged "NEW pack". `certification_fill_empty` filled the certification's empty description, official URL, duration, questions, fee and delivery.
- **Live check, logged out, desktop 1440×900 and iPhone 13:**
  - The course page shows the "Practice for Agentic Architect" card with "Take the free readiness check" and "See the mock tests".
  - `/mock-tests/google-cloud-professional-agentic-architect` shows 2 exams, 120 questions, 120 min per exam, the five domains with weights, "Included in Premium" and sample questions.
  - No horizontal scroll and no console errors.
  - The lesson page's card (Jobs tab) needs a login and was not checked.
- **Open for the owner:** Google publishes no pass mark, but the pack page shows the site's default practice target as "72% pass mark". It can be changed in Admin → Mock Tests.

Screenshots: `cb2-mock-pack-{desktop,phone}.png`, `cb2-mock-card-{desktop,phone}.png`.
