# Test report: CB19 "Microsoft Azure AI Apps and Agents Developer (AI-103) Exam Prep"

Course: `azure-ai-apps-and-agents-developer-ai-103-exam-prep`. Content: wm-content PR #46. Mock pack and tracker:
wm-lms #319, plan BLUEPRINT v56 (#307), tracker CB19-00..10. Written in-session in the generator's formats; the paid
Curriculum and `mock` workflows and the API key were not used.

## Exam basis

- The AI-103 study guide ("skills measured as of 16 April 2026") is transcribed in wm-content
  `generator/inputs/exam-guides/`; research notes with sources are in `generator/inputs/research/`. Read 23 Dec 2026.
- Exam: "Developing AI Apps and Agents on Azure", for Microsoft Certified: Azure AI Apps and Agents Developer
  Associate. It replaced AI-102 (retired 30 Jun 2026). Five domains:
  - Plan and manage an Azure AI solution: 25–30%.
  - Implement generative AI and agentic solutions: 30–35%.
  - Implement computer vision solutions: 10–15%.
  - Implement text analysis and speech solutions: 10–15%.
  - Implement information extraction solutions: 10–15%.
- 100 minutes, pass mark 700; the price varies by country and is never quoted.
- Current names throughout: Microsoft Foundry, Foundry Tools, Foundry IQ (Azure AI Search), Foundry Agent Service,
  Microsoft Agent Framework, Content Understanding, guardrails. Retired items are taught as retired: the Assistants
  API, `azure-ai-inference`, Foundry visual workflows, and Azure Vision Image Analysis (deprecated).

## Content checks

- `python3 tools/validate.py --renderer .renderer`: 0 errors, 0 warnings, also after merging main.
- `python3 -m tools.curriculum check azure-ai-apps-and-agents-developer-ai-103-exam-prep`: 0 problems. Unit tests
  pass.
- Bundle:
  - 13 sections.
  - 87 lessons: 29 reused from the library, 15 new shared `az-ai.17`–`.31` (course-neutral) and 43 course-only.
  - 17 labs in one Foundry project in the learner's own subscription, using the portal plus Python in Azure Cloud
    Shell (keyless with Microsoft Entra ID; the Speech lab keeps its key in a shell variable only). Each lab has a cost
    note and a clean-up step; the last lab deletes the resource group and the Cloud Shell storage.
  - 13 quizzes (130 questions).
- Import dry run on PR #46: 58 lessons new, 29 shared by key, 17 labs, 13 quizzes, 13 sections, 130 questions. The
  merge import printed the same counts.
- Live data before the replace (`course_learner_records`, run 51330054772): Coming soon, ₹0, 0 sections, lessons,
  quizzes and labs; 0 enrolments, orders, progress, bookmarks, notes, ratings, posts, quiz attempts and lab progress.
  No learner records were touched.

## Independent reviews and fixes

Agents that did not write the content reviewed it, split by sections. Every finding was fixed before the merge.

**Review 1 (sections 1–7), 14 findings, among them:**
- Lab 01-1 used an ephemeral Cloud Shell, so files would be lost between labs. It now mounts storage and saves the
  environment variables in the venv's activate script.
- Lab 06-2's "delete the last three lines" edit left a syntax error. The invented answer is now behind a flag.
- Tracing code in a lesson lacked `AZURE_EXPERIMENTAL_ENABLE_GENAI_TRACING=true` before `instrument()`. Fixed.
- Content credentials (C2PA) are documented for images. Video is now hedged.
- Three Try-it steps used resources that later labs create. They are now conditional or self-contained.
- The role assignment uses the Foundry User role ID while the renamed role names roll out.
- Two quiz explanations were corrected.

**Review 2 (sections 8–13), 17 findings, among them:**
- Quiz 13 Q2 had two defensible answers (Data Zone Standard also breaks "one region"). It was replaced.
- `SEARCH_ENDPOINT` is now saved for later sessions.
- The final clean-up deletes the Cloud Shell storage.
- Semantic ranker plans now match Learn (Settings > Premium features; the Free plan on every tier).
- Content Understanding facts were corrected: analyzer IDs may contain hyphens, and tables come back as HTML by
  default.
- With gpt-image the mask is guidance, not a pixel-exact guarantee.
- A made-up price was removed.
- Per-domain question counts in the final reviews are marked as estimates.

**Follow-up from the mock review:** two Foundry changes from December were carried into the lessons and quiz 03.
- Every agent now gets a stable endpoint and its own Entra agent identity when it is created. Publishing means
  sharing to Teams and Microsoft 365 Copilot, and agent applications are legacy.
