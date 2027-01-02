# Admin guide

How to run webmagicinformatica.com from the admin panel (`/admin`). Technical setup and deployment are
in [`../HANDOFF.md`](../HANDOFF.md); scripts you can run from GitHub Actions are in
[`../admin-scripts.md`](../admin-scripts.md).

## Finding your way around

The left menu has six groups:

- **Overview**: Dashboard, Analytics, Website traffic.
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
    Azure limits how many emails the site can send per hour. Come-back reminders therefore go out in hourly batches
    (40 an hour by default), so password resets, receipts and other account emails always have room.
  - **Integrations**: Google Contacts, Google Calendar, Google Reviews, Gmail, Content import (the wm-content token).
  - **System**: Backups, Error log, Your security (two-step sign-in, below).

A red badge on Settings means a backup failed or there are new server errors. Press the search shortcut to
jump to any page by name. Areas that are switched off (live classes, events, enquiries) are hidden from the
menu.

## Your account security: two-step sign-in

**Account menu (top right) → Security**, or **Settings → System → Your security** (`/admin/security`).
Instructors find the same page in their menu (`/instructor/security`).

Two-step sign-in means that after your password (or Google) you also type a 6-digit code from an
authenticator app on your phone (Google Authenticator, Microsoft Authenticator, 1Password, Authy...). Until you
turn it on, every admin page shows a yellow **Protect your admin account** banner; **×** hides it until you next
open the browser.

**Setting it up (2 minutes)**

1. Click **Set up two-step sign-in**. Scan the QR code with the app (or type the key shown next to it).
2. Type the 6-digit code the app shows and click **Turn on two-step sign-in**.
3. You get **10 backup codes**. Save them now (Copy or Download, ideally into a password manager): they are shown
   only once. Each one signs you in once if you lose your phone. Tick **I've saved my backup codes** → **Done**.

Other browsers that were signed in to your account are signed out and need the code next time. The same happens
when you move to a new phone, or set it up again after a reset: sessions from the old authenticator stop working.

**Signing in afterwards**: email and password (or Google) as usual, then the code page. **Lost your phone? Use a
backup code** switches to a backup code. Too many wrong codes in a few minutes pauses attempts for a while, and
10 wrong codes in a row lock code entry for 15 minutes and email the account (if that wasn't you, someone knows
your password: change it). The email is the **Two-step sign-in locked after wrong codes** trigger.
A password reset link does not skip this step.

**Later**: **New backup codes** (needs a code from the app; the old codes stop working), **Move to a new phone**
(a code from the old phone or a backup code, then scan a new QR code). Admins can't turn two-step sign-in off;
instructors can (**Turn off**, with a code).

**Someone lost their phone and their backup codes**: another admin opens **Learners → Users →** that person →
**Two-step sign-in** card → **Reset two-step sign-in** and confirms. Only do this once you're sure it's really
them. Their next sign-in needs only the password, and they should set it up again straight away. They also get an
email saying who reset it and when (**Settings → Email & notifications → Two-step sign-in reset by an admin**), so a
reset they didn't ask for is noticed. You can't reset your own.

