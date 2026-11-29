# WebMagic LMS: work tracker

Updated by Claude as work starts, ships or needs you. Newest first in each section.
Last updated: 29 Nov 2026.

## Working rules (owner's instructions)

1. **Before starting any task, update this tracker** (move it to "In progress now"), then work on it.
2. **When making changes, update the necessary files** (docs, this tracker, admin help text) as part of the same change.
3. When a task ships, move it to "Shipped" with its PR number; anything that needs the owner goes to "Needs you".

## In progress now

| # | What | Status |
|---|------|--------|
| – | Nothing in progress. Waiting for your go-ahead on the proposals below. | |

## Next (in this order)

| # | What | Notes |
|---|------|-------|
| 6 | Web search for jobs beyond your company list | **Parked, needs you.** Bing Search API was retired; Azure's replacement ("Grounding with Bing" in Azure AI Foundry Agents) needs an AI Foundry project, a Bing grounding resource and an Entra ID service principal for the server (it doesn't take API keys), billed per search. Meanwhile, **Companies → Find board** adds any company's job board in a few clicks. |

## Proposed (waiting for your go-ahead)

| # | What | Notes |
|---|------|-------|
| D | Free-plan badge + "Upgrade to Premium" in header/profile menu, dashboard banner, upgrade prompts at value moments | Recommended first |
| A | AI assistant visible but locked ("Ask AI 🔒" with sample answer) for free users in every course | Needs the assistant switched on |
| E | "Jobs this course prepares you for" on course pages; lesson Career tab with "Add these skills to my CV" (AI for Premium, upgrade prompt for free) | |
| B | One Premium admin page (Members / Plan & prices / Revenue); old Trial/Standard UI hidden; one "is Premium" rule in code | |
| C | Admin menu regrouped into Overview, Learning, Learners, Revenue, Careers, Settings (one hub, one home per setting) | |
| F | Onboarding adds CTC, skill self-rating, weak areas, job-alert preference, WhatsApp, education; lands on a Career home | |

## Needs you

| What | Where |
|------|-------|
| **Review the first jobs from the feed**: approve the good ones (bulk approve works), reject the rest. Add or pause companies as you like | Admin → Careers & Sales → Job Feed & Approvals |
| Tell Claude your monthly Visual Studio credit (Azure portal → Subscriptions → Visual Studio 1 shows "credit remaining"), so the ₹8,000 budget can be matched to it | Azure portal |
| Turn on Premium Career when ready to sell | Admin → Premium & Subscriptions → Plan & prices → "Sell this plan on the site" |
| **Change the admin password now** (it was shared in chat again on 29 Nov) | Your profile |
| Optional: switch on the AI course assistant for learners | Admin → Site Features → AI assistant |
| Decide whether to unpublish the 4 sample jobs (Acme Corp, CloudNine Systems, PixelForge, NeuralWorks AI) | Admin → Jobs & Candidates |
| Tell Claude when AdSense is approved (to add ad placements) | |

## Shipped (live on webmagicinformatica.com)

