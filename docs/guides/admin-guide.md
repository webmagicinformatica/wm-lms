# Admin guide

How to run webmagicinformatica.com from the admin panel (`/admin`). Technical setup and deployment are
in [`../HANDOFF.md`](../HANDOFF.md); scripts you can run from GitHub Actions are in
[`../admin-scripts.md`](../admin-scripts.md).

## Finding your way around

The left menu has six groups:

- **Overview**: Dashboard, Analytics.
- **Learning**: Courses, Mock Tests, Paths & Certifications, Blog, Ratings & Reviews, Certificates &
  Records, Gamification.
- **Learners**: Users, Enrollments (enrol someone by hand and see every enrolment), Community, Newsletter,
  Course Waitlist.
- **Revenue**: Premium (Members, Plan & prices, Revenue) and Orders.
- **Careers**: Jobs (with Candidates) and Job Feed & Approvals.
- **Settings**: one item that opens the **Settings hub** (`/admin/settings`), a page of cards. Every
  setting lives in one of them, and the menu item stays highlighted on all of those pages:
  - **Site & features**: Site features (Premium on/off, AI assistant, free courses, lesson discussions) and
    Courses per page.
  - **AI models**: connect providers and pick the active model.
  - **Website & SEO**: Homepage, Site menu, Footer, SEO & marketing.
  - **Email & notifications**: Email sending, Email triggers, Send logs, Push notifications. **Email sending**
    shows the channel that actually sends mail: Azure Communication Services at the top (set in admin or on the
    server; from address, endpoint, sign-in method and reply-to shown), with **Edit settings** to change it (see
    Email below). Notify email, the reply-to and internal-notification address, is saved from that Azure card on
    its own. The SMTP form underneath is a backup that is not used while Azure is on. If the page
    cannot check the channel it shows a warning and keeps the SMTP form folded.
  - **Integrations**: Google Contacts, Google Calendar, Google Reviews, Gmail.
  - **System**: Backups, Error log.

A red badge on Settings means a backup failed or there are new server errors. Press the search shortcut to
jump to any page by name. Areas that are switched off (live classes, events, enquiries) are hidden from the
menu.

## Daily: the job feed

**Careers → Job Feed & Approvals**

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

Everything about Premium Career is in **Revenue → Premium** (`/admin/premium`), on three tabs:

- **Members**: one row per learner who has or had a pass: status (active, expiring within 7 days,
  expired, cancelled), period (30-day, 1-year or custom), start and end dates, days left, source (paid or
  granted) and onboarding (done, started, skipped, not started). A member's onboarding summary (under
  **Manage**) now also lists current/expected CTC, self-rated skills, weak areas and education when they gave
  them; the optional WhatsApp number is stored but never shown in summaries or sent to the AI, and no WhatsApp
  messages are sent. Pay, self-ratings and weak areas go to the AI coach and mock interviews but are left out of
  AI cover letters and CV tailoring, so they never reach employers. Filter by Active / Expiring in 7 days /
  Expired, search by name or email, **Export CSV**.
  - **Give someone Premium** grants a free pass of 30 days, 1 year or no end date (or run the
    `grant_premium` script).
  - **Manage** on a row: **+30 days** / **+1 year** (added to the current end date, or a fresh pass from
    today if theirs has ended), **Set end date or note**, **Cancel pass** (access ends at once; refunds
    are done in Razorpay).
- **Plan & prices**: sell Premium on/off, the 30-day and 1-year prices, the feature list shown on
  `/premium`. The older Trial/Standard monthly plans appear here under **Legacy plans** only while
  Subscriptions is switched on in **Settings → Site features**.
- **Revenue**: Premium pass sales from paid orders (this month, last month, last 12 months by month,
  30-day vs 1-year mix), active members, expiring in the next 7 days, repeat buyers. Passes don't renew, so
  this is sales, not monthly recurring revenue (no MRR). Mock tests are part of Premium, so they count here;
  older mock-test pack sales and course sales are in **Orders**.

