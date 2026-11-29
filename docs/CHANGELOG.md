# Changelog

What changed on webmagicinformatica.com, newest first. Each entry links its PR.

## 29 Nov 2026

- **New student dashboard** (#PR_DASH): one Continue card beside a Today panel (streak, this week, points),
  Career snapshot (jobs, applications, mock interview score; blurred with one Get Premium for free learners,
  replacing the banner), your tracks, keep learning, Rewards with Refer a friend, saved lessons; a welcome
  card for new learners. Header no longer overflows at 1536 px.

- **Student dashboard redesign** (P2-17, PR pending): Continue card with the next lessons, Today panel
  (streak, week, points), Career snapshot (Premium numbers, or a blurred preview with one Get Premium
  button that **replaces the dismissible free-plan banner**), two track cards (started, then part-way,
  then suggested, with Start this track), recommendations, and a Rewards strip with a **Refer a friend**
  card. New learners get a welcome card with two suggested first courses and no wall of zeros.

- **Paths & tracks** (#113): a track is yours only after **Start this track**; Your tracks / You're already
  part-way into these / Recommended are separate. **Certificates** moved under Learn; **Rewards** and
  **Refer Friends** moved to the dashboard.

- **Phase 2: Premium awareness** (#112). While Premium is on: Free/Premium badge in the header and a plan
  row with **Upgrade to Premium** in the profile menu; **Go Premium** in the site menu for visitors;
  "Free plan" in the student sidebar; dismissible free-plan banner on the dashboard; **Ask AI** made
  prominent in lessons (card with starter questions + floating button; locked preview with a sample
  answer for free learners); lesson **Jobs** tab ("Finishing this course makes you eligible for these
  jobs", skills you'll earn, Add this course's skills to my CV); skills and jobs teaser on course pages;
  upgrade prompts after mock tests and on course completion; one shared upgrade component, at most one
  prompt per page.
- **CV upload reads every role** (#112): long CVs no longer cut off, two-column PDFs reassembled, a
  second pass when roles look missing.
- **Student area regrouped** (#110). Sidebar cut from ~19 to 10 items. Hubs with tabs: My Learning
  (Courses / Paths & tracks / Bookmarks), Career & Jobs (Jobs for you / CV Builder / Applications / Mock
  interviews), Rewards (Milestones / Achievements / Leaderboard). New Paths & tracks page with progress
  rings, course steps, Continue button and recommended tracks.
- **Premium apply tools** (#109). ATS check of the CV against each job; AI cover letter in four tones;
  application tracker (Saved → Applied → Interview → Offer / Rejected) with notes; weekly job-alert email
  on Mondays; AI mock interviews with per-answer scores and an overall verdict.
- **Job feed from company career pages** (#108). 26 starter companies read every morning; Cloud, DevOps,
  AI and Python roles in India or remote; duplicates dropped; closed roles unpublished; AI review; admin
  approval queue; Companies page with board detection; Feed settings; `fetch_jobs` script.
- `HANDOFF.md` for continuing from another account (#106); `grant_premium` script (#102); Premium Career
  became the single Premium plan (#92); Azure OpenAI connection (#90); onboarding, Mock Tests admin and
  admin regroup v1 (#89); CV builder (#88); AI job assessments and coach (#87); verified skills and job
  matching (#86); Premium Career plan (#85).

## Before 29 Nov 2026

Mock tests with Razorpay, AI course assistant, AI Models admin, referrals, LinkedIn certificate sharing,
self-paced mode, AWS SAA-C03 mock bank, certifications by vendor, AI blog posts, homepage revamp, focused
study screen, push notifications, visitor counter, daily report email, SEO and mobile fixes.