**No other admin can reset it** (you are the only admin, or every admin is locked out, for example after the
server's `JWT_SECRET_KEY` was changed): whoever can run GitHub Actions on the repository opens **Actions → Run a
course setup script → Run workflow**, picks **reset_two_factor** and types the account's full email in **args**.
That account then signs in with just its password; set two-step sign-in up again straight away.

**New device emails**: whenever an admin or instructor account signs in from a browser it hasn't used before,
the account gets an email with the time, the browser and system (e.g. "Chrome on Windows") and, when Cloudflare
provides it, the country. The wording is the **Sign-in from a new device** trigger in **Settings → Email &
notifications → Email triggers**. The Security page lists the browsers your account signed in from. Several
sign-ins from the same kind of browser within 10 minutes (e.g. private windows) send one email.

## Contact form spam protection

The **Contact us** form has two guards against fake and bot messages:

- A **CAPTCHA** (Cloudflare Turnstile). Most visitors only see a small box with a tick. Now and then someone gets a
  quick check to click. A message without a passed check isn't accepted, and the visitor is asked to try again.
- A **hidden trap field** that people never see. Bots that fill in every box fill it in too. They are shown the
  usual "thanks", but the message is not saved and you get no email.

Nothing to set up in the admin. The CAPTCHA keys live in Cloudflare and GitHub, see HANDOFF. If a real visitor
says they can't send, ask them to switch off a strict ad blocker for the site, or to email or WhatsApp instead.

## Website traffic: people and bots

**Overview → Website traffic** shows who visited the site: visitors and page views per day, the most viewed
pages, the pages people landed on, and the sites they came from. Pick **7 / 30 / 90 days** or your own dates.

Use the **People / Bots / All** buttons to choose whose visits you see. Every visit is kept, and the filter
decides which ones are counted:

- **People**: ordinary visitors. This is what the dashboard's "Visitors (people)" tile and the morning
  report email count.
- **Bots**: programs, not people. **Named bots** say so (Googlebot, Bingbot, link previews, monitoring), or the
  browser reports that it is automated. **Likely bots** pretend to be a normal browser, but their whole day was
  one look at the login or sign-up page, coming from no other site. Search crawlers that follow links to lessons
  end up there. A real person who only opened the login page and left is counted as a likely bot too, so the
  People number can be slightly low.
- **All**: both together. The chart then stacks people (blue) and bots (orange) for each day.

**Show as a table** under the chart lists every day's numbers. Staff pages (admin, instructor) are never counted,
and no IP address is stored. Search engines are also told not to crawl the login and sign-up pages (robots.txt),
whatever is in Settings → Website & SEO. Learner pages are kept out of search results with a "noindex" tag instead.

## Analytics: the Premium funnel

**Overview → Analytics**, top card **Premium funnel**, with its own **7 / 30 / 90 days** buttons (India days).

| Step | What it counts |
|---|---|
| Visitors | Unique visitors per day, added up: people only, bots left out (the same counter as the daily report and Website traffic) |
| Sign-ups | New learner accounts |
| Readiness checks started / finished | Of the new sign-ups, people who started a free readiness check, and how many of them submitted it |
| Get Premium clicks | People who clicked any Get Premium / Upgrade link or the Premium page button, counted per day and added up, like visitors (the hint gives distinct people and total clicks) |
| Paid | People who bought a pass (paid, above ₹0; admin grants are not counted); the hint splits passes into new and renewals |

Under each step, "↓ x%" is the conversion from the step above. Two steps are compared differently and say so:
clicks are compared with visitors ("anyone can click"), and Paid shows the share of people who clicked Get Premium
and went on to buy. Paid isn't strictly a subset of the clickers (renewals and buyers who never clicked count too),
so percentages are capped at 100%. Each bar is drawn as that percentage, and the figure on the right repeats it.

**By source** splits clicks by the link's `from=` tag (homepage, header link, a mock test page, the expiry
email...). Unknown or missing tags are grouped as **Other / untagged**. A paid pass is credited to the buyer's
last click in the 30 days before paying; passes bought without a tracked click (for example, the click happened
before the person signed in, or a renewal) show as **No tracked click**. Paid counts people, not passes;
conversion = paid ÷ people who clicked. On a phone each source is a card with paid and conversion first.

Clicks are recorded by our own small beacon: no third-party tracking. A signed-in click stores the account; anyone
else gets a random id in a cookie that is stored only as a one-way hash. Bots and robots are ignored. Clicks are
counted from this release on; earlier periods show only the other steps.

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

Everything about Premium is in **Revenue → Premium** (`/admin/premium`), on three tabs:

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
- **Which courses Premium includes**: each course's **Included in Premium** tick in the course editor (on by
  default). Untick it to sell a course only on its own. Members who open an included course get it in My Learning
  marked Premium; that isn't a sale, so it doesn't appear in Orders or course revenue. A member who later buys the
  course keeps their progress and owns it for good.
