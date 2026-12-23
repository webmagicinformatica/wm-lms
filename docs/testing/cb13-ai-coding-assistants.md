# Test report: CB13 "AI Coding Assistants for Engineers"

Course: `ai-coding-assistants-for-engineers`. Content: wm-content PR #22. Plan: BLUEPRINT v46, tracker CB13-00..09.
Written in-session in the generator's formats; the paid Curriculum workflow and API key were not used.

## Content checks

- `python3 tools/validate.py --renderer .renderer`: 0 errors, 0 warnings.
- `python3 -m tools.curriculum check ai-coding-assistants-for-engineers`: 0 problems.
- Bundle: 9 sections, 35 lessons (27 course-only, 8 reused from the shared library), 9 quizzes (90 questions), 11 labs.
- Import dry run on PR #22: lessons new 27, shared 8, labs new 11, quizzes new 9, sections new 9, questions 90, nothing removed.
- Reused lessons (core-ai.02, .03, .05, .09, .10, .12, core-ai-risk.01, .02): their renderer jobs already have
  `course_title: ""`, so their videos name no course and need no re-render (P10-41, CB13-07).

## Labs

Every lab was run in order in a fresh copy of the `shoplite` sample repository with its reference solution,
by the writer and again by a reviewer. Stated outputs match, e.g. baseline `1 failed, 4 passed`; 04-2 `9 passed`;
05-1 `19 passed`; 07-2 `3 lines, total 24.97`; 08-1 Bandit B404/B608/B602 then "No issues identified."; 09-1 `34 passed`.

## Fact-check of 2026 product claims (primary sources, confirmed before import)

