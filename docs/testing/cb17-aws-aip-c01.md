# CB17 AWS Certified Generative AI Developer - Professional (AIP-C01) Exam Prep: test report (23 Dec 2026)

Course `aws-generative-ai-developer-professional-exam-prep`. Built end to end in one session. Every lesson, lab,
quiz and practice question was written in the session with subagents (one at a time), with no Anthropic API key and
no paid Curriculum or `mock` runs.

## Summary

- **Plan:** 16 sections and 87 lessons, following the five AIP-C01 domains (31/26/20/12/11%).
  - 19 lessons are reused from the library.
  - 10 are new shared lessons (`aws-ai.10`–`.19`, agreed with CB16).
  - 58 belong to this course only.
- **Labs and quizzes:** 15 labs in the learner's own AWS account (us-east-1), each with a cost note and clean-up.
  16 quizzes (160 questions).
- **Mock tests:** two 75-question practice exams by domain weight (23/20/15/9/8), 180 minutes, 75% to pass.
- **Exam research (23 Dec):**
  - The official exam guide and certification page were read and the guide transcribed to wm-content
    `generator/inputs/exam-guides/`.
  - The exam has 75 questions (65 scored), lasts 180 minutes, passes at 750 and costs US$300.
  - Current service status was checked: Agents Classic, Q Business, Kendra, Clarify, Model Monitor, Ground Truth,
    A2I and Audit Manager are in maintenance; Q Developer IDE plugins reach end of support on 30 Apr 2027.
  - The course teaches the current services and says which services the exam still names are closed to new
    customers.

## Library checks (wm-content)

| Check | Result |
|---|---|
| `tools/validate.py` | 0 errors, 0 warnings |
| `python3 -m tools.curriculum check <slug>` | 0 problems |
| Unit tests (`unittest discover -s tools`) | 107 run, OK (4 skipped) |
| `tools/ingest_answers.py` per item | renderer `validate-jobs --strict`, style, quiz and lab checks clean for all 68 lessons, 15 labs and 16 quizzes |
| PR checks on #36 and #38 | Library checks and Import dry run: success |

## Independent reviews and fixes

Two reviewers each took half the course (sections 1–8 and 9–16, including shared lessons, labs and quizzes) and
checked every fact against docs.aws.amazon.com. Every finding was fixed and re-saved through `ingest_answers`.

- **Sections 1–8:**
  - Lesson `.02`: there is no `bedrock:Converse` IAM action. Converse uses `bedrock:InvokeModel`, and ConverseStream
    uses `bedrock:InvokeModelWithResponseStream`.
  - Quiz 01 Q7, 04 Q6 and 04 Q8: the right answer was the longest option.
- **Sections 9–16:**
  - `.33`: once any `guardContent` block is in a Converse request, only guardContent blocks are checked.
  - `.39`: AWS Audit Manager is closed to new customers, so AWS Config is named as the evidence source.
  - `aws-ai.19`: the API key controls `bedrock:CallWithBearerToken` and the `bedrock:bearerTokenType` condition key.
  - `aws-ai.19`, `aws-ai.16` and `.54`: model calls are CloudTrail management events, while Retrieve,
    RetrieveAndGenerate, agent and flow invocations and ApplyGuardrail are data events you turn on.
  - `aws-ai.15`: the S3 CORS rule is added to the console steps.
  - `.56`: Clarify and Model Monitor have no single official successor, so the column is "For new builds".
  - `.55`: S3 Vectors is suggested as a low-cost test store.
  - `.30`: the system-defined profile ARN is used as the source for profile-only models.