| When | What | PR |
|------|------|----|
| 29 Nov | **Student area regrouped**: sidebar cut from ~19 to 10 items; hubs with tabs: **My Learning** (Courses / Paths & tracks / Bookmarks), **Career & Jobs** (Jobs for you / CV / Applications / Mock interviews), **Rewards** (Milestones / Achievements / Leaderboard). New **Paths & tracks** page: the paths, career tracks and certification tracks you're on with a progress ring, each course as a step and a Continue button; recommended tracks; explore all. "Your tracks" strip on My Learning | #PR_STUDENT |
| 29 Nov | **Apply tools for Premium**: ATS check of your CV against each job (score, matched/missing keywords, formatting checks, edits) and AI cover letter (4 tones, editable) on the job's "Am I eligible?" page; **application tracker** (Saved → Applied → Interview → Offer/Rejected, notes; saving a job adds it) with **weekly job-alert email** (Mondays 09:00 IST, matched to skills/target roles, on/off per learner); **AI mock interviews** (6 questions one at a time, each scored with feedback, overall verdict) for any role or a specific job. "(coming soon)" removed from the Premium feature list | #109 |
| 29 Nov | **Job feed from company career pages**: 26 starter companies (Greenhouse, Lever, Ashby, SmartRecruiters), read every morning; Cloud/DevOps/AI/Python roles in India or remote; duplicates dropped; closed roles unpublished; AI review (fit score, skills, experience, summary) with a daily cap; **Admin → Job Feed & Approvals** queue to approve/reject (Apply goes to the company page); Companies page with "Find board"; Feed settings; `fetch_jobs` script | #108 |
| 29 Nov | Test user `dab8106` (Dabeer Shaikh) given Premium Career until 29 Nov 2027 via `grant_premium` | (run #11) |
| 29 Nov | `docs/HANDOFF.md`: everything needed to continue from another account (rules, stack, deploy, secrets by name, local setup, feature map, admin scripts, Azure, open items, gotchas); linked from `CLAUDE.md` | #106 |
| 29 Nov | Branch clean-up: merged `claude/ai-builder-course-image` (new text-free AI Builder picture; apply with the course-images workflow), owner deleted the 20 merged branches and turned on auto-delete of merged branches | #104 |
| 29 Nov | `grant_premium` admin script + `args` input on "Run a course setup script"; docs/admin-scripts.md | #102 |
| 29 Nov | Live site connected to Azure OpenAI (owner added the key); verified by generating AI assessments for all 4 published jobs (10 questions each). Note: those 4 jobs look like sample postings (Acme Corp, CloudNine, PixelForge, NeuralWorks) | (run #10) |
| 29 Nov | Azure budgets on the Visual Studio subscription (which also runs the live site; spend 1–29 Nov ≈ ₹4,317, ~₹150/day; spending limit ON, so running out of credit stops the site): **₹8,000/month for the whole subscription** and **₹1,500/month for AI (`wm-lms-ai`)**, each emailing subscription Owners/Contributors at 50%, 80%, 100% actual and 100% forecast. Claude signed out of Azure | (Azure, no code) |
| 29 Nov | Azure OpenAI created on your Visual Studio subscription: resource `webmagic-ai` (South India, group `wm-lms-ai`), model **gpt-4.1-mini** (Global Standard, 50K tokens/min), tested OK; Claude signed out of Azure | (Azure, no code) |
| 29 Nov | Working rules added (tracker first, update files with every change), `CLAUDE.md` | #93 |
| 29 Nov | Premium Career is now *the* Premium plan: one place for on/off, 30-day and 1-year prices and the feature list shown on /premium (Admin → Premium & Subscriptions → Plan & prices). Old Trial/Standard plans and live classes/classrooms/enquiries hidden from admin while not sold | #92 |
| 29 Nov | Premium Career shown in Plans tab (first attempt, replaced by #92) | #91 |
| 29 Nov | Azure OpenAI connection in AI Models (runs all AI features on your Azure credits) | #90 |
| 29 Nov | Premium onboarding (4 steps, CV), Mock Tests admin (stats, question editor, import), admin menu regrouped + Settings page, Premium Members page | #89 |
| 29 Nov | CV upload + CV builder (4 themes, PDF, AI improve, tailor to job) | #88 |
| 29 Nov | AI job assessments, "Am I eligible?" readiness, AI job coach | #87 |
| 29 Nov | Verified skills, job matching on dashboard/courses, YouTube subscribe prompts | #86 |
| 29 Nov | Premium Career plan (₹399/mo, ₹1,999/yr), includes all mock tests + AI assistant | #85 |
| 29 Nov | AWS SAA-C03 mock-test bank (195 questions) | #84 |
| 29 Nov | Certifications grouped by vendor | #83 |
| 29 Nov | AI Models admin (Anthropic, OpenAI, Gemini, Groq, OpenRouter, DeepSeek, Mistral) | #82 |
| 29 Nov | AI course assistant (off until you switch it on) | #81 |
| 29 Nov | Referrals (2 sign-ups = 1 free mock test) | #80 |
| 29 Nov | Mock tests with exam mode, sold via Razorpay | #79 |
| 29 Nov | LinkedIn sharing for certificates | #78 |
| 29 Nov | Self-paced mode (live training off), "Designed and reviewed by Dabeer" | #77 |
| Earlier | 12 AI blog posts, homepage revamp, focused study screen, push notifications, visitor counter, daily report email, SEO, mobile fixes | |