| # | Claim | Verdict | Primary source |
|---|---|---|---|
| 1 | Cursor renamed Grok Build (30 Nov 2026); rules in .cursor/rules/*.mdc; reads AGENTS.md; Cloud Agents on Premium and above | Confirmed; **Bugbot is usage-billed on individual and team plans, not a higher-plan feature** (reworded) | cursor.com (banner "Cursor is now Grok Build"), grok.com/news/cursor-is-now-grok-build, docs.grok.com/build/agents-window/rules, grok.com/pricing, cursor.com/bugbot |
| 2 | Copilot usage-based billing with AI Credits from 1 June 2026 (premium requests replaced); completions and next edit suggestions don't use credits; plans Free, Pro, Pro+, Max, Business, Enterprise | Confirmed | blog.github.com/news-insights/company-news/github-copilot-is-moving-to-usage-based-billing/, github.com/features/copilot/plans |
| 3 | "Copilot cloud agent" (formerly coding agent) | Confirmed; **paid plans only; issue assignment is in public preview; GitHub Actions is one of several environments** (reworded) | blog.github.com/changelog/2026-04-01-research-plan-and-code-with-copilot-cloud-agent/, docs.github.com/en/copilot/concepts/agents/cloud-agent/about-cloud-agent |
| 4 | Copilot Free: completions (2,000/month), chat and agent mode on limited credits, MCP, Copilot CLI; no cloud agent or code review | Confirmed | github.com/features/copilot/plans |
| 5 | Copilot CLI: `copilot`, npm (Node 22+) or gh.io installer, `/login`, approvals, `--allow-all`/`--yolo`, `-p/--prompt`, AGENTS.md, skills folders | Confirmed | docs.github.com/en/copilot/how-tos/copilot-cli/install-copilot-cli, docs.github.com/en/copilot/reference/cli-command-reference |
| 6 | Content exclusion Business/Enterprise only; not a filesystem security boundary | Confirmed | docs.github.com/en/copilot/concepts/context/content-exclusion |
| 7 | Gemini CLI stopped serving consumer accounts (free individual tier, AI Pro/Ultra) on 18 June 2026; Antigravity CLI `agy`; Gemini CLI still works with paid API keys | Confirmed | developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals, developers.googleblog.com/en/an-important-update-transitioning-gemini-cli-to-antigravity-cli/ |
| 8 | Claude Code: no free plan; reads AGENTS.md without CLAUDE.md; permission modes; commands merged into skills | Confirmed | claude.com/pricing, code.claude.com/docs/en/memory, /permission-modes, /slash-commands |
| 9 | Codex CLI from ChatGPT Plus up or API key (Free/Go list the desktop app only); sandbox modes; `codex exec`; AGENTS.md | Confirmed (Free/Go implied) | learn.chatgpt.com/docs/pricing, developers.openai.com/codex/concepts/sandboxing, /codex/cli/reference, /codex/guides/agents-md |
| 10 | MCP and AGENTS.md founding projects of the Agentic AI Foundation (Linux Foundation, 9 Dec 2025) | Confirmed | linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation |
| 11 | Veracode 2025: about 45% | Confirmed figure; **wording: "45% of code samples failed security tests (OWASP Top 10 flaws)"** (reworded) | veracode.com/blog/genai-code-security-report/ |
| 12 | USENIX Security 2025: at least 5.2% / 21.7%, 16 models | Confirmed | usenix.org/conference/usenixsecurity25/presentation/spracklen |
| 13 | METR July 2025: 19% longer, believed ~20% faster; METR has since published an update on late-2025 tools | Confirmed | metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ |
| 14 | DORA 2025: AI as an amplifier | Confirmed | dora.dev/research/2025/dora-report/ |
| 15 | Codespaces free monthly allowance, no card (usage blocked at quota) | Confirmed | docs.github.com/en/billing/concepts/product-billing/github-codespaces |

## Independent reviews (two agents, split by sections) and fixes

Sections 1–5:
- Copilot CLI sign-in in a Codespace: token precedence explained (the Codespace `GITHUB_TOKEN` does not override
  `/login`; source: GitHub "Authenticate Copilot CLI"), `/user` check added (lesson 02, lab 04-2).
- Lab 05-1: removed a VS Code setting that does not exist; `/skills list` and `/skills reload`.
- Lessons 10 and 21: Claude Code `Read()` deny rules also cover recognised shell reads such as `cat`, not a script.
- Lesson 09: permission-mode labels; lessons 08–09: safe try-it cleanup before switching branches.
- Lesson 12: prompt files not called "older"; scenes use full product names (GitHub Copilot, OpenAI Codex).

Sections 6–9:
- Lesson 15 and quiz 06: Copilot code review does not count toward required approvals by default; admins can
  enable Copilot approvals.
- Lesson 25: `claude-code-action@v1` workflow matches the official docs (Claude GitHub App, `id-token: write`,
  inline-comment tool allowed).
- Lesson 24: `copilot-setup-steps.yml` applies when the cloud agent runs on GitHub Actions.
- Lesson 20: Veracode wording aligned with the fact-check; lesson 13, labs 06-1 and 08-1: small accuracy notes.

After the fixes: validate 0 errors, check 0 problems.

## Renders

- Renderer sync PR #89 (27 CB13 jobs, all with `course_title: ""`), merged; `claim_video_lessons`: 27 claimed.
- Daily runs 51259365194 (20 videos) and 51263882024 (7 videos): all 27 CB13 video jobs succeeded. A re-run of
  `claim_video_lessons` claims 0. The 8 reused lessons already had their videos.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | Coming soon, "Notify me"; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 (by id) | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

![Coming soon, iPhone 13](screenshots/cb13-pre-course-iphone13.png)

## Publish (CB13-09)

`set_course_price_and_publish ai-coding-assistants-for-engineers 129 publish`: dry run printed
"price 0.00 -> 129 INR; status COMING_SOON -> PUBLISHED; launch announcement"; `--apply` printed "saved; 1 launch
announcement(s) sent". 35 lessons, so the medium price, ₹129.

After the 5-minute public cache:

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹129, "Log in to enroll", no Coming soon, 47 lesson and lab links; 1440 = 1440; 0 errors | same; 390 = 390; 0 errors |
| A lesson | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| A lab | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

Not checked: lesson and lab pages from inside, because there is no learner test login (as for CB1). No free preview
lesson is ticked yet; suggested to the owner: lesson 01 and lab 01-1.

![Published, desktop](screenshots/cb13-post-course-desktop.png)
![Published, iPhone 13](screenshots/cb13-post-course-iphone13.png)
![Lab, logged out, iPhone 13](screenshots/cb13-post-lab-iphone13.png)
