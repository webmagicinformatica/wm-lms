# Test report: words people search (SEO-26)

25 Dec 2026 · branch `claude/seo-search-words`

Source: Google suggestions for India for 30 seed searches ("devops course" → "devops course syllabus", "devops
course fees", "devops roadmap"; "cka exam" → "cka exam cost in india"; …), and a competitor review of 20 searches
(`docs/seo/2026-12-25-competitor-analysis.md`).

| Check | Result |
|---|---|
| `tsc`, `eslint src`, `next build` | pass |
| Course page (Docker, live data) | "Course syllabus" heading; "One-time course fee · yours forever" |
| CKA certification | "USD 445 (about ₹41,400), one retake and two simulator sessions included" |
| Terraform Associate | "USD 70.50 (about ₹6,600) plus locally applicable taxes and fees" |
| AWS Cloud Practitioner | "USD 100 (about ₹9,300)" |
| AZ-104 ("Price varies by country") | unchanged: no dollar amount to convert |
| Playwright desktop 1280 and phone 390 (`docs/screenshots/seo-26/`) | fee shown with rupees in the facts (desktop) and hero tile (phone); horizontal overflow 0 |
| DevOps path JSON | valid; description 151 characters; the syllabus FAQ lists the path's courses in order and points to the list for live / coming soon (no count to go stale) |

Found and fixed while checking: the rupee figure first went to the end of long fees, then caught the comma after
"USD 445"; it now sits right after the amount. `withRupees` is not exported (Next.js page files may export only
page items).

Fees that say "varies by country" or "United States" (Microsoft) get no rupee figure: India's price differs. Microsoft exams say "Price varies by country", so they show no rupee figure; their India prices are a follow-up.

## Independent review (a separate agent)

Fixed: the syllabus FAQ called GitOps, observability and platform engineering "coming soon" though they went live on
25 Dec (now no live/coming-soon split or count in the text); "$445 USD" put the rupee figure between the amount and
"USD" (the pattern now takes the trailing "USD"); US-only prices ("USD 99 in the United States, varies by country")
no longer get a rupee figure.