- **Revenue**: Premium pass sales from paid orders (this month, last month, last 12 months by month,
  30-day vs 1-year mix), active members, expiring in the next 7 days, repeat buyers. Passes don't renew, so
  this is sales, not monthly recurring revenue (no MRR). Mock tests are part of Premium, so they count here;
  older mock-test pack sales and course sales are in **Orders**.

The old addresses (`/admin/subscriptions`, `/admin/subscription-plans`) redirect here.

**Monthly auto-pay** (P7). Learners can pay ₹499/month (the 30-day price) by **auto-pay**, a Razorpay
subscription they approve once by UPI AutoPay, card or bank e-mandate; it's the highlighted choice on `/premium`,
next to the 30-day and 1-year passes. Where you see it:

- **Members**: the Period column shows an **Auto-pay** badge with the **next charge** date (or "Auto-pay: payment
  failed" / "Auto-pay off"), and Source counts the monthly payments. **Manage → Cancel auto-pay** stops future
  payments (the Razorpay subscription is cancelled) and the member keeps Premium until the date already paid for;
  they get the "auto-pay cancelled" email. **Cancel pass** still ends access at once (and stops auto-pay too).
  +30 days / +1 year work as before and add to the auto-pay member's paid-until date.
- **Plan & prices**: the 30-day price is also the monthly auto-pay price. The card shows the Razorpay plan auto-pay
  charges on. Changing the price creates a new Razorpay plan on the next sign-up; members already on auto-pay keep
  the price they signed up at.
- **Revenue** and **Orders**: every monthly payment is a paid order (Premium, 30 days), so it counts in sales;
  the mix shows **Monthly auto-pay** next to the passes and the monthly table has an Auto-pay column.
- **Daily report** and the **Premium funnel** (Analytics) count auto-pay starts, renewals and cancellations.
- Emails (editable in **Email triggers**): `premium_autopay_started` (receipt + welcome), `premium_autopay_renewed`
  (monthly receipt), `premium_autopay_failed` (once per month when a payment fails), `premium_autopay_cancelled`.
  "Your pass is ending" reminders are not sent while a member's auto-pay is on.
- Auto-pay only shows when Premium is on sale and the Razorpay keys and webhook secret are set; otherwise
  `/premium` offers the two passes only. Razorpay needs Subscriptions and UPI AutoPay enabled and the
  subscription webhook events set up (see the handoff doc, "Premium monthly auto-pay").
- A learner has one auto-pay at a time. If they turn it on again after a failed payment, the old one is cancelled
  at Razorpay first; if Razorpay can't confirm that, they're asked to try again later. If a payment still arrives on
  a second auto-pay (for example paid in another tab), it's cancelled automatically, the learner keeps that month,
  and **Settings → System → Error log** shows a "second mandate" entry so you can decide on a refund.
- **Cancel auto-pay** cancels every auto-pay mandate the learner has. A payment Razorpay takes after you cancel (even
  after **Cancel pass**) still buys its month and gives access back; refund it in Razorpay if you don't want that.
- No refunds are made here: refund a payment in the Razorpay dashboard if needed.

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

## Career path purchases

A career path can be sold as one payment, next to single courses and Premium.

- **Set or change the price**: Learning → Paths & Certifications → the path → **Price**. Empty means it isn't sold as
  a whole. Only career tracks can have a price. A new price applies to new purchases only.
- **What a buyer gets**: every course on the path for good, with coming-soon courses opening by themselves when you
  publish them (the buyer gets the "Course opened" email). No Premium extras.
- **What comes off the price**: what they really paid for courses on that path and still own. Premium, free and granted
  courses take nothing off. One single-course payment comes off every path that has that course.
- **If you edit a path later**: a course you remove stays with earlier buyers; a course you add costs them nothing
  while the price is unchanged.
- **Refund a course or a path**: refund it in the Razorpay dashboard first, then Revenue → Orders → **Undo…** on that
  order. The order leaves revenue and its courses are taken back, except ones another purchase or Premium covers.
  If the payment had taken money off a career path, that path order is undone too when it cost ₹0, and gets a note
  when it was partly paid. Deleting an order is different: it only removes the record, and the courses stay.
- **Orders that need a check**: a yellow line on Orders appears when a payment doesn't add up, for example someone paid
  twice from two tabs. The note on the order says what to do; press **Done** when you have handled it. A partial
  refund isn't recorded on the site: revenue keeps showing the full amount.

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
minutes). **Mock tests**, **Jobs** and **Premium** (hidden for members and admins) are always in the top bar. The links you edit in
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

