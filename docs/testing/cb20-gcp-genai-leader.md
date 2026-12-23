# Test report: CB20 "Google Cloud Generative AI Leader Exam Prep"

Course: `google-cloud-generative-ai-leader-exam-prep`. Content: wm-content PR #42 (course) and #44 (mock pack). Plan,
pack and tracker: wm-lms #304 (BLUEPRINT v54) and #318, and this PR; tracker CB20-00..10. Everything was written
in-session in the generator's formats, with at most one subagent at a time. The paid Curriculum and `mock` workflows
and the API key were not used.

## Exam basis

- Google's certification page and the exam guide were read on 23 Dec 2026. The guide is transcribed in wm-content
  `generator/inputs/exam-guides/`, and research notes with sources are in `generator/inputs/research/`.
- The exam has four sections:
  - Fundamentals of gen AI: about 30%.
  - Google Cloud's gen AI offerings: about 35%.
  - Techniques to improve gen AI model output: about 20%.
  - Business strategies for a successful gen AI solution: about 15%.
- Exam facts: 90 minutes, 50–60 questions, US$99, in English, Japanese and Spanish, valid for 3 years. No coding is
  needed.
- The course uses the 2026 product names:
  - Gemini Enterprise Agent Platform (formerly Vertex AI, renamed 22 Apr 2026).
  - Agent Studio, Agent Search and Agent Platform AutoML.
  - Gemini Notebook (formerly NotebookLM, renamed 16 Jul 2026).
  - Gemini Enterprise, which absorbed Agentspace.
  - CX Agent Studio.
- Where the exam guide still uses an older name ("Gemini Advanced", "Customer Engagement Suite"), lesson `.03` maps
  the old name to the new one. No Gemini version numbers are taught.

## Content checks

- `python3 tools/validate.py --fix` and `--renderer`: 0 errors, 0 warnings. `python3 -m tools.curriculum check`:
  0 problems. Unit tests: OK (4 skipped). All of these were run again after the review fixes.
- Bundle:
  - 14 sections.
  - 59 lessons: 17 reused from the library, 5 new shared Google lessons `gcp-ai.06`–`.10` (course-neutral) and
    37 course-only lessons.
  - 10 labs: browser labs with the Gemini app, Gemini Notebook and Google AI Studio; one console lab in the
    learner's own Google Cloud trial project, with a budget alert and clean-up; and document labs that build one gen
    AI business case.
  - 14 quizzes (140 questions).
- Import dry run on wm-content #42: 42 lessons new, 17 shared by key, 10 labs new, 140 questions, 2 free previews.
- Live data before the import: the course was an empty Coming-soon shell (0 sections, 0 enrolments), so no learner
  records were touched and nothing was replaced. After the merge the API shows 14 sections, 59 lessons, 10 labs and
  14 quizzes, still Coming soon.

## Independent reviews and fixes

Agents that did not write the content reviewed it, split by sections. Every finding was fixed in the answers and
ingested again with `--force` before the merge.

**Review 1 (sections 1–7), 9 findings:**
- Lesson `.01` gave two different study-hour figures. Made consistent.
- Lessons `.09`, `.11` and `.13` repeated narration. Rewritten.
- Empty bullet scenes in `.08`, `.11` and `gcp-ai.06` were filled.
- The model families in `gcp-ai.06` were corrected.
- The Gemini Enterprise wording in `.10` was fixed.
- Quiz fixes: quiz 07 Q10's explanation, a giveaway in quiz 02 Q10, weak distractors in quiz 05 Q5, and an
  over-softened stem in quiz 04 Q4.

**Review 2 (sections 8–14), 9 findings:**
- Lesson `.32` and lab 13-1 now say that agents get their own Agent Identity, not a service account.
- Lesson `.27` had a duplicated sentence and a weak line. Fixed.
- Lesson `.29` stated the suite membership wrongly. Corrected.
- Step 4 of the "Try it" in `gcp-ai.07` was fixed.
- Lab 10-1 got an empty-reply tip, and lab 11-1 handles a licence count of 0.
- Lesson `.34` no longer equates tokenisation with pseudonymisation.
- Giveaways were removed from quiz 13 Q2 and Q4 and from quiz 11 Q6.

## Practice exams (CB20-08)

- The pack `google-cloud-certified-generative-ai-leader` has two practice exams of 50 questions in 90 minutes, by the
  domain weights: 15, 17, 10 and 8 questions per exam.
- An independent accuracy review of all 100 questions found 6 problems, all fixed:
  - near-duplicates across the exams (energy and bank scenarios, rail strikes, multimodal);
  - a misdefined metaprompting distractor;
  - recycled answer keys;
  - a Veo clip length that was stated as fixed.
- Reference links: 84 checked, none dropped. `app.services.mock_import.validate`: no errors.
- `import_mock_tests` (run 51346267086) printed:
  - "Generative AI Leader › Practice Exam 1: 50 questions".
  - "Generative AI Leader › Practice Exam 2: 50 questions".
- The certification page now shows the exam's facts ("USD 99 (plus tax where applicable)", duration, questions) and
  links the course.
- Google publishes no pass mark, so the pack leaves `pass_percent` empty and the site shows its practice default
  of 72%, as for the other two Google packs.

## Renders and course names in videos (CB20-06, CB20-07)