- The keyless Azure AI Search tool needs Search Index Data Contributor and Search Service Contributor on the Foundry
  account's identity. The knowledge base (MCP) keeps Search Index Data Reader on the project identity.

## Practice exams (CB19-08)

- Pack `azure-ai-apps-and-agents-developer-ai-103`: two practice exams of 50 questions in 100 minutes, pass mark 70%,
  by domain weight: 14/16/7/7/6 questions per exam. Some questions are "choose two".
- An independent accuracy review of all 100 questions fixed 16:
  - Search-tool roles (three questions).
  - The new agent object model.
  - Five near-duplicates, replaced with language detection, document translation, blob deletion detection,
    `prebuilt-videoSearch` and code interpreter questions.
  - One invented number.
  - Seven questions where the key was clearly the longest option.
- Reference links: 61 checked, none dropped.
- `import_mock_tests` (run 51347724524):
  - New certification "Microsoft Certified: Azure AI Apps and Agents Developer Associate", published.
  - The course is linked to it (Exam prep).
  - AI-103 › Practice Exam 1: 50 questions.
  - AI-103 › Practice Exam 2: 50 questions.

## Renders and course names in videos (CB19-06, CB19-07)

- Renderer sync PR #104 has 58 new English jobs, no Hindi, all with `course_title: ""`. The slug was appended to
  `jobs/order.txt` after the existing courses. Merged.
- `claim_video_lessons azure-ai-apps-and-agents-developer-ai-103-exam-prep` (run 51347359323): 58 lessons claimed.
- The 29 reused lessons' jobs are in other courses' folders and all have `course_title: ""`:
  - 15 under `azure-ai-fundamentals-ai-901-exam-prep`;
  - 6 under `github-actions-gh-200-exam-prep` (the exam-skills lessons; the other GH courses' copies are separate
    lessons);
  - 3 under `aws-certified-ai-practitioner-exam-prep`;
  - 4 under `github-copilot-gh-300-exam-prep`;
  - 1 under `google-cloud-professional-agentic-architect-exam-prep`.
- **Stills (P10-42):** opening (2 s) and end (last second) stills of all 29 reused jobs were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills 2,<end> --no-voice`.
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle.
  - End cards say "Thanks for learning with us / See you in the next lesson".
  - No course name appears.
  - A search of the 29 narrations and scene plans for course names and exam codes found only the product name
    "Microsoft 365 Copilot".

  ![Reused lessons, stills 1](screenshots/cb19-reused-stills-1.png)
  ![Reused lessons, stills 2](screenshots/cb19-reused-stills-2.png)

- **Renders (CB19-06):** I dispatched the renderer `daily` workflow by hand (limit 100), and only when no other
  `daily` run was pending or queued.
  - Run 51348176669 published 51 of the 58 new lessons. Run 51356884000 (dispatched by another session in the
    queue) published the other 7.
  - All 58 are in the renderer's `state/published.json` as uploaded videos (about 4 hr 44 min). The 29 shared
    lessons already had their videos.
  - No more runs were needed.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | Coming soon, no lesson links; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |

![Coming soon, iPhone 13](screenshots/cb19-pre-course-iphone13.png)

## Publish (CB19-10)

`set_course_price_and_publish azure-ai-apps-and-agents-developer-ai-103-exam-prep 149 publish`:
- The dry run (51390618664) printed "price 0.00 -> 149 INR; status COMING_SOON -> PUBLISHED; launch announcement
  (waitlist email and push)".
- `--apply` (51390730441) printed "saved; 1 launch announcement(s) sent".
- With 87 lessons the course is in the large size band, so it costs ₹149.

After the 5-minute public cache:

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹149, "Log in to enroll", no Coming soon, 105 lesson and lab links, "87 video lessons (6 hr 59 min)", "17 guided hands-on labs", "13 quizzes"; 1440 = 1440; 0 errors | same; 390 = 390; 0 errors |
| Lesson 01 | opens logged out (section 1 is a free preview), "Free preview" badge; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01 (first lab link, section 1) | opens logged out, "Free preview" badge, overview and steps; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| `/certifications` | lists "Microsoft Certified: Azure AI Apps and Agents Developer Associate"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

The only uses of "free" on the course page are "Free preview" and "Take the free readiness check". The course
itself is never called free.

Not checked: paid lessons and labs from inside, because there is no learner test login (as for CB18).

![Published, desktop](screenshots/cb19-post-course-desktop.png)
![Published, iPhone 13](screenshots/cb19-post-course-iphone13.png)
![Lesson 01, logged out, iPhone 13](screenshots/cb19-post-lesson-iphone13.png)
![Lab, logged out, iPhone 13](screenshots/cb19-post-lab-iphone13.png)
