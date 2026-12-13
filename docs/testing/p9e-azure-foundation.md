# P9e Azure Foundation course page: test report (13 Dec 2026)

Branch `claude/azure-foundation-complete`. The change is content plus one admin script
(`update_azure_foundation`) and a one-word UI fix (the hero badge said "Hands-on labs in Codespaces" for any course
with labs; it now says "Hands-on labs", which is also right for the AI courses).

## Audit of the live page (before)

Compared with Docker: Zero to Pro, the Azure Foundation page had no cover image (plain gradient on the catalog
card), no skills or tool icons (so no "Jobs this course prepares you for"), no highlights, audience, prerequisites
or outcomes, no SEO title or description, no free preview, **0 quizzes** and **0 labs**, and a one-line description.

## Checks

| Check | Result |
|---|---|
| Script on a local copy of the course (15 real sections, 42 lessons), uploads stubbed | page copy, 15 tools (12 icons uploaded), cover, lesson 1 preview, 15 quizzes / 150 questions, 16 labs |
| Run again | 0 new labs, 16 updated, same quizzes: no duplicates |
| Order in each section | lessons, then the lab(s), then the section quiz (quiz `order` after the labs; re-runs move an existing quiz to the end) |
| Course page, desktop 1440 and iPhone 13 | cover, skills, highlights, audience, prerequisites, outcomes, 16 guided labs and 15 quizzes in "This course includes"; no horizontal scroll |
| Lab page (setup lab, free preview), desktop and phone | renders headings, code blocks and links; no horizontal scroll |
| Quiz data | 15 × 10, four unique options, explanations; correct index spread 37/38/37/38; the right answer is the longest option in 39 of 150 (near chance, after a rebalance from 81) |
| Lab commands | every `az` command and flag checked against `az … --help` (azure-cli 2.94.1). **Not run against a live subscription**: there is no Azure test account in this environment |

## Independent review

A separate agent reviewed all 16 labs and all 150 questions. No security problems: no SSH/RDP open to the
internet, no anonymous blob access, no secrets printed, nothing expensive left running. Fixed from its report:

- Quiz: the Front Door WAF question had a second correct option and said classic was retired (it retires
  31 March 2027); the Redis answer now names Azure Managed Redis; spelling.
- Labs: clean-up no longer depends on shell variables lost when Cloud Shell times out (Entra user/group, Key Vault
  purge); every lab saves its random names to `~/azlab-<lab>.env` to restore after a disconnect; the tag policy's
  managed identity gets the role it needs to remediate; the patch-assessment VM gets an outbound path; Ubuntu 24.04
  images; the optional ZRS step; the capstone names what is left by design (Cloud Shell storage, NetworkWatcherRG,
  the budget); American spelling.

## Known limits

- Lab commands are checked against the CLI's help, not executed. Cost figures are rough and every lab points to the
  pricing page.
- Labs are matched by title: renaming a lab in `labs.json` adds a new lab on the next run (the old one stays and
  must be removed in the course editor).
