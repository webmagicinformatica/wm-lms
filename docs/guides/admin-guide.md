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
- **Upgrade prompts**: the Free/Premium badge, profile menu plan row, the **Premium** link and Premium panel
  in the site menu, dashboard
  banner, skills and jobs on course pages, **Add this course's skills to my CV**, and the prompts after
  a mock test and on course completion only appear while Premium is switched on in **Site Features**.
  Admins never see them. Learners who already have Premium see their plan instead.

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

## Site menu (header)

**Homepage → Site Menu** tab (`/admin/site-menu`). Since P2-22 the header is: **Learn ▾**, **Jobs**,
**Premium** (visitors and free learners only), then your own top links.

- **Learn** is a mega menu built from the catalog, not from this list: top course categories with counts
  (popular courses while there are fewer than 3 categories), the top career tracks with their image and
  one line, certifications by vendor (AWS, Azure, Google Cloud...) with a Mock tests link, and learning
  paths. Visitors and free learners see a Premium panel in it; members see their career tools. New
  catalog items, and changes such as unpublishing, show in the menu within about 7 minutes (it is cached).
- **Your items**: a "Learn" dropdown (or links to courses, learning paths, certifications or mock tests)
  is replaced by the mega menu. **Jobs** takes logged-out visitors to the public page about the Premium
  jobs feed (`/jobs/locked`) and signed-in learners to their jobs; an item pointing at `/jobs` renames it. Other items (Blog,
  Community...) stay in the top bar in your order, up to 4 links plus any other dropdowns.
- **Moved to the footer**: About, Contact, Pricing (and similar company/legal pages) and links past the 4
  are listed in the footer's bottom row (unless a footer column already links there) and under the phone
  menu. Home isn't shown; the logo links home. Nothing is deleted: the page shows where each item appears.

## Email

Weekly job alerts and other emails appear in **Settings → Email → Send Logs** (job alerts are logged as
`job_alert`).