### AI course studio: AI in the course editor

The AI tools sit in the screens you already use. Only admins see them, and only once **Settings → AI course
studio → Studio is on** is ticked. **Nothing is published by itself**: what the AI writes goes into the course
as you'd write it, and the course stays as it is (draft or published) until you change it.

**A new course from a topic.** Go to **Learning → Courses → New course** and choose **Start with AI**. Give the
topic, who it's for, the level, the number of lessons and the minutes per lesson, plus any notes (tools to use,
things to avoid).
1. The outline takes about 15 seconds.
2. Rename, reorder, add or remove lessons and labs, or use **Regenerate with feedback** ("more hands-on").
3. **Approve and build** creates the draft course and opens it in the course editor. Each lesson then shows its
   progress in the curriculum.

If you leave an outline before approving it, find it again under **AI outlines not approved yet** on the New course
page.

**An existing course.** Open it in the course editor and go to the **Curriculum** tab.
- **Fill N empty lessons with AI** writes every lesson that has a title but no video and almost no text: a
  narration script, a review, reading notes and a quiz. It does 50 at a time and shows the cost first. Lessons
  with images, embeds, code or tables count as content and are left alone.
- **Add section with AI**: describe the section ("a module on IAM"), pick the number of lessons, check the
  outline, then approve. On a published course, each new lesson appears only once it is written, so learners
  never see an empty lesson.
- **In each lesson's AI panel:**
  - **Write with AI** (empty lessons).
  - **Improve**, with a note such as "add a worked example". The AI's version shows next to yours with its notes,
    and nothing changes until you press **Keep**. Lessons with images, video or embeds, or very long ones, can't
    be improved this way, so their media isn't lost.
  - **Make video**: writes a narration script from the lesson's own text and renders a narrated video. Your text
    stays. It warns you first if the lesson already has a video.
  - A link to the script, review notes and scene plan.
- A banner shows the work in progress (done, running, failed, spent) with **Pause**. A badge on each lesson
  shows Queued, Writing, Review, Rendering or Failed. **Retry** a failed lesson from its panel.

**Learning paths and certification tracks** (Learning → Paths & Certifications):
- **New → Start with AI**: give a goal ("DevOps engineer", "AWS SAA-C03").
  - The AI picks your existing courses in order with stages, writes the page copy (and the exam facts and
    domains for a certification), and lists the **missing courses**.
  - Edit anything, untick or reorder courses, then **Create**. The path or certification starts as a draft.
  - **Create with AI** on a missing course starts that course's outline. Once you approve it, the new draft
    course joins the path at its stage.
- **Improve with AI** (tab on an existing path or certification): the current and suggested text are shown
  side by side, field by field. Tick **Keep** for what you want, and optionally use the suggested course order. A kept description keeps
  headings, lists and links but not text colours.
- **Exam domains** (certifications): **Map with AI** lists the exam's domains and weights with the source to
  check, shows the course or lesson covering each one, and flags uncovered domains. From an uncovered domain,
  **Add section with AI** opens a course you choose. **Save domains** doesn't set "Facts last checked on"; set it
  once you've checked the source.
