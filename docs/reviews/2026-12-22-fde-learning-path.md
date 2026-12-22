# Review: the Forward Deployed Engineer learning path (22 Dec 2026)

Owner's request: "review the FDE learning path". The path is the career track `forward-deployed-engineer`
(https://webmagicinformatica.com/learning-paths/forward-deployed-engineer). Tracker item: REV-FDE-01.

**Scope.** This is a review, not a rebuild:

- No live content, price or publish state was changed, and no Anthropic API credit was spent.
- Three small page bugs were fixed in the PR that adds this report (section 5).
- Everything else is a recommendation, with options for the owner to decide (sections 6 and 7).

**Sources:**

- The public API, read on 22 Dec: `/catalog/learning-paths`, `/catalog/learning-paths/forward-deployed-engineer`,
  `/catalog/courses/<slug>`, `/mock-tests` and `/subscription-plans`.
- wm-content at `ec232d8` and the renderer jobs at the head of `wm-course-renderer`.
- Playwright on the live page, desktop and iPhone 13.
- Three agents:
  - a job-ad research agent, which read 25 real FDE postings;
  - a content reviewer for the GCP course, which checked its claims against Google's documentation;
  - a code reviewer for the page fix.

**Not checked:**

- Lessons, quizzes and videos behind login. The API returns them only to signed-in learners, and Cloudflare blocks
  scripted logins (HANDOFF §2).
- For the four older courses, quality was judged from their outlines, their free preview lessons and their public
  YouTube titles. The GCP course was read in full from wm-content.

## 1. Verdict

- **The path has the right goal, but it isn't yet a Forward Deployed Engineer path.**
  - It is a good "AI builder who can deploy" path: AI Builder, Docker, AWS and Google's agent exam.
  - The thing that makes an FDE an FDE is working with customers: discovery, scoping, demos, debugging in someone
    else's environment, and handover.
  - The only course on that is the Playbook, and it is an **empty Coming-soon shell** (0 sections). That is like
    selling a "DevOps Engineer" track with no CI/CD.
- **A learner who finishes today** can build and ship an LLM application and pass a Google agent exam. They have
  never practised the customer half of the job, written Python or TypeScript beyond the labs, built an integration
  against a customer system, or touched SQL.
  - 25 of 25 job ads ask for customer work, 23 for coding and 23 for backend APIs and integrations (section 2).
- **The page undersells it and overclaims at the same time:**
  - It has no outcomes, no audience, no FAQs, no certification and no structured data.
  - It said "694 students enrolled", but 619 of those people are Docker learners. This is fixed in the PR.
  - Four of the five paid courses still say "free" in their own descriptions and SEO titles.

## 2. What FDEs actually do, and what employers ask for

**The sample.** 25 current postings: OpenAI ×3, Anthropic ×2, Palantir ×4, Cohere ×2, Scale, ElevenLabs ×2,
Decagon, Glean, Mistral ×2, Writer and Sierra. Six are India-based or India-adjacent: OpenAI Applied AI in
Mumbai/Bengaluru, Sarvam ×2, CrewAI Bengaluru, Google Cloud GenAI FDE in Bengaluru, and ElevenLabs India.

**Explainers read:**

- [Pragmatic Engineer](https://newsletter.pragmaticengineer.com/p/forward-deployed-engineers)
- [SVPG](https://www.svpg.com/forward-deployed-engineers/)
- [a16z](https://a16z.com/services-led-growth/)

The agent's notes and links for every posting are summarised below. Counts are out of 25 and could be off by about
2 either way.

| Skill cluster | Ads | Covered by the path today? |
|---|---:|---|
| Direct customer work | 25 | **No.** Only the Playbook, which is empty |
| Coding (Python 18, TypeScript/JavaScript 8) | 23 | Partly. AI Builder assumes Python; there is no Python or TypeScript course in the path |
| Backend and full stack, APIs, integrations with customer systems | 23 | **No.** Nothing on REST APIs, auth, webhooks or connecting to a CRM or ticketing system |
| Product feedback loop | 22 | No. This belongs in the Playbook |
| LLM application work | 21 | **Yes, well.** AI Builder (RAG, agents, MCP, multimodal, shipping, security) and the GCP course |
| Communication, including with executives (11) | 21 | No. This belongs in the Playbook |
| Discovery and scoping | 20 | No. This belongs in the Playbook |
| Travel or on-site work | 14 | Not a course topic; say so in the path FAQ |
| Evals | 13 | Yes. AI Builder's evaluation section, and the GCP course's domain 4 |
| Agents | 13 | Yes. AI Builder and the GCP course |
| Data, SQL and pipelines | 11 | **No** |
| Demos and prototyping | 10 | No |
| Debugging and reliability | 10 | Partly. Docker's "Production habits" and the GCP troubleshooting lessons; no Linux or networking course |
| Security, compliance and enterprise IT | 10 | Partly. AI Builder's security section and the GCP security domain |
| Cloud infrastructure, named explicitly | 5 | Yes. AWS Foundation and the GCP course. Cloud is implied in most ads, and on-prem or air-gapped work comes up (Cohere, Sarvam) |

**Seniority.**

- Most roles ask for 4–5 or more years of engineering. Lower bars: Palantir 1+, Sarvam 2–4 or 3–6, Google Cloud
  India 3.
- Entry-level roles exist, but only at a few companies (Palantir and Sierra new-grad roles). No entry-level FDE
  engineering role was found in India.
- **So this path's buyer is a working developer or cloud engineer moving into FDE, not a beginner.** That matters
  for course 1 (section 3).

**What a hiring manager wants to see (the agent's inference from the ads):**

1. A deployed end-to-end app that integrates a realistic customer system.
2. A RAG or agent system with tools, or an MCP server.
3. An eval harness showing before and after.
4. Production hardening: access control, guardrails, logging, Docker and CI.
5. A discovery-to-scope document with success metrics, a short demo and an executive summary.
6. Signs of real users.

**The path covers items 1–4 in parts and items 5–6 not at all.** No capstone ties them into one portfolio.

## 3. The courses, in the path's order

The path lists **6 courses: 5 published and 1 Coming soon**. The catalog card says "5 courses" because it counts only
published ones. The page says "6 courses · 5 available now".

| # | Course | Status | Price | Lessons · labs · quizzes | Hours | Videos | Notes |
|---|---|---|---:|---|---:|---|---|
| 1 | AI for Beginners | Published | ₹75 | 38 · 17 · 9 | 3.1 | Every lesson has a duration; **YouTube-hosted** (2 previews checked) | No-code ChatGPT, Claude and Gemini basics, then simple RAG and agents. **Its first lesson is "Learn AI From Zero, No Coding Needed: Free Course Intro"**, the path's "Watch first lesson" button, on a track for engineers |
| 2 | AI Builder: From AI Demo to Real Product | Published | ₹99 | 60 · 46 · 11 | 14.0 | YouTube-hosted | **The core of the path**, and the closest match to the ads. The capstone section has no quiz |
| 3 | Docker: Zero to Pro | Published | ₹99 | 39 · 24 (+6 practice) · 12 | 10.2 | YouTube-hosted | Strong and relevant (Sarvam asks for Docker and Linux). The "Free Hands-On Docker Course" SEO title is wrong at ₹99 |
| 4 | AWS Foundation | Published | ₹75 | 39 · 18 · **2** | 3.9 | YouTube-hosted | **12 of 14 sections have no quiz**; the "Capstone project" section has 2 labs and no lessons |
| 5 | Working With Customers: The FDE's Playbook | **Coming soon** | ₹0 | **0 · 0 · 0** | 0 | – | An empty shell: no sections and no cover image. wm-content has only `generator/inputs/courses/working-with-customers-fde-playbook.json` with `sections: []`. The catalog plan says "mostly talking-head lessons; no labs beyond case exercises" and reuses only `core-ai`. Row 13 of `curriculum-resume.md` |
| 6 | Google Cloud Professional Agentic Architect Exam Prep | Published 22 Dec | ₹149 | 53 · 17 · 10 | 10.9 | 46 own renderer jobs plus 7 shared lessons; every lesson has a duration | **No free preview lesson and no cover image.** Content grade **B+** (below) |

**"Does every lesson have its video?"**

- Every one of the 268 published lessons has a non-zero duration, which on this site means a video is attached.
- Video URLs are only served to signed-in learners, so the files themselves weren't opened.
- **Courses 1–4 still play from YouTube** (the "Dabeer AI" channel), against the 13 Dec decision (no YouTube, our own
  player). This is the open P8-27, which waits on the owner's Takeout export (Y-26).

**"Does any video name a course?"** (owner rule, 22 Dec)

- **GCP course: no.** The reviewer read the script and scene text of all 55 of its `video.json` files: no "in this
  course" and no other course's name.
  - The 46 jobs still carry `course_title`, but the renderer ignores it since #229.
  - Videos rendered before the P10-43 cutoff can still show an old title card until P10-43 re-renders them. The
    owner's GH-200 incident was one of these. Not re-checked here; P10-41/43 own it.
- **Courses 1–4: very likely yes, and outside P10-43's scope.**
  - Their YouTube titles end in the course name: "… | AI for Beginners Lecture 1", "… | AI Builder",
    "… | Docker Zero to Pro" and "… | AWS Foundation".
  - The first lesson calls itself "Free Course Intro".
  - These courses aren't in wm-content and have no renderer jobs, so **the planned re-render of 554 videos doesn't
    touch them**. Their roughly 175 videos need their own check once they move off YouTube (P8-27).

**Quality of the GCP course (B+).** One reviewer read 6 lessons, 2 full quizzes (20 questions) and 2 labs, and
checked 8 facts against official Google documentation.

- **Correct:**
  - The exam facts: two parts, 2 h, 50–60 questions, $200, valid 1 year.
  - Agent Runtime (formerly Agent Engine) and the "Agent Platform" naming.
  - The Model Armor endpoints, filters and confidence levels.
  - ADK `RunConfig.max_llm_calls`.
  - The `agents-cli deploy` targets.
  - The cosine-similarity numbers.
- **Quizzes:** no wrong answer keys, with good distractors.
- **Strengths:** troubleshooting by symptom, measuring retrieval before blaming the model, and one support-desk agent
  carried through every lab. This is exactly how an FDE thinks.
- **Findings:**

| Severity | Where | Issue | Fix |
|---|---|---|---|
| **High** | Lab `.04-1` step 2.1, lesson `.12`, and 16 places across lessons and labs | The default model `gemini-2.5-flash` was **retired on 16 Oct 2026** (Vertex AI model-versions page). A learner who copies the step gets "model not found", and every later lab builds on this agent | Change it to the current Flash model ID, keep the "check Model Garden" note, and add a troubleshooting line |
| Medium | `quizzes/04.json` Q10, lesson `.15` | "Agent mode vs human mode" isn't how the current Agents CLI docs describe it; they describe `-i` (interactive) and `-y` (non-interactive) | Tie it to the real flags |
| Medium | Lab `.02-1`, lesson `.04`, `.05` script | "Agent Platform Studio": the rename table says **Agent Studio** (formerly Vertex AI Studio) | Rename |
| Medium | `gcp-ai.05` | Model Armor screening for Agent Gateway and MCP traffic is presented as current; it is new or in preview | Mark it as preview |
| Low | Lesson `.35`, `gcp-ai.05`, lab `.09-1` | Principal Access Boundary for Agent Identity is in preview; the CSAM filter is missing from the filter table; the Model Armor User role isn't mentioned for the deployed service account; `$LOCATION` and `$PROJECT_ID` aren't exported in step 1 | Small edits |
| Low | `core-exam.05` (shared) | The script frames hands-on exams around CKA and LFCS. Not a course name, but off-topic here | Generalise it, or add a Google Skills example |

**Price and value.**

- The five published courses cost **₹497** bought one by one: 75 + 99 + 99 + 75 + 149.
- That is the same as **one month of Premium at ₹499**, which also includes every mock test, including the
  **Agentic Architect pack (₹199 on its own)**, plus the career tools.
- So Premium is clearly the better deal, but the page never says so. The price card shows **"₹75 · Course 1 · or
  every course with Premium"**, which reads as if the track costs ₹75.
- About 42 hours for ₹499 is fair, but the value story is missing:
  - no "₹497 if bought separately";
  - no mention of the mock-test pack;
  - no path certificate. The milestone is the generic "Path Finisher: complete any learning path".
- **A separate finding outside the path:** `/pricing` (linked from every page footer) still lists the old
  **Standard plan at ₹800/month**, with "Monthly group doubt-clearing session", next to Premium at ₹499. Its meta
  description also says "Compare … Standard and Premium".
  - Standard is one of the old monthly plans that CLAUDE.md says are switched off. It costs more than Premium for less.
  - This is a sales decision, so it wasn't changed here (decision D4).

## 4. The path page

The live page was checked on desktop at 1440 px and on iPhone 13. It returned HTTP 200 and has **no horizontal
scroll** on either.

Screenshots:

- before: `img/fde/desktop.png`, `img/fde/iphone13.png`
- after the fix, local build against the live API: `img/fde/after-desktop.png`, `img/fde/after-iphone13.png`

All 50 links return 200. `/yt` is a 302 to the channel, as designed.

| Area | Finding | Kind |
|---|---|---|
| Learner count | "694 students enrolled" counted every distinct learner of the path's courses, 619 of whom are in Docker. It isn't the people on this track | **Fixed** (now "learners in these courses") |
| Phone price tile | Said "₹75 / price" for a six-course track | **Fixed** (now "₹75 / course 1") |
| Sign-in link | Pointed to `/career-tracks/<slug>`, which only redirects back to the page | **Fixed** (goes straight to the page) |
| Overview | `outcomes`, `audience`, `prerequisites` and `faqs` are all empty, so the page has no "What you'll be able to do", no "Who it's for" and no FAQ. The admin form has all four | Quick fix (admin) |
| Certification and mock test | `certs` is empty, so the Agentic Architect certification and its ₹199 pack don't appear, though course 6 prepares for it | Quick fix (admin: attach the certification) |
| Order | The Playbook (5) sits **before** the exam course (6). The customer course should be last, or run alongside the build courses as the capstone | Quick fix (admin reorder) |
| "Watch first lesson" | Opens "Learn AI From Zero, No Coding Needed: Free Course Intro" (YouTube) on an engineer's track, and the course isn't free | Quick fix (order or optional) plus a content fix later |
| Covers | Courses 5 and 6 show "AI" and "GCP" placeholder tiles | Quick fix (admin images) |
| "Free" copy | AI for Beginners, AI Builder, Docker and AWS Foundation say "free" in their description and/or SEO title and description, yet cost ₹75–99 | Quick fix (wm-content or admin copy; the old courses aren't in wm-content) |
| SEO | The title is just "Forward Deployed Engineer \| WebMagic Informatica". The description is 70 characters and repeats the tagline. The only JSON-LD is `Organization`: no `BreadcrumbList`, no `ItemList` of courses, no `FAQPage`/`Course` | Quick fix (copy) plus code (JSON-LD, as SEO-04 did for courses) |
| Tagline | "Build AI systems side by side with customers, on their data and cloud." Good, but today nothing on the page backs it up | Copy, after the Playbook |
| Empty states | The Playbook card says "Coming soon · Notify me" with no outline, date or lesson count, so a learner can't tell what they'll get | Comes with the content build |

## 5. Fixed in this PR (small site bugs)

All three are in `frontend/src/app/learning-paths/[slug]/page.tsx` and apply to every learning path:

1. **Learner count wording.** Paths with more than one course say "N learners in these courses"; single-course
   paths keep "students enrolled".
2. **Phone price tile.** It says "course N" when the price shown is only the first available course's price. It
   keeps "Free" for all-free paths (a reviewer's finding, fixed) and "price" otherwise.
3. **The sign-in `next` link** goes to `/learning-paths/<slug>` directly. The login page honours it through the
   two-step code too (checked by the reviewer).

**Checks:**

- `tsc --noEmit` and `eslint` pass.
- The page was rendered locally (`next dev` against the live API) and screenshotted on desktop and iPhone 13, with
  no horizontal scroll.
- An independent agent reviewed the code. It found the all-free label case, which is fixed and re-checked.

## 6. Recommendations, ranked by impact

| # | Recommendation | Why | Kind | Effort |
|---|---|---|---|---|
| 1 | **Build the Playbook course** (`working-with-customers-fde-playbook`) as a real course, not talking heads. Suggested sections: what FDEs do and how the role differs from consulting and solutions engineering · discovery calls and a written problem statement · scoping a pilot with success metrics and kill criteria · working in the customer's environment (access, VPC and on-prem, data handling, security review) · integrating with customer systems (APIs, webhooks, SQL, a mock CRM) · debugging somewhere you don't own (logs, repro, a hypothesis log) · demos that build trust · measuring value and the exec readout · handover, runbooks and the product feedback loop · **capstone: a customer case from brief to scope doc, prototype, eval report and exec readout** (the portfolio items 1–6 in section 2). Labs on the AI Builder ShopKart project so it chains | It is the role's defining skill (25/25 ads) and the only empty slot | **Content build** (as CB4–CB13: in a Claude session, no API key; reuse `core-ai`; about 35–45 lessons → ₹129) | Large |
| 2 | **Fill the path's admin fields now:** outcomes, audience ("developers and cloud engineers with 1–3+ years moving into FDE"), prerequisites (Python, Git, basic cloud), 5–6 FAQs (What is an FDE, Do I need to travel, Is this for beginners, How it maps to job ads, Premium vs buying courses, Which certification), and attach the **Agentic Architect certification** so the mock-test pack shows | Turns an empty page into a sales page in an hour | **Quick fix** (admin) | Small |
| 3 | **Reorder and mark optional:** AI for Beginners as "optional: skip if you code"; then AI Builder → Docker → AWS Foundation → **GCP Agentic Architect** → **Playbook last** (capstone). The "Watch first lesson" button then opens an AI Builder preview | The current first lesson tells engineers "no coding needed"; the capstone comes before an exam | **Quick fix** (admin order; "optional" needs a stage label) | Small |
| 4 | **Fix the retired Gemini model** in the GCP course (`gemini-2.5-flash` → the current Flash ID, 16+ places) plus the medium findings in section 3 | A ₹149 course published today whose labs fail at step 2 | Content fix (wm-content PR, safe auto-update of a published course) | Small |
| 5 | **Add the missing engineering basics to the path:** Git for Beginners (published, ₹129) or Linux: Zero to Pro (published, ₹99) now; later Python for Cloud, DevOps and AI (`intro-to-python`, still a 5-lesson ₹999 shell) and AI Coding Assistants for Engineers (CB13, in progress; Anthropic's ad expects daily use of AI coding tools) | Coding 23/25 and debugging 10/25 are under-served. Git and Linux exist today | Quick fix (attach existing courses) plus content builds already planned | Small → medium |
| 6 | **Add an integrations and data course** ("APIs, SQL and integrations for AI engineers": REST and auth, webhooks, a mock CRM and ticketing system, SQL for analytics, data cleaning, connectors via MCP), or fold it into the Playbook | Backend and integrations 23/25, data and SQL 11/25; nothing in the catalog covers it | Content build (new course) | Medium |
| 7 | **Remove the "free" claims** from courses 1–4 (descriptions, SEO titles and descriptions) | Wrong at ₹75–99, and these strings feed Google's snippets | Quick fix (admin copy; they aren't in wm-content) | Small |
| 8 | **Path SEO and value story:** a title like "Forward Deployed Engineer Course & Roadmap (2026)", a 150-character description naming the skills, `BreadcrumbList` plus `ItemList` JSON-LD, and on the price card "₹497 bought separately · all of it plus mock tests with Premium ₹499/month" | Search and conversion | Copy (admin) plus **code** (JSON-LD, price-card line) | Small |
| 9 | **Older videos:** move courses 1–4 off YouTube (P8-27, waiting on Y-26), then check their roughly 175 videos for course names and re-render or recut any that name one. Until then, list them in the P10-42 checks | Owner rules: no YouTube, no video names a course | Code plus content (already tracked) | Medium |
| 10 | **AWS Foundation quizzes:** add the 12 missing section quizzes; give the GCP course and the Playbook cover images and a free preview lesson | Consistency, and preview drives sales | Content (quizzes) plus quick fix (covers, preview flag) | Small |
| 11 | **An FDE certificate or capstone badge** for finishing the track (a "Forward Deployed Engineer" milestone with its own icon), shareable on LinkedIn like course certificates | There is no reward at track level today | Quick fix (admin milestone) or code (a real path certificate) | Small or medium |
| 12 | **Trim the overlap:** with AI for Beginners optional, the RAG, agents and MCP basics aren't taught twice. Consider making AWS Foundation and the GCP course an either/or ("pick your customer's cloud") | Shorter path, clearer for experienced learners | Quick fix (stage labels) | Small |

## 7. Decisions for the owner

| ID | Question | Options (recommended first) |
|---|---|---|
| D1 | Build the Playbook course now? | **A. Yes, next in the wave, written in a Claude session, about 40 lessons with a capstone, ₹129** · B. A shorter 15–20 lesson version first · C. Keep it Coming soon and hide it from the path until it is built |
| D2 | Change the path's course list and order? | **A. AI for Beginners optional; add Git (or Linux); GCP before the Playbook; Playbook last** · B. Order only · C. Leave as is |
| D3 | Add an integrations, APIs and SQL course? | **A. As sections inside the Playbook (cheaper; one course)** · B. A separate course later · C. No |
| D4 | The `/pricing` page shows the old Standard plan (₹800/month, "group doubt-clearing session") next to Premium | **A. Show only Premium on `/pricing` (code: hide the Trial and Standard cards; wording "every course, mock tests and career tools")** · B. Switch the Standard plan off in admin · C. Leave it |
| D5 | Claude may fill the path's admin fields (outcomes, audience, prerequisites, FAQs, certification link) and remove the "free" wording from the four paid courses? (This review was told not to change live content.) | **A. Yes, Claude drafts and applies them through the setup-script workflow** · B. Claude drafts, the owner pastes · C. No |
| D6 | Path price story | **A. Show "₹497 separately vs Premium ₹499/month" on the card (code)** · B. Leave the card as it is |
