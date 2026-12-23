# Test report: CB16 "Generative AI on AWS: Amazon Bedrock in Practice"

Course: `generative-ai-on-aws-bedrock`. Content: wm-content PR #32. Plan: BLUEPRINT v59, tracker CB16-00..10.
I wrote it in this session in the generator's formats. The paid Curriculum and `mock` workflows and the API key were
not used.

## Research basis

The AWS documentation was read on 23 Dec 2026. Current changes are taught as current:

- Bedrock Agents is now "Agents Classic" and has been closed to new accounts since 30 Jul 2026. New agents are built
  with the AgentCore harness or with code-defined agents (Strands).
- **Managed Knowledge Bases** are created, synced and tested under Amazon Bedrock AgentCore > Built-in tools. They
  always use hybrid search. Retrieve uses `managedSearchConfiguration` and typed metadata filters.
- The new console has a Workbench. bedrock-runtime offers OpenAI-compatible and Anthropic Messages APIs.
- Bedrock API keys exist, but they don't work for Retrieve or RetrieveAndGenerate.
- Serverless models are enabled by default, and service tiers exist.
- Prompt Management prompts have versions but no aliases.
- A guardrail checks the system prompt only when it is wrapped in `guardContent`. Automated Reasoning checks return
  valid, invalid, satisfiable or translation ambiguous.
- Nova 2 Lite reasoning puts a `reasoningContent` block first. The code joins the text blocks rather than reading
  `content[0]`.

## Content checks

- `python3 tools/validate.py --renderer .renderer`: 0 errors. Unit tests (`tools/tests`) pass.
- Bundle:
  - 10 sections.
  - 49 lessons: 15 reused from the library and 34 course-only.
    - Reused: `aws-ai.04/.05/.06/.08/.09`, `core-ai.03`, `core-ai.05`–`.12` and `core-ai-risk.02`.
    - No new shared keys. CB17 owns `aws-ai.10`–`.19`, as agreed.
  - 13 labs, all in the learner's own AWS account (console and CloudShell, us-east-1, Nova models). Each lab has a cost
    note and a clean-up step, and lab 10-2 tears everything down.
  - 10 quizzes (100 questions).
- Import dry run on PR #32 for this course:
  - 34 lessons new and 15 shared by key.
  - 13 labs, 10 quizzes, 10 sections, 100 questions.
  - Six other courses showed "would update" through the safe in-place import, with their videos kept, because they
    share lesson meta.
- Live data: the course was a Coming-soon shell with no sections, so no learner records were touched. The merge import
  (run 51273740303) printed the same counts.

## Independent reviews and fixes

Two agents that did not write the content reviewed it, split by sections. Every finding was fixed before the merge.

**Review 1 (sections 1–5):**
- The managed Knowledge Base console path and API were wrong. Corrected to `managedSearchConfiguration`, typed metadata
  and managed chunking options, in lessons .13 and .15 and labs 05-1 and 05-2.
- Corrected the model lifecycle periods (legacy notice is usually 6 months, 45 days for some models).
- Fixed the root-user example.
- Lab 03-2 could raise a NameError: moved the definition.
- The OpenAI-compatible example now uses a model that supports Chat Completions (`openai.gpt-oss-120b-1:0`).
- Structured outputs field corrected to `outputConfig.textFormat`.
- Removed prompt aliases, which don't exist.

**Review 2 (sections 6–10):**
- AgentCore harness CLI corrected: `agentcore create` / `add harness` flags, session IDs of 33–100 characters, no actor
  flag, and managed memory by default (lesson .18, lab 06-2).
- Corrected the claim about guardrails and system prompts, and the `GuardrailIdentifier` condition notes (.22, .30).
- Corrected the Automated Reasoning result names (.23).
- Added a Python 3.10 note (.17) and fixed the alarm name (.31).
- Removed invented prices (labs 10-1, 08-1).
- Lab 10-2 clean-up now covers both Knowledge Base paths, SNS, memory, IAM roles and folders.
- Lab 06-1 sets `KB_SEARCH`.
- Fixed quiz 09 Q2.

**My own pass:** Nova code read `content[0]["text"]`, which breaks when a reasoning block comes first. It now joins the
text blocks (labs 03-1, 03-2, 04-1 and lessons .22, .33).

## Videos

- Renderer PR #94 (content-sync) merged with 34 jobs, all with `course_title: ""`. The course was added to
  `jobs/order.txt`.
- `claim_video_lessons` (run 51274960757) claimed the 34 lessons for 7 days.
- I started `daily` runs (limit 100) by hand, and only when no `daily` run was pending or running.
  - Run 51297807030 published 31 videos and run 51305812887 published 3. They finished between 11:31 and 12:30 UTC.
  - The 34 new videos run 172 minutes in total.
- The read-only Video report (wm-content run 51333565667) shows 49/49 lessons with a video, 13 labs, ready = yes.
- The 15 reused lessons already had course-neutral videos: their jobs have `course_title: ""`, and they were published
  after the re-render cutoff.

## Every video names no course (P10-41/42)

Contact sheets of opening and end stills were rendered locally from the jobs. They cover the 15 reused lessons plus new
lessons 1, 18 and 34:

- [`cb16-stills-1.png`](screenshots/cb16-stills-1.png)
- [`cb16-stills-2.png`](screenshots/cb16-stills-2.png)
- [`cb16-stills-3.png`](screenshots/cb16-stills-3.png)

Title cards show only the brand, the lesson title and the subtitle; some carry official AWS logo files, which P10-45
allows. End cards say "Thanks for learning with us" or "Next: …". No course name appears. Lesson 1's title says "how
this course works", which names no course.

## Publishing

`set_course_price_and_publish generative-ai-on-aws-bedrock 129 publish`:

| Run | Mode | Result |
|---|---|---|
| 51334534592 | Dry run | Price 0.00 → 129 INR; COMING_SOON → PUBLISHED; launch announcement |
| 51334750563 | `--apply` | Saved; 1 launch announcement sent |

₹129 is the medium band (35–50 lessons).

## Live checks (after the 5-minute cache)

| Page | Device | Status | Horizontal scroll | Console errors | Notes |
|---|---|---|---|---|---|
| Course page | Desktop 1440 | 200 | none (1440 = 1440) | 0 | No Coming soon. "Buy just this course ₹129". The ₹199 on the page is the linked mock test |
| Course page | iPhone 13 | 200 | none (390 = 390) | 0 | Same |
| Lesson 1 (free preview) | Desktop 1440 | 200 | none | 0 | Video player 5:03 with chapters, CC, Overview |
| Lesson 1 (free preview) | iPhone 13 | 200 | none | 0 | Same |
| Lab 01-1 (free preview) | Desktop 1440 | 200 | none | 0 | Guide renders: goal, cost, steps |
| Lab 01-1 (free preview) | iPhone 13 | 200 | none | 0 | Same |

Screenshots: `screenshots/cb16-{course,lesson,lab}-live-{desktop,iphone13}.png`. The pre-publish course page is in
`cb16-course-{desktop,iphone13}.png`.

## Left for the owner

CB16-10: the shared lesson `aws-ai.07` (AIF-C01) still presents Bedrock Agents as open to everyone. It is not reused
here; refreshing it is a separate item.
