# Test report: CB18 "Azure AI Fundamentals (AI-901) Exam Prep"

Course: `azure-ai-fundamentals-ai-901-exam-prep`. Content: wm-content PR #33. Mock pack and plan: wm-lms #285 (BLUEPRINT
v52), tracker CB18-00..10. Written in-session in the generator's formats; the paid Curriculum and `mock` workflows and
the API key were not used.

## Exam basis

- The AI-901 study guide ("skills measured as of 15 April 2026") is transcribed in wm-content
  `generator/inputs/exam-guides/`, and research notes with sources are in `generator/inputs/research/`. Both were read
  23 Dec 2026.
- The exam has two domains:
  - Identify AI concepts and capabilities: 40–45%.
  - Implement AI solutions by using Microsoft Foundry: 55–60%.
- Pass mark 700. AI-900 retired 30 Jun 2026.
- Current names are used throughout: Microsoft Foundry, Foundry Tools, Foundry Agent Service, Azure Language, Speech
  and Vision in Foundry Tools, Content Understanding, and guardrails.
- Retired items are taught as retired: the Assistants API and `azure-ai-inference` (Aug 2026). Chat Completions is not
  retired.

## Content checks

- `python3 tools/validate.py --renderer .renderer`: 0 errors, 0 warnings, after each merge of main as well.
- `python3 -m tools.curriculum check azure-ai-fundamentals-ai-901-exam-prep`: 0 problems. Unit tests pass.
- Bundle:
  - 11 sections.
  - 57 lessons: 18 reused from the library, 16 new shared `az-ai.01`–`.16` (course-neutral) and 23 course-only.
  - 13 labs, all in one Foundry project in the learner's own subscription, using the portal plus Python in Azure Cloud
    Shell. Each lab has a cost note and a clean-up step.
  - 11 quizzes (110 questions).
- Import dry run on PR #33: 39 lessons new, 18 shared by key, 13 labs, 11 quizzes, 11 sections, 110 questions.
- Live data: the course was an empty Coming-soon shell with no lessons, so no learner records were touched. The merge
  import (run 51278626366) printed the same counts.

## Independent reviews and fixes

Agents that did not write the content reviewed it. Every finding was fixed before the merge.

**Review 1 (sections 1–6), 9 findings:**
- `az-ai.08` said Chat Completions was retired. Corrected: only the Assistants API and `azure-ai-inference` were.
- A garbled Batch deployment paragraph in `az-ai.06` was rewritten.
- A scene title in lesson `.01` didn't match. Fixed.
- Lab 05-1 assumed Cloud Shell files persist. It now recreates them.
- Labs 05-1 and 06-2 now note that a role assignment needs Owner or User Access Administrator.
- Quiz 05 Q10 used a key on the project endpoint. The project endpoint is Entra ID only; keys work on the OpenAI v1
  endpoint.
- Quiz 04 Q9 called max output tokens a deployment setting. Fixed.
- Quiz 05 Q2's explanation referred to an option by its position. Fixed.
- Answer positions in quizzes 01–06 were rebalanced.

**Review 2 (sections 7–11), 7 findings:**
- Image generation code now uses the OpenAI v1 endpoint with an Entra token provider (lab 09-1, `.17`, `az-ai.15`).
- Voice Live is billed by tokens, not by minutes.
- Notes on the rights needed for role assignment were added to labs 09-1 and 10-2.
- Quiz 11 Q2 had two defensible answers and was replaced.
- Answer positions were rebalanced in quizzes 08, 09 and 11 and in the in-video quizzes.
- Lab 10-1's clean-up now covers the Content Understanding default deployments.

## Practice exams (CB18-08)

- The pack `azure-ai-fundamentals-ai-901` has two practice exams of 45 questions in 45 minutes, by the current
  domain weights: 19 questions on concepts and 26 on Foundry per exam.