- Renderer sync PR #102 (shared with CB23): 42 new jobs, all with `course_title: ""`. The slug is in `jobs/order.txt`
  after the existing courses. Merged.
- `claim_video_lessons google-cloud-generative-ai-leader-exam-prep` (run 51341282201): 42 lessons claimed.
- **Reused lessons:** the 17 reused lessons' jobs live in other courses' folders:
  - 2 under `aws-certified-ai-practitioner-exam-prep`;
  - 5 under `github-actions-gh-200-exam-prep`;
  - 8 under `github-copilot-gh-300-exam-prep`;
  - 2 under `google-cloud-professional-agentic-architect-exam-prep`.
- All 17 videos were published after the re-render cutoff (22 Dec 17:28 UTC), so the published videos match these
  jobs.
  - 15 jobs have `course_title: ""`.
  - `gcp-ai.01` and `gcp-ai.02` still carry the Agentic Architect title. The renderer never draws `course_title`
    (`src/job.js`), so they were left unchanged, as in CB11.
- A search of the 17 narrations and scene plans (metadata fields `course_slug` and `course_url` left out) for
  `this course|GH-\d+|AIF-C01|exam prep|next section|Agentic Architect|Professional Cloud|AI Practitioner|GitHub Actions|Copilot`
  found nothing.
- **Stills (P10-42):** the opening and end stills of all 17 reused jobs were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills auto --no-voice`, taking the first and last still of
  each.
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle.
  - End cards say "Thanks for learning with us / See you in the next lesson".
  - No course name appears.
  - "The Google Cloud agent stack" (`gcp-ai.01`) shows the official Google Cloud logo from the renderer's logo
    library. This is allowed by P10-45, which bans only drawn logos.

  ![Reused lessons, stills 1](screenshots/cb20-reused-stills-1.jpg)
  ![Reused lessons, stills 2](screenshots/cb20-reused-stills-2.jpg)
  ![Reused lessons, stills 3](screenshots/cb20-reused-stills-3.jpg)

- Daily run 51341782893 (hand-dispatched, limit 100; no other `daily` run was waiting): all 42 Generative AI Leader
  video jobs succeeded, and `state/published.json` holds all 59 lesson ids of the course (42 new and 17 reused).
- A re-run of `claim_video_lessons` (run 51357236589) claimed 0. The live course API lists all 59 lessons as video,
  about 5 hours in total.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | Coming soon, "Notify me"; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Pack page `/mock-tests/google-cloud-certified-generative-ai-leader` | "2 full exams, 100 questions, 90 min per exam", free readiness check; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Coming soon, iPhone 13](screenshots/cb20-pre-course-iphone13.png)
![Mock-test pack, iPhone 13](screenshots/cb20-pack-iphone13.png)

## Publish (CB20-10)

`set_course_price_and_publish google-cloud-generative-ai-leader-exam-prep 149 publish`:
- The dry run (51357757507) printed "price 0.00 -> 149 INR; status COMING_SOON -> PUBLISHED; launch announcement".
- `--apply` (51358119976) printed "saved; 1 launch announcement(s) sent".
- 59 lessons puts the course in the large size band, so it gets the large price, ₹149.
- The free previews are lesson 1 (`.01`, the exam overview) and lab 1 (lab 01-1, the study notebook in Gemini
  Notebook).

After the 5-minute public cache:

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹149 "Buy just this course", "Log in to enroll", no Coming soon, 69 lesson and lab links, "59 video lessons, 10 guided hands-on labs, 14 quizzes (140 questions)", "Practice for Generative AI Leader" card; 1440 = 1440; 0 errors | same; 390 = 390; 0 errors |
| Lesson 01 | opens logged out, "Free preview", player 5:00; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 | opens logged out, "Free preview" badge, overview and steps; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lesson 03 (paid) | redirects to `/login`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Pack page | "Buy just this mock test · ₹199", Premium ₹499/month; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

Not checked: paid lessons and labs from inside, because there is no learner test login (as for CB1, CB13 and CB18).

![Published, desktop](screenshots/cb20-post-course-desktop.png)
![Published, iPhone 13](screenshots/cb20-post-course-iphone13.png)
![Lesson 01, logged out, iPhone 13](screenshots/cb20-post-lesson-iphone13.png)
![Lab 01-1, logged out, iPhone 13](screenshots/cb20-post-lab-iphone13.png)

## Site fix found by these checks: "4 hr 60 min"

- The course page said "59 video lessons (4 hr 60 min)". The course runs 299.85 minutes. `formatDuration` in
  `frontend/src/lib/format.ts` took the whole hours (4) and then rounded the leftover 59.85 minutes on their own,
  which gave 60.
- `formatCompactDuration` (section badges) had the same flaw, and `formatClockDuration` had it with seconds
  (59.6 s read "0:60").
- Fix (this PR): all three round the total first and then split it. An independent review found one more copy of the flaw, `formatSeconds` in `frontend/src/lib/course-studio.ts` (admin Course Studio, 119.6 s read "1:60"), fixed the same way.
  - 299.85 min now reads "5 hr" (compact "5h"); 262 min reads "4 hr 22 min"; 59.6 s reads "1:00".
  - Every other value is unchanged.
  - Typecheck and lint are clean.
- Any course whose total lands just under a whole hour was affected, not only this one.