The old addresses (`/admin/subscriptions`, `/admin/subscription-plans`) redirect here.

**What members hear from us** (automatic): a welcome email with the receipt the moment they pay (or when you
give or extend Premium: it then says the pass is a gift from the WebMagic team, with no amount), tips on day 1,
3 and 7 for steps they haven't done, job-match alerts for strong matches (80% or more of their skills, or one of
their target roles; several at once arrive as one notification, at most one every 4 hours), a follow-up reminder a week after applying, and reminders 7, 3 and 1 days before their pass
ends, on the day and 3 days after. At most one Premium email a day per learner, none between 9 pm and 8 am, and
never to admins. Edit the wording in **Settings → Email & notifications → Email triggers** (the eight
`premium_…` triggers and `application_followup`; each lists the variables you can use, and **Send test** shows
a realistic example) or switch one off there. Learners choose which groups they get in their profile. The daily
report email lists **Premium purchases**, each tagged New, Renewal or Granted, with plan and amount.

**Who counts as Premium**: one rule everywhere. A person is Premium if they are an admin, or they hold an
active pass that hasn't run out (no end date, or an end date still ahead). Instructors are not Premium
unless they hold a pass. A pass stops counting the moment its end date passes. The **Premium** tile and
badges on **Users** and **Candidates**, the Premium column in CSV exports, and the locks on CV tools, career
tools, the AI coach and mock-test packs all use this rule.

**Upgrade prompts**: the Free/Premium badge, profile menu plan row, **Go Premium** menu link, dashboard
banner, skills and jobs on course pages, **Add this course's skills to my CV**, and the prompts after
a mock test and on course completion only appear while Premium is switched on in **Settings → Site features**.
Admins never see them. Learners who already have Premium see their plan instead.

## Homepage, trust claims and the instructor profile

**Settings → Website & SEO → Homepage** (`/admin/homepage`). Each value here is set once and used across the
whole site, so the homepage, footer, contact page and course pages can never disagree.

- **Learner count** (default **10K+**): shown as "10K+ learners" in the homepage hero, the footer stats,
  the About page and the contact page. In **Footer** stats, type `{learners}` (e.g. `{learners} Learners`) or `{rating}`
  (e.g. `{rating} / 5`) to show these values; existing stats were switched over automatically.
- **Rating line**: rating out of 5, number of reviews and where they're from (default "4.8 from 230+ Google
  reviews"). Untick **Show the rating line** to hide it in the hero, above the reviews, on the About page
  and in the footer.
- **Alumni logos**: heading and which company logos show under the hero. Only tick companies your alumni
  really work at; untick **Show the alumni strip** to hide it.
- **Testimonials**: on/off and heading for the reviews block on the homepage and course pages. The reviews
  themselves come from **Integrations → Google Reviews**.
