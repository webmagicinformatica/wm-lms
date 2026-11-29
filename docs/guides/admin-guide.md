# Admin guide

How to run webmagicinformatica.com from the admin panel (`/admin`). Technical setup and deployment are
in [`../HANDOFF.md`](../HANDOFF.md); scripts you can run from GitHub Actions are in
[`../admin-scripts.md`](../admin-scripts.md).

## Daily: the job feed

**Careers & Sales → Job Feed & Approvals**

1. Every morning after 6 am (India time) the site reads the public job boards of the companies in
   **Companies**, keeps Cloud, DevOps, AI and Python roles in India or remote, and the AI reviews each
   one (fit score, skills, experience, summary).
2. **Waiting for approval** lists the ones the AI recommends, best fit first. Read the summary, open
   **Read description** or **Company posting ↗** if unsure, then **Approve** (publishes it on the Jobs
   page; Apply goes to the company's own posting) or **Reject**. Select several to approve or reject in
   bulk.
3. Other tabs: **Waiting for AI** (not reviewed yet: no AI model, an AI error, or over today's AI cap),
   **Published**, **Filtered by AI**, **Duplicates**, **Rejected**, **Closed** (left the company's board;
   published ones are unpublished automatically).
4. **Fetch now** runs a fetch immediately; the page updates itself.

**Companies**: add a company by typing its name and pressing **Find board**, or copy the board name from
its careers page address (`boards.greenhouse.io/<name>`, `jobs.lever.co/<name>`, `jobs.ashbyhq.com/<name>`,
SmartRecruiters company id, `apply.workable.com/<name>`). **Pause** stops reading a company without losing
history.

**Feed settings**: daily fetch on/off; title keywords (one per line; start a line with `-` to drop titles
with that word); locations; include remote roles; AI reviews per day (keeps AI spend predictable).

## Premium

- **Careers & Sales → Premium & Subscriptions → Plan & prices**: sell Premium on/off, 30-day and 1-year
  prices, the feature list shown on `/premium`.
- **Members' passes**: who has Premium and until when; grant Premium manually (or run the
  `grant_premium` script).
- **Learners → Premium Members**: members and their onboarding status.
- **Upgrade prompts**: the Free/Premium badge, profile menu plan row, **Go Premium** menu link, dashboard
  banner, skills and jobs on course pages, **Add this course's skills to my CV**, and the prompts after
  a mock test and on course completion only appear while Premium is switched on in **Site Features**.
  Admins never see them. Learners who already have Premium see their plan instead.
- **Who counts as Premium**: admins, and anyone with an active pass that hasn't run out. Instructors are
  not Premium unless they hold a pass. The **Premium** tile and badges on **Users** and **Candidates**, and
  the CSV exports' Premium column, all use this rule; a pass stops counting the moment its end date passes.

## AI

**Settings → AI Models**: the active connection (currently Azure OpenAI `gpt-4.1-mini`) runs every AI
feature: job feed reviews, job assessments, CV tools, ATS check, cover letters, mock interviews, the coach
and the course assistant. **Settings → Site Features** switches the course assistant on or off.
While Premium is on, learners without it see a locked **Ask AI** tab (a sample answer and an Unlock with
Premium button; no AI cost). That locked tab needs **both** the AI course assistant switch and Premium on;
with the assistant switch off, nobody sees an Ask AI tab.

## Content

**Content → Courses**, **Mock Tests** (question editor, JSON import, prices), **Learning Paths & Certs**,
**Blog**, **Certificates & Records**.

## Email

Weekly job alerts and other emails appear in **Settings → Email → Send Logs** (job alerts are logged as
`job_alert`).
