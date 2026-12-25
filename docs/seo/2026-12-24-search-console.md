# Search Console findings, 24 Dec 2026 (SEO-06, SEO-15)

Read through the API (`ops/search-console/gsc.py`, owner sign-in, siteOwner). Search data: 24 Sep – 22 Dec 2026.

## Search traffic

- **Clicks come from people who already know the name.** The top query is "webmagic informatica" (34 clicks,
  position 1.8); other brand spellings add 6. Topic searches bring almost nothing yet.
- **Pages:** 98 clicks, 10,915 impressions. The homepage has 64 clicks. Next: a blog post (5), login (4),
  about (4), learning paths (3). Mock-test practice pages each get a click or two: they work.
- **"cloud computing classes near me"** (4,396 impressions, 0 clicks) is not a real opportunity: 3,507 of
  those impressions are from Brazil and 1 from India.
- **Local searches** from the old Thane centre still appear: "devops course in thane" (position 4.5),
  "aws course in thane" (2.6), "azure classes in thane" (9.2). The site sells online courses now.
- India gives 76 of 93 clicks. Desktop 63, mobile 29.

## Indexing (380 pages checked one by one: the sitemap plus every page Google showed)

The API has no "Pages" report, so the 798 not-indexed URLs Search Console counts can't be listed. Most are
URLs that aren't in today's sitemap (old WordPress pages, lesson pages, links with `?` options). Checked here:

| Google's status | Pages | Mostly |
|---|---:|---|
| Submitted and indexed | 189 | 54 of 58 published course pages (Azure Foundation included), 61 mock-test pages, 15 paths, 14 posts |
| URL is unknown to Google | 105 | 93 mock-test practice pages and 9 certification pages added recently; Google last read the sitemap on 23 Dec (230 of its 332 URLs) |
| Discovered, not indexed | 45 | 28 mock-test, 12 certification pages; 3 GitHub exam-prep courses (GH-200, GH-500, GH-900) |
| Crawled, not indexed | 22 | 11 mock-test, 5 certification and 6 course pages, including **AZ-104** and **AWS Cloud Practitioner** |
| Not found (404) | 6 | old live-class pages: `/classrooms`, `/events`, `/talk-to-advisor` |
| Excluded by noindex | 6 | 5 unpublished courses and 1 path (intended) |
| Alternate with canonical | 5 | `www.` and `?page=` copies (fine) |
| Redirect | 2 | `http://` copies (fine) |

**What "crawled, not indexed" means here:** Google read the page and decided it adds little next to pages it
already has. Each exam has up to three pages that say similar things (course, certification page, mock test):
for AZ-104 Google kept the certification and mock-test pages and dropped the course. This is what the keyword
map (SEO-09) fixes: each page gets a different job and search phrase.

## Done on 24 Dec

- Removed the six 2018 WordPress sitemaps (`page-`, `post-`, `lp_course-sitemap.xml`, http and https) from
  Search Console: they no longer exist on the site. Only `sitemap.xml` is left.

## Next fixes (tracker)

- SEO-17: old live-class URLs return 404 (one, `/classrooms/agentic-ai-training-online`, is still in Google):
  redirect them permanently to `/courses`.
- SEO-18: `www.webmagicinformatica.com` serves the same pages as the main address: redirect `www` to the main
  address.
- SEO-09 (keyword map) now also covers the course / certification / mock-test overlap, starting with AZ-104 and
  AWS Cloud Practitioner.