- **Instructor profile**: every course shows **WebMagic Informatica team** as its instructor (never a personal
  name or "Admin"), on the course page, course cards and the lesson sidebar. Replies you or an instructor post
  in a lesson's **Discussion** also appear under that name (with the ADMIN / INSTRUCTOR badge); in
  **Community** moderation you still see who wrote them. Set the short bio, a logo (empty =
  the WebMagic cloud mark; **Upload file** works when Azure storage is set up) and a YouTube link (empty = the
  site's channel, with clicks counted under "course" and "lesson"). A preview shows the saved card.
- **Featured courses**: shown first in Popular courses. The first three are also used for the hero course
  mock-up and the sample certificate (whichever has the most lessons; generic copy when there are none).

What the public site hides on its own: learning paths with no published courses (homepage "Follow a path"
tiles and the paths page), footer topic links (e.g. "Kubernetes") whose category has no published courses
(topics that do have courses now open the catalog filtered to them), the footer's Learning Paths and
Certification Tracks links while there are none, footer links to site pages that don't exist (for example
the old Tutorials, Guides, Cheat Sheets, eBooks, Tools & Templates, FAQ, Our Instructors, Testimonials and
Partner links, which were 404s; the site checks each link against its real pages, so a new page works in the
footer as soon as it's live, and links to other websites are always kept), and the cart icon unless a learner's cart still holds something. Footer
stats show a number only through `{learners}` / `{rating}`; any other figure you type (such as "50+
Countries") is shown exactly as typed, so keep it accurate.

## Site menu

The **Learn ▾** menu at the top of the site is built automatically from your catalog: course categories,
career tracks, certifications and mock tests, and learning paths (new items appear within about 5
minutes). **Jobs** and **Premium** (hidden for members) are always in the top bar. The links you edit in
**Settings → Website & SEO → Site menu** fill the rest of the top bar and the footer; that page shows where
each link appears.

## AI

**Settings → AI models**: the active connection (currently Azure OpenAI `gpt-4.1-mini`) runs every AI
feature: job feed reviews, job assessments, CV tools, ATS check, cover letters, mock interviews, the coach
and the course assistant. **Settings → Site features** switches the course assistant on or off.
While Premium is on, learners without it see a locked **Ask AI** tab (a sample answer and an Unlock with
Premium button; no AI cost). That locked tab needs **both** the AI course assistant switch and Premium on;
with the assistant switch off, nobody sees an Ask AI tab.

## Content

**Learning → Courses**, **Mock Tests** (question editor, JSON import), **Paths & Certifications**,
**Blog**, **Ratings & Reviews**, **Certificates & Records**, **Gamification**.

### Mock tests

- Mock tests are **included in Premium** while Premium is switched on: the list shows "Included in Premium"
  instead of a price, and packs aren't sold one by one. Learners who bought a pack before keep it (they're listed
  as **Past buyers**). If you switch Premium off, packs are sold again at their old price and the price field
  comes back.
- Every signed-in learner gets a **free 15-question readiness check** per pack (20 minutes, once every 7 days),
  chosen automatically from the pack's questions across its domains. A pack's page shows how many checks were
  taken. The results email is the editable trigger **Mock tests: readiness check result**
  (`mock_readiness_result`) under Settings → Email & notifications → Email triggers.
- Premium members get the **AI tutor** (30 questions a day) and a **study plan** after every full exam; both use
  the active connection in **AI Models**. The study plan links lessons from published courses; link a course to
  the certification (Paths & Certifications) so its lessons are suggested first.
- **Import a question bank**: a new pack goes live straight away. If the certification doesn't exist yet, add a
  `certification` object to the file (title, description, official URL, exam facts) and it's created and
  published; an existing certification is never changed. Format: `docs/mock-tests.md`.
- Course pages, the lesson Jobs tab, the student dashboard and job pages link to a pack's readiness check
  automatically once the course is linked to the certification (or the job mentions the exam).
- **Practice questions by topic** (for search traffic): every published pack gets a free public page per exam
  domain, `/mock-tests/<certification>/practice/<domain>`, with 5 to 8 questions and their explanations, picked
  automatically from questions that are neither in the readiness check nor among the 5 samples. A domain needs at
  least 7 such questions to get a page, and a page shows a third of them (5 to 8), so most questions stay in the
  full exams. Nothing to set up: the pages, the topic list on the pack page and the sitemap entries follow the
  pack's domains and questions (the sitemap catches up at once when you edit or import a pack here, or within 10
  minutes otherwise). Adding questions can change which ones a page shows. The pack page itself is
  titled "<exam code> practice test" for search.

### Videos in lessons and blog posts

A lesson (content editor, under **Text / notes**) and a blog post (Blog editor, under **Organization**) have a
**Related YouTube video** field. Paste a link from our channel: `youtube.com/watch?v=…`, `youtu.be/…` or
`youtube.com/shorts/…` (other links are refused with a message). It's saved in one standard form and shown
under the lesson text or after the article with a light player: a thumbnail and play button, with the YouTube
player loaded only when someone presses play. Leave it empty for no video. This is separate from a lesson's own
**Video**, which plays at the top of the lesson; if both are the same video it's shown once.
### Ratings & Reviews

Two tabs:

- **Lesson ratings**: the stars and comments learners leave on single lessons. The stars on course cards are
  their average. **Remove** deletes one given by mistake.
- **Course reviews**: when a learner finishes every lesson of a course they're asked for a 1–5 star rating and
  an optional short review of the whole course. Each one waits under **Pending** (the menu item shows how many
  and, while any are waiting, opens straight on the pending queue; the dashboard lists them too) until you **Approve** it; then it appears on that course's page with the
  course's average and a per-star breakdown, under the learner's first name and last initial (each review in
  the list says "shown publicly as ..."; a name that is an email or username shows as its first word, titles
  like Dr or Mr are dropped). **Hide** takes a
  review off the page but keeps it; **Delete** removes it for good (the learner can write a new one). If a
  learner edits an approved review it comes back to Pending.

### Sitemap

The sitemap (`/sitemap.xml`) lists the public pages and every published course, certification, mock test page and
its practice-by-topic pages, blog post and learning path (the switches in **Website & SEO → SEO** turn each kind
on or off). Learning paths and career tracks with no published course are left out, as they are hidden on the site.

### Public pages and caching

Catalog pages (home, courses, paths, certifications, course pages for logged-out visitors, header and footer)
are cached for up to 5 minutes so they load fast. Anything you change in admin (courses, menus, footer, SEO,
site features, featured courses, reviews...) clears that cache straight away, so you see it on the next load.
Numbers that change on their own, like enrolment counts, can take up to 5 minutes to update for visitors.

### Old website addresses

Links to the old WordPress site (for example `/location/aws-training-in-pune/`, `/course/<name>/`,
`/category/...`, `/about-us/`) now forward permanently to the closest page on this site (Courses, the course
itself, Blog, About...). Nothing to set up; ask for a new rule if the visitor report shows other old addresses.

## Email

All site email is sent through **Azure Communication Services** (ACS). **Settings → Email & notifications → Email sending** shows it as Active; the SMTP and Gmail settings there are only a backup and aren't used while Azure is set up.

### Azure settings (endpoint, sender, sign-in)

The Azure card at the top of **Email sending** shows where the settings come from:

- **Active · Set on the server**: the original setup from the server's configuration. It signs in with the
  server's managed identity, so there is no key.
- **Active · Set in admin**: values you saved here. They override the server's settings.
- **Not set up**: email goes through Gmail or SMTP.

To use a different endpoint or sender (for example a new Communication Services resource):

1. Click **Edit settings**.
2. **Endpoint**: Azure portal → your Communication Services resource → **Keys** → Endpoint, e.g.
   `https://your-resource.india.communication.azure.com`.
3. **Sender address**: a MailFrom address on a domain connected to that resource, e.g.
   `DoNotReply@your-domain.com`.
4. **Sign in to Azure with**:
   - **Managed identity (recommended, no key)**: nothing secret is stored. Works only on the Azure server,
     and the server's identity needs the "Communication and Email Service Owner" role on the resource.
   - **Access key**: paste Key 1 (or Key 2) from the same **Keys** page. It is stored encrypted and never
     shown again, only its last 4 characters. Leave it blank later to keep the saved key, but only for the
     same endpoint: keys belong to one resource, so a new endpoint always needs that resource's key.
5. Type your address under **Test these settings before saving** and click **Test**. It sends a real test
   email with the values on the form (not yet saved) and shows Azure's answer.
6. Click **Save and use these settings**. All site email now uses them straight away, so if you skip the
   test you're asked to confirm, and the card shows **Send a test now** until you've checked them.

**Use server settings** switches your admin settings off (they stay saved) and goes back to the server's
setup. If you rotate the access key in Azure, paste the new key here and save, or email will fail.
If the card warns that your saved admin settings can't be used (for example the saved key can no longer be
read after a server secret change), email is going through the server settings or Gmail/SMTP: paste the key
again and save, or choose **Use server settings**.


Weekly job alerts and other emails appear in **Settings → Email & notifications → Send logs** (job alerts
are logged as `job_alert`).
