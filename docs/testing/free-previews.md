# Test report: free previews for every course and "free" wording (FP-01..FP-04, 23 Dec 2026)

PR #290. Plan: BLUEPRINT v53 "Free previews and paid AI courses".

## Before deploy (done)

- Backend: 128 tests pass against Postgres 16 (`alembic upgrade head`, no new migration). New in
  `tests/test_free_previews_db.py`:
  - lesson 1 / lab 1 ordering (sections and items created out of order; labs outside a section come last; previews
    set by hand stay), a course without labs, dry run saves nothing, a draft course stops the run;
  - logged out: lesson 1 and lab 1 of a Published course open (200), other lessons and labs ask for login (401);
    Coming-soon previews stay closed by id and are hidden on the course page; an admin still opens them; a lesson
    row shared with a Published course opens; a preview quiz only in a Coming-soon course stays closed;
  - `set_course_price_and_publish` sets the previews (and its dry run doesn't); the importer sets lesson 1 and
    lab 1 (dry run rolls back, re-import changes nothing);
  - `remove_free_wording`: rules, kept third-party mentions, article agreement, dry run, unknown slug refused,
    price untouched, re-run changes nothing; `--site` dry run on the seeded email templates.
- Frontend: `tsc --noEmit` and eslint clean; CI (Frontend, Backend) green on PR #290.
- Independent review (a separate agent): no blocking bugs. Its fixes are in the PR: grammar and scope of the
  wording rules, quiz previews in Coming-soon courses, a shared-row note in the importer, more tests. Order ties
  are broken by id (imports never write ties), and that is written down in the code.

## After deploy (#290 deployed 23 Dec, deploy run green)

### Live dry runs (read-only)

- `set_free_previews` (Actions run 51300309199): 68 Published and Coming-soon courses; **57 previews would be
  switched on**; no lesson 1 or lab 1 is shared with another course. Courses that already had them (Git, Docker,
  Linux, Azure Foundation, AWS Foundation, the GitHub exam preps, the three AI courses for lesson 1) show "no
  change"; 18 empty Coming-soon outlines have nothing to set. One test course (`intro-to-python`, Coming soon)
  is listed too; Coming-soon previews stay closed.
- `remove_free_wording --site` (run 51300508696, the three AI courses): 19 changes (three descriptions, AI for
  Beginners' "Free Course Intro" title, the "(free)" after Prompting's practice-files link in 13 lesson bodies,
  the welcome and launch emails, the new-course push). 86 kept mentions checked by hand: all about other things
  (free tiers of ChatGPT/Gemini, free GitHub/AWS accounts, free Codespaces hours, "free delivery" in example
  prompts, `free -h`), except one lab prompt "I'm starting a free course on AI for beginners", now a rule (#293).
  "Free weekly videos" (YouTube) in two emails is about the channel, not a course, and stays.
- Owner, later on 23 Dec: every paid course → `remove_free_wording --all --site` (#293).

### Live check, logged out (Playwright, desktop 1440×900 and iPhone 13)

Courses whose lesson 1 and lab 1 were already previews: Git and GitHub: Zero to Pro, Docker: Zero to Pro.

| Device | Course | Lesson 1 | Lab 1 | Another lesson | Another lab | Horizontal scroll | Console errors |
|---|---|---|---|---|---|---|---|
| Desktop | git-for-beginners | opens | opens | → login | → login | none | none |
| Desktop | docker-zero-to-pro | opens | opens | → login | → login | none | none |
| iPhone 13 | git-for-beginners | opens | opens | → login | → login | none | none |
| iPhone 13 | docker-zero-to-pro | opens | opens | → login | → login | none | none |

Screenshots: `screenshots/free-previews/` (opened items on both devices, locked items on desktop).

### Applied (from the parent session, with the owner's approval; #293 merged and deployed)

- `set_free_previews --apply` (run 51302133468): **53 previews switched on across 68 courses** (four fewer than
  the earlier dry run: courses changed by other sessions in between).
- `remove_free_wording --all --site`: dry run 51302925210 checked, applied in run 51303131645 (**30 changes**). Checked
  afterwards: every course page field that still says "free" is about something else (free GitHub, Azure, AWS
  or Gemini accounts and tiers, the n8n Cloud free trial, the free readiness check), with two exceptions:
  - AWS Foundation's highlight became "With a free certificate". A new rule turns it into "With a certificate of
    completion" (this PR).
  - GH-900's prerequisite "A free GitHub account (the course shows how…)" lost its "free" (still true). The rule
    now stops at "account".
- `--all` took only courses with a price, so the four Coming-soon prep courses at ₹0 (Kubernetes, CLF-C02, AZ-900,
  Terraform) were skipped. Their dry run by name (run 51303411193) shows **14 changes**, all good ("Free Prep
  Course" → "Prep Course" etc.). `--all` now takes every Published and Coming-soon course.

### Live check after apply (logged out, desktop 1440×900 and iPhone 13)

| Device | Course | Lesson 1 | Lab 1 | Another lesson | Another lab | Horizontal scroll | Console errors |
|---|---|---|---|---|---|---|---|
| Desktop | ai-automation-with-n8n (previews set by the script) | opens | opens | → login | → login | none | none |
| Desktop | cloud-devops-interview-prep (set by the script) | opens | opens | → login | → login | none | none |
| iPhone 13 | ai-automation-with-n8n | opens | opens | → login | → login | none | none |
| iPhone 13 | cloud-devops-interview-prep | opens | opens | → login | → login | none | none |

Course pages (title, meta description and visible text) of AI for Beginners, AWS Foundation, Docker: Zero to Pro and
AI Automation With n8n: no "free" about the course itself, except AWS Foundation's "With a free certificate" (above).
Everything else is "Free preview" badges, "Take the free readiness check" (mock tests), or other companies' free tiers and
accounts. No horizontal scroll and no console errors on either device. Screenshots: `screenshots/free-previews/after-*`.

### Last run (23 Dec, from the parent session)

- `remove_free_wording aws-foundation kubernetes-essentials-cka-ckad aws-cloud-practitioner-clf-c02-prep
  azure-fundamentals-az-900-prep terraform-associate-004-prep`: dry run 51306498475 (15 changes), applied in run
  51306693069 (15 saved).
- Checked on the live API afterwards: none of the five courses calls itself free in its title, description, SEO title
  and description or page lists. The "free" left is the mock tests' free readiness check and a free AWS, Azure or
  cloud-sandbox account. **FP is complete.**