- Answer positions are balanced, and each exam has a few "choose two" questions.
- An independent accuracy review of all 90 questions fixed 9:
  - The `prebuilt-callCenter` stem and explanation now match the documented output.
  - A duplicate across the two exams was replaced with a question on saving `images.generate` output.
  - A `reasoning_effort` stem was made unambiguous.
  - A preview-app explanation no longer claims sharing.
  - In four questions the key was the longest option; a distractor was lengthened in each.
- The facts the writers had flagged as less certain were checked against Learn and kept.
- Reference links: 28 checked, none dropped.
- `app.services.mock_import.validate`: no errors.
- `import_mock_tests` (run 51280742690):
  - AI-901 › Practice Exam 1: 45 questions.
  - AI-901 › Practice Exam 2: 45 questions.
  - The exams were updated in place under the same titles, so no exam was added or removed.
  - Empty certification facts were filled (description, official URL, questions, fee, delivery).
  - The course is linked to the certification.

## Renders and course names in videos (CB18-06, CB18-07)

- Renderer sync PR #96: 39 new jobs, all with `course_title: ""`. The slug was appended to `jobs/order.txt` after the
  existing courses. Merged.
- `claim_video_lessons azure-ai-fundamentals-ai-901-exam-prep`: 39 lessons claimed.
- All 57 lesson ids on the live course page have a renderer job, and all 57 jobs have `course_title: ""`.
- The 18 reused lessons' jobs are in other courses' folders: 4 under `aws-certified-ai-practitioner-exam-prep`, 6 under
  `github-actions-gh-200-exam-prep` and 8 under `github-copilot-gh-300-exam-prep`. They were re-rendered after the
  P10-43 cutoff (CB3-07), so their published videos match these jobs.
- **Stills (P10-42):** opening (2 s) and end (last second) stills of all 18 reused jobs were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills 2,<end> --no-voice`.
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle.
  - End cards say "Thanks for learning with us / See you in the next lesson".
  - No course name appears.
  - A search of the 18 narrations and scene plans for
    `this course|GH-\d+|AIF-C01|Copilot|GitHub Actions|Bedrock|exam prep|next section|AI-90\d` found nothing.

  ![Reused lessons, stills 1](screenshots/cb18-reused-stills-1.png)
  ![Reused lessons, stills 2](screenshots/cb18-reused-stills-2.png)

- Daily run 51305812887 (hand-dispatched, limit 100): all 39 AI-901 video jobs succeeded, and `state/published.json`
  holds 39 of 39. A re-run of `claim_video_lessons` (run 51333052297) claimed 0. The 18 reused lessons already had their
  videos.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | Coming soon, "Notify me"; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 (by id) | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Coming soon, iPhone 13](screenshots/cb18-pre-course-iphone13.png)

## Publish (CB18-10)

`set_course_price_and_publish azure-ai-fundamentals-ai-901-exam-prep 149 publish`:
- The dry run (51333136857) printed "price 0.00 -> 149 INR; status COMING_SOON -> PUBLISHED; launch announcement".
- `--apply` (51333252290) printed "saved; 1 launch announcement(s) sent".
- 57 lessons puts the course in the large size band, so it gets the large price, ₹149.

After the 5-minute public cache:

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹149 "Buy just this course", "Log in to enroll", no Coming soon, 70 lesson and lab links, "57 video lessons (4 hr 22 min), 13 guided hands-on labs, 11 quizzes (110 questions)"; 1440 = 1440; 0 errors | same; 390 = 390; 0 errors |
| Lesson 01 | opens logged out (section 1 is a free preview); 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 | opens logged out, "Free preview" badge, overview and steps; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

Not checked: paid lessons and labs from inside, because there is no learner test login (as for CB1 and CB13).

![Published, desktop](screenshots/cb18-post-course-desktop.png)
![Published, iPhone 13](screenshots/cb18-post-course-iphone13.png)
![Lab 01-1, logged out, iPhone 13](screenshots/cb18-post-lab-iphone13.png)