- **Found while writing the mock tests:**
  - `.08`: a LoRA adapter inference component uses its base model component's compute. It does not scale on its own.
  - `aws-ai.12` and `.16`: from 30 Sep 2026, new Confluence, SharePoint, Salesforce and Web Crawler data sources
    can't be created on customer-managed knowledge bases
    ([data source connectors](https://docs.aws.amazon.com/bedrock/latest/userguide/data-source-connectors.html)).
- **Labs:** IAM uses `bedrock:InvokeModel`/`InvokeModelWithResponseStream`, everything runs in us-east-1, and
  clean-up is complete.

## Import

- **Before:** the live course was an empty Coming-soon shell with 0 sections, so nothing was replaced and no learner
  records were in the way.
- **Dry run on wm-content #36:** it would add 16 sections, 68 new lessons, 19 lessons shared by key, 15 labs and
  16 quizzes (160 questions).
- **Import on merge (run 51285789883):** `updated`, with the same counts. The live catalogue shows 87 lessons,
  15 labs and 16 quizzes, and the course is **Coming soon**.
- **Second import on wm-content #38:** lesson fixes only, applied in place.

## Every video names no course (P10-41/42, CB17-07)

- **New lessons (68):** renderer #98 added 68 jobs, every one with `course_title: ""`. The slug is appended to
  `jobs/order.txt` after the courses already there. Renderer #100 brought in the 3 jobs the lesson fixes changed.
- **Reused lessons (19):** this course links these job files, matched by the live lesson ids:
  - `github-actions-gh-200` 003, 066, 070, 071 and 072
  - `aws-certified-ai-practitioner` 014, 024, 030, 034, 036, 037, 038, 049 and 058
  - `github-copilot-gh-300` 011, 013, 028 and 029
  - `google-cloud-professional-agentic-architect` 043

  18 were already `""`. The GCP job 043 (`core-ai-risk.04`) still named its course, and renderer #101 set it to
  `""`. The renderer ignores the field (#80), so the video doesn't change.
- **Reused videos:** all 19 were published after the `state/rerender.json` cutoff (22 Dec 17:28:02Z).
- **Stills:** opening (2 s) and end (last second) stills of all 19 reused jobs were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills 2,<end> --no-voice`.
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle.
  - End cards say "Thanks for learning with us / See you in the next lesson".
  - No course name appears.
  - A search of the 19 narrations and scene texts for
    `this course|GH-\d+|AIF-C01|AIP-C01|exam prep|next section|Agentic Architect` found nothing.

  ![Reused lessons, stills 1](screenshots/cb17-reused-stills-1.png)
  ![Reused lessons, stills 2](screenshots/cb17-reused-stills-2.png)

## Mock tests

- **Writing:** both practice exams were written in the session and saved with `tools/ingest_answers.py --mock`,
  which runs the stage's checks; exam 2 is checked against exam 1 for repeats.
  - Each part has the right number of Choose-two questions: 12 per exam.
  - No correct option is the longest.
  - Every reference page was fetched to confirm it exists.
- **Independent accuracy review:** 150 of 150 questions read and 2 changed.
  - SNS: "SNS standard topic", because FIFO topics do have archive and replay.
  - CountTokens: "a model that supports token counting", because some cross-Region-only Claude models don't.
- **Pack:** `mock-tests/aws-generative-ai-developer-professional.json` has 150 questions. 151 reference links were
  checked and 0 were dropped. The backend `validate()` reports 0 errors.
- **`import_mock_tests` (after wm-lms #289):**
  - `FILL` added the official URL, duration, questions, fee and delivery to the existing certification.
  - It created a new pack: AIP-C01 › Practice Exam 1 and Practice Exam 2, 75 questions each.
- **API:** `GET /api/mock-tests/for-course/fe10b267-…` returns the AIP-C01 pack (2 exams, 150 questions, pass
  75%), so the course is linked to the certification.

## Live check (Playwright, Chromium, logged out)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/aws-generative-ai-developer-professional-exam-prep` | Coming soon, the "Practice for AIP-C01" card shows, scrollWidth 1440 = clientWidth, 0 console errors | card shows, 390 = 390, 0 errors |
| A lesson ("Amazon Bedrock inference options") and a lab ("Turn on invocation logging and query it") | redirect to `/login` while logged out, 1440 = 1440, 0 errors | same, 390 = 390, 0 errors |
| `/mock-tests/aws-generative-ai-developer-professional` | AIP-C01 pack page, 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| `/certifications/aws-generative-ai-developer-professional` | course and practice tests listed, 1440 = 1440, 0 errors | 390 = 390, 0 errors |

![Course, desktop](screenshots/cb17-course-desktop.png)
![Course, iPhone 13](screenshots/cb17-course-iphone13.png)
![Pack page, desktop](screenshots/cb17-pack-desktop.png)
![Pack page, iPhone 13](screenshots/cb17-pack-iphone13.png)
![Certification, desktop](screenshots/cb17-cert-desktop.png)
![Certification, iPhone 13](screenshots/cb17-cert-iphone13.png)

## Videos

- **Claims:** `claim_video_lessons aws-generative-ai-developer-professional-exam-prep` claimed 68 lessons.
- **Rendering:** the queue was idle after another session's run (51305812887) finished. I then dispatched one
  daily run by hand (51333447520, limit 100, 23 Dec 12:34 UTC). It published all 68 new lessons by 13:26 UTC.
- **Reused lessons:** all 19 were already published after the re-render cutoff, with `course_title: ""`.
- **Jobs changed in renderer #100** (`.08`, `aws-ai.12`, `.16`): rendered after that PR merged, so no re-render
  was needed.
- **Result:** `state/published.json` has all 87 lessons. The live catalogue shows a duration on 87 of 87
  lessons, about 6.9 hours of video in all.

## Published

- **Dry run** (run 51343900977): `set_course_price_and_publish aws-generative-ai-developer-professional-exam-prep 149 publish`
  reported price 0.00 -> 149 INR and Coming soon -> Published.
- **Applied** (run 51345020867, with `--apply`): saved, and one launch announcement was sent.
- **Live check after publishing** (logged out, about 2 minutes later):
  - The course page returns 200 on desktop 1440 and iPhone 13.
  - No horizontal scroll (scroll width 1440/1440 and 390/390) and 0 console errors.
  - The page shows ₹149, no Coming soon, "87 video lessons (6 hr 53 min)", 15 labs, 16 quizzes (160 questions)
    and the "Practice for AIP-C01" card.
- **URL:** https://webmagicinformatica.com/courses/aws-generative-ai-developer-professional-exam-prep

![Published course, desktop](screenshots/cb17-published-desktop.png)
![Published course, iPhone 13](screenshots/cb17-published-iphone13.png)

## Open notes

- **Left out of the mock tests:** reviewers and writers left out details they couldn't confirm as current. These were:
  - the length of the Legacy period under the new model lifecycle policy
  - the name of the Organizations-level guardrail enforcement
  - Kiro, which has no aws.amazon.com page to cite
  - the "Amazon Quick Sight" / "AWS Quick Sight" naming
- **AgentCore Evaluations:** "online evaluation of live traces" is taken from the research notes. It was not
  re-checked against a docs page.