- **Jobs** tab (paths and certifications, PATH-08/09): the "Jobs this path prepares you for" ("Jobs this
  certification helps you get") section of the public page.
  - **Job roles** (up to 6): a title (80 characters), one line on the work (200) and the typical experience (40,
    e.g. "0–2 years"). They show as cards on the public page.
  - **Job title keywords** (up to 12, comma-separated, saved in lower case): an open job on our job board matches
    when its title contains one of them as whole words. Only a page with **no** keywords matches by skills instead
    (tags sharing at least two skills with the page's courses). Keep keywords specific:
    "engineer" alone matches almost every job.
  - The page shows how many open jobs match, up to three of them (title, company, city; no apply links) and the
    companies hiring, with a **See matching jobs** button. Jobs show only while Premium is on; the roles always
    show. The section is hidden while there are no roles and no matching jobs. Changes show within about 5 minutes.

**What it costs and the spending stop.** The studio uses GPT-5.5 (scripts, reviews, labs, outlines) and
gpt-4.1-mini (reading notes, quizzes) in your Azure OpenAI resource, so it's paid from the monthly Azure credit.
**Settings → AI course studio** has a limit per billing period (default ₹5,000; the credit renews on the 10th) and
per day (₹1,500). When the next step would cross a stop, the job **pauses** with a yellow note instead of failing,
and carries on by itself when the new day or period starts, or when you raise the stop. The website keeps
its own share of the credit. Azure also emails dab8106@gmail.com at 50/80/100% of the ₹5,500 AI budget.

**Settings → AI course studio** (`/admin/course-studio/settings`): switch the studio on (**Studio is on**), the model names (Azure deployments), prices,
the stops, the brand name shown in videos ("WebMagic Informatica") and **style notes** that go into every prompt
(for example "use Indian examples", "always mention free-tier limits").

**Video rendering, one-time setup**: in **Settings → AI course studio**, under video rendering:
1. Paste a GitHub token that can run workflows in `webmagicinformatica/wm-course-renderer` (GitHub → Settings →
   Developer settings → Fine-grained tokens → only that repository → Permissions: **Actions: Read and write**).
2. Press **Generate render secret**, copy it, and add it in GitHub → `wm-course-renderer` → Settings → Secrets and
   variables → Actions → **New repository secret** named `RENDER_SHARED_SECRET`. It's shown once; generating a new
   one replaces it.
3. Switch **Video rendering is on** and save.

**Video pipeline** (Settings → AI course studio → Video pipeline): gives text-only lessons a narrated video without
using the Azure credit, even while the studio is off. A scheduled Claude session writes the scripts, GitHub renders
the videos, and each one goes on its lesson (and to YouTube, unlisted, once that's set up). It also writes outlines
for empty coming-soon courses. It only adds videos to lessons that have none (and may redo its own video for 3
days after adding it); it can't publish anything or change a video someone else added. A lesson used in several
courses gets the video in all of them; lessons also used in an archived course are left alone.
Lab walkthroughs (English and Hindi) come in the same way, on labs that have no video yet. The lab editor then shows
"Walkthrough from the video pipeline, in English and Hindi" under the video field: leave the field as it is when you
save; clear it only to remove the video (the pipeline can then upload a new one).
1. Press **Generate token** and copy the token (it's shown once). Save it as the GitHub secret `LMS_PIPELINE_TOKEN` in
   `webmagicinformatica/wm-course-renderer` (Settings → Secrets and variables → Actions), and in Claude's credential
   form with host `api.webmagicinformatica.com` and header `X-Pipeline-Token`.
2. Under **Courses first**, add the courses that should get videos first, put them in order and press **Save order**.
   After them come coming-soon courses, then drafts, then published courses.
3. **Progress** shows lessons waiting, being made, on the site, on YouTube, and empty courses.
4. **Revoke** stops the pipeline straight away; **Generate a new token** replaces the old one (update both places).

### Courses written with the Claude API (Coming soon)

Course content lives in the private GitHub repository **`wm-content`** (since 19 Dec). New courses are written there,
by a Claude writing session or by the course generator (the generator's GitHub workflow moves there soon, P10-09).
Each change arrives as a pull request: its checks show a **dry run** of what the site would change.

To put a reviewed course on the site, merge that pull request: `wm-content` loads it into the site by itself (see
"Content import" below). The course appears as **Coming soon** with its full outline
(sections, lessons, labs and quizzes) and a Notify me form. Running it again updates the same lessons; a course
you have published keeps its status, and lessons that already have videos keep them. Edit anything afterwards in
the course editor as usual.

### Free previews

The first lesson and the first lab of every course are free previews (owner, 23 Dec): anyone, signed in or not,
can open them once the course is **Published**; a Coming-soon course shows them locked until it is published. They
are set for you when a course is imported from `wm-content` and when it is published with the setup script, and the
**`set_free_previews`** setup script sets them on every course again (dry run first; see `docs/admin-scripts.md`).
You can tick **Free preview** on more lessons or labs in the course editor; the script never switches one off. A
lesson shared by several courses is one lesson, so a preview there is a preview in each course that uses it.

### Content import (the wm-content token)

Courses are moving to a private GitHub repository, `wm-content`, which loads them into the site itself, without a
website deploy. It uses its own token: **Settings → Integrations → Content import**.

- **Generate token** shows the token once. Copy it straight into `wm-content` → Settings → Secrets and variables →
  Actions as `LMS_CONTENT_TOKEN`; it won't be shown again. Never paste it in a chat or a file.
- The card shows when the token was made, by whom, and when `wm-content` last used it.
- The token can add new courses (as Coming soon) and update Coming-soon and published courses. A published
  course is only added to and edited: nothing in it is removed and learner progress stays (to remove something
  from a live course, ask for it to be done by hand). Draft and archived courses are refused and left as they are.
- **Generate a new token** replaces it (the old one stops working at once: update the GitHub secret), and
  **Revoke** switches it off. Do either if you think the token has leaked.
- The token can add a course as **Coming soon** or update one's lessons, labs and quizzes. It can't publish a
  course, touch prices, learners or payments, or delete a lesson or lab that has a video. The video pipeline's
  token can't be used for this.

### Mock tests

- Mock tests are **included in Premium** while Premium is switched on, and each pack can **also be sold on its
  own** (MT-01, 22 Dec: ₹199 for every pack). In the list, **Price (₹)** is saved when you leave the field and
  **Sold alone** switches the single-pack sale on or off; a pack's own page has the same price field and an
  **Also sell on its own, next to Premium** tick box. A pack priced 0 isn't sold on its own while Premium is on.
  Buyers keep the pack for good (full exams and explanations; the AI tutor and study plan stay Premium) and are
  listed under **Buyers**. If you switch Premium off, every pack is sold at its price.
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
  titled "<exam code> Practice Test <year>: 25 Free Questions" for search (long exam names drop the count), and
  shows up to 25 of these free
  questions: the 5 samples, then the topic pages' questions one per topic in turn (SEO-27). They're all public
  already, so nothing more of the full exams is shown.

### Daily search articles (SEO-28)

One article a day goes live on the blog at **9:00 India time**, by itself. The articles wait in
`backend/app/scripts/data/seo_blog_posts.json`, each with a `publish_on` date; the GitHub workflow **Publish the
day's article** publishes the ones whose date has come (a missed morning catches up the next day). A cloud
Claude task, **Daily SEO article**, writes the next one each day from the topic list in
`docs/seo/article-queue.md` and the rules in `docs/seo/article-brief.md`. Once live, an article is an ordinary
blog post: edit or unpublish it in **Blog** like any other (the daily run never overwrites a post that's
already on the site). Don't delete one: the next morning's run would put it back; to remove one for good, also
delete it from the data file. To stop the daily articles, pause the scheduled task at claude.ai/code/routines and
disable the workflow in GitHub → Actions.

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

**robots.txt** (**Website & SEO → SEO**) is served as you write it, plus a `Sitemap:` line pointing at
`/sitemap.xml` when your text has none, so search engines always find the sitemap.

**Where to start a topic.** Each course page shows a small card that points to the first course of its topic's learning path (for example "New to Microsoft Azure? Start with Azure Foundation"); the first course itself says "Start here". To change which course a topic starts with, reorder that topic's learning path. Courses that aren't on a topic path show no card.

**Course pages for search engines.** Each course page tells search engines its title and description (from the
course editor's **SEO** tab, or the course's own title and description), its trail (Home › Courses › course), and
the course facts: full description, price and whether it is free, language, that it is online and self-paced, and
how long it takes. A description longer than 160 characters is cut after its last full sentence that fits (or at a
whole word, with "…", if that would leave less than half), so keep the SEO description to about 150–160
characters and make its first sentence count. Keep SEO titles to about 40 characters: the site adds
" | WebMagic Informatica" after them.

### Public pages and caching

Catalog pages (home, courses, paths, certifications, course pages for logged-out visitors, header and footer)
are cached for up to 5 minutes so they load fast. Anything you change in admin (courses, menus, footer, SEO,
site features, featured courses, reviews...) clears that cache straight away, so you see it on the next load.
Numbers that change on their own, like enrolment counts, can take up to 5 minutes to update for visitors.

### Old website addresses

Links to the old WordPress site (for example `/location/aws-training-in-pune/`, `/course/<name>/`,
`/category/...`, `/about-us/`) now forward permanently to the closest page on this site (Courses, the course
itself, Blog, About...). Nothing to set up; ask for a new rule if the visitor report shows other old addresses.

## Tool logos (light and dark theme)

Tool and certification logos (Admin → Tools, Certs & Companies) show in both the light and the dark theme. Upload
the **official logo file as it is**: you don't need a separate dark version. When you add or change a logo, the site
checks how it looks on white and on the dark background. A black logo (GitHub, for example) turns light in the dark
theme, and a white or pale one turns dark in the light theme. Logos that read on both are left alone. Logos changed
another way, such as a course import, are checked within 10 minutes.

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

## Server errors (Error log)

**Settings → System → Error log** lists every unexpected server error (a page or action that broke, a scheduled
job that failed, an email or Google sync that didn't go through), newest first, in India time. Click
**Traceback** to see the technical detail to pass on to a developer.

**Error alert emails.** The first time a new *kind* of error appears, the site emails your notify address (the
Notify email on **Email sending**). A "kind" is the same error in the same place, for example a `KeyError` on the
course page; for emails the site sends, each email type (welcome, password reset and so on) is its own place. The
email says what the error is, where it happened, when it was first and last seen, how many times it has been
logged, and links to the Error log. It leaves out the error message itself, because a message can contain a
learner's email address, phone number or name: read it in the Error log. (If you add `{{message}}` to the email,
query values, email addresses and phone numbers are hidden in it.) While the same kind keeps happening you get at
most one email a day about it, so a burst of failures never floods your inbox. If the alert email itself can't be
sent (for example the email channel is down or the notify address is wrong), it shows in **Send logs** and the
Error log, and that kind won't be emailed again for a day, so check the Error log now and then too. Change the
wording or switch the email off in **Email triggers → Admin: server error alert**.

**"RazorpayUnavailable" (source razorpay).** Razorpay didn't answer a checkout in time, even after the site tried
again. The buyer saw "Payment service is slow, please try again." and was not charged (the payment window never
opened). A few now and then is Razorpay having a slow moment; many in a row means Razorpay is down (check
status.razorpay.com). To make sure nobody paid without getting their course, run the admin script
`payment_reconcile_check` (read-only, counts and dates only).

**Clearing old errors.** Once you've dealt with a batch of errors, pick a date in **Clear errors before** and click
**Clear**. The page tells you how many errors were logged before that day (India time) and asks you to confirm
before deleting them; newer errors stay. **Clear all** empties the whole log. Deleting can't be undone. The same
thing can be run from GitHub Actions (script `clear_error_logs`, see `docs/admin-scripts.md`).
