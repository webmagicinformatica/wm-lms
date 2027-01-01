# SEO-28: daily search articles (31 Dec 2026)

**Change.** Six articles (written by three agents from `docs/seo/article-brief.md`, exam facts checked on the
official pages on 25 Dec, sources kept in each post's `sources`) in `backend/app/scripts/data/seo_blog_posts.json`
with `publish_on` 1–5 Jan 2027; `create_seo_blog_posts` publishes the due ones; workflow `publish-articles.yml`
runs it at 09:00 IST; `run-course-script` can run it by hand (`--update`, `--apply`). Blog tables and code
blocks scroll inside the article. Topic queue (35) and brief in `docs/seo/`.

## Checks

| Check | Result |
|---|---|
| `pytest tests/test_seo_blog_posts.py tests/test_p6_growth.py` (python:3.12 container) | 10 passed (file valid, unique slugs; validator catches long title, bad excerpt, duplicate or bad slug, bad date, script/h1/event attributes) |
| `import app.main`; `create_seo_blog_posts.load()` | OK, 6 posts |
| Titles / excerpts | 51–55 / 134–147 characters |
| Internal links in the six articles | all real pages (titles checked, since an unknown slug also answers 200), except the two articles' links to each other (published together on 1 Jan) |
| Queue main pages (35 rows) | all 200 |
| Time-sensitive facts re-checked 31 Dec | AWS Advanced Networking retired 31 Dec (row removed, text past tense); MLA-C02 and AIB-C01 rows say "see the exam page" for time and questions; AIB-C01 fee "$100 standard ($50 during the beta)"; AZ-400 retirement 1 Feb 2027 stated with AZ-401 |
| CKA commands | read through (kubeadm upgrade order, RBAC, NetworkPolicy, Gateway API, HPA, StorageClass); not run on a cluster |
| `tsc`, `eslint`, `next build` | clean |
| Playwright 1280 / 390 (AWS table, CKA code) | before the fix the AWS table overflowed the phone by 24 px; after `prose-table:block overflow-x-auto`: 0 px on both |

Screenshots: `docs/screenshots/seo-28/` (category and date there come from the local stand-in, not the real post).

Known: the new posts have no cover image (the blog shows its gradient placeholder), like any post without one.

## Independent review (Opus)

Checked the riskiest facts on the official pages (CKA, AZ-104 study guide, AZ-400/AZ-401, Terraform 004, AWS
rupee prices, MLA/AIB/ANS): all match; commands correct; every link a real page. Fixed: the AZ-104 plan
scheduled three mock exams (the pack has two, in Premium: day 29 now retakes the weaker one); "some courses are
paid" → the courses are paid, with free preview lessons; full mock exams now said to be in Premium (three
articles and the brief); AIB-C01 beta fee; MLA-C01/C02 dates worded exactly; ₹8,553 also for Business; Azure
Monitor Insights name; the script no longer creates tags or categories for posts still waiting; excerpt rule
120–160 in both brief and code; the brief's date rule handles a writer that fell behind; deleting a post in
admin is documented (it would come back); table scrolling limited to phones so desktop tables keep full width.
