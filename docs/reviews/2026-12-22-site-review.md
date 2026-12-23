# Website review: what to cut, fix and improve (22 Dec 2026, P9-05)

Scope: the live site, webmagicinformatica.com, as a signed-out visitor.

- **Pages:** 22 key pages on desktop (1366 px) and phone (iPhone 13), out of the 139 URLs in the sitemap.
- **Checks per page:** status code, console errors, sideways scroll, load time, LCP and CLS on a throttled phone,
  title, description, canonical, OG image, structured data, alt text, tap targets and page weight.
- **Screenshots:** `screenshots/site-*.png`.

Tick a box to have it built. Each ticked item becomes a tracker row.

## What's already good

- **Every page loads cleanly:** all 22 pages return 200, with no console errors and no sideways scroll on any page on
  phone or desktop.
- **Fast:**
  - Largest content shows in 0.8 to 1.8 s on a throttled 4G phone, and 0.5 to 1.1 s on desktop.
  - Nothing jumps while loading (layout shift 0).
- **SEO basics are in place:** every page has its own title, description, canonical, OG image and structured data. Mock
  test and course pages have rich FAQ, Course and Product data.
- **The design is consistent and polished**, and every page has exactly one H1.

## 1. Fix first (wrong or misleading today)

- [ ] **1.1 `/pricing` sells plans we no longer offer.** It's in the main menu and it shows:
  - a "7-Day Free Trial", which Premium doesn't have;
  - **Standard ₹800/month**, including a "monthly group doubt-clearing session" (live classes, switched off);
  - Premium as "₹499/month";
  - the header line "billed monthly — cancel anytime".

  Standard looks dearer than Premium and promises less. ![](screenshots/site-pricing-phone.png)

  **Proposal:** make `/pricing` show what's actually sold:
  - Premium (monthly auto-pay ₹499, 1 year ₹2,999);
  - single courses (one-time);
  - single mock tests (₹199, one-time);
  - the free readiness check.

  Alternatively, redirect `/pricing` to `/premium` and add a short "Or pay once" section there. The old Trial and
  Standard plans disappear either way.
- [ ] **1.2 Premium is described three different ways.** The homepage and /premium say "Monthly auto-pay, cancel
  anytime". The upgrade prompts (mock test pages, course pages, readiness result) say "₹499 / 30 days", which sounds
  like a one-off pass. /pricing says "One-time payment" in one card and "billed monthly" in another. **Proposal:** use
  one phrase everywhere, e.g. "₹499/month, cancel anytime", plus "or ₹2,999 a year" where there's room.
- [ ] **1.3 The Docker course's Google title says "Free Hands-On Docker Course", but the price is ₹99.** Searchers
  who click expecting free will bounce. **Proposal:** fix the SEO title and description, or make it free if that's the
  intent (it's the reference course and a good free entry point). This is your call.
- [ ] **1.4 Blog posts are by "Ada Admin".** This placeholder author is on 6 posts, and one post has a plain gradient
  in place of a cover image. Dates mix "July 13, 2026" and "11/28/2026" (US style). ![](screenshots/site-blog-post.png)
  **Proposal:** a real author (for example "WebMagic Informatica team", with the logo), a cover image on every post,
  and Indian-style dates ("13 Jul 2026") everywhere.
- [ ] **1.5 The Community page shows "0+ Events" and "6+ Discussions"** next to "3,060+ Members". Events are switched
  off, and these numbers make the community look empty. **Proposal:** remove the Events counter, and hide counters
  until they're meaningful. Alternatively, drop Community from the main menu until it's active.
- [ ] **1.6 Leftover live-class wording.** A homepage testimonial says "what I learned in this **classroom**".
  **Proposal:** choose a different review.

## 2. Simplify (cut, merge, hide)

- [ ] **2.1 Remove Google AdSense, or limit it to the blog.** It loads on every page, including course and mock-test
  sales pages: about 250 KB of scripts, the heaviest thing on the homepage. Every ad slot checked was **unfilled**, so
  it costs speed and trust and earns nothing. A paid learning site with ads beside "Buy" buttons also looks cheaper.
- [ ] **2.2 The homepage hero has two buttons that do the same thing:** "Browse courses" and "See the courses ↓".
  **Proposal:** keep one, and make the second **"Take a free readiness check"**. That's the best free hook, and the
  page title already says "Courses and Mock Tests", but the hero never mentions mock tests.
- [ ] **2.3 Jobs in the top menu sends visitors to a login wall** (/jobs redirects to /login). **Proposal:** a public
  teaser page (a few example matched roles, blurred, with "Sign up to see your match score"), or show Jobs in the
  menu only when signed in.
- [ ] **2.4 The footer misses the products we sell.** "Resources" holds only Blog; Mock Tests, Premium, Jobs and
  Certifications aren't there. The footer categories ("DevOps, AI / ML") also don't match the homepage filters
  (DevOps, Agentic AI, Cloud, Security). **Proposal:**
  - Learn: Courses, Mock tests, Certifications, Learning paths.
  - Career: Premium, Jobs.
  - Resources: Blog, Community.
  - Company: About, Contact.
- [ ] **2.5 One upgrade prompt per page, on the course page.** A signed-out visitor on a course page sees "Log in to
  enroll ₹99", a blurred "Jobs … Get Premium" card and the mock-test card's Premium line. **Proposal:** keep the
  enroll bar and the free readiness check, and make the Jobs card a plain "14 roles use these skills" with no
  Premium button.

## 3. Polish

- [ ] **3.1 Tap targets that are too small on phones:** review-carousel dots are 6×6 px, carousel arrows 28×28 px,
  and footer links about 16 px tall. Aim for 44 px (dots can keep their look with a larger invisible hit area).
- [ ] **3.2 Partner logos are large PNGs:** microsoft.png is 89 KB and ibm.png 45 KB. Use SVGs (a few KB each).
- [ ] **3.3 Generic meta descriptions:** certification pages and blog posts fall back to the site-wide description,
  and learning paths have very short ones (54 characters). Generate one per page from its own content.
- [ ] **3.4 Sitemap:** `/premium`, the main sales page, isn't in `sitemap.xml`. Add it.
- [ ] **3.5 Page caching:** public pages are sent with `Cache-Control: no-store`, so Cloudflare fetches every visit
  from Azure (time to first byte 300 to 800 ms). Caching the signed-out version of catalogue, course, mock-test and
  blog pages for a few minutes would make them load near-instantly. This needs care so signed-in headers aren't
  cached; it's a medium-size change.
- [ ] **3.6 Course counts:** the homepage says "All 15 courses", the sitemap lists 16 course pages, and the /courses
  page links 9. Check which number is right (coming-soon courses may be counted differently) and use one source.

## Suggested order

1.1 and 1.2 (pricing and Premium wording), 2.1 (ads), 1.3 and 1.4 (SEO title and blog author), then 2.2 to 2.5, then
polish. Items 1.1, 1.2 and 2.1 are each about a day's work.
