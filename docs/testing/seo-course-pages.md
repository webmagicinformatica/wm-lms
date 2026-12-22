# Test report: course pages for search engines (SEO-01..05)

22 Dec 2026 · branch `claude/seo-course-pages` · wm-content branch `claude/seo-azure-foundation`

## What was checked

| Check | Result |
|---|---|
| `tsc --noEmit` | pass |
| `eslint src` | pass, no warnings |
| `next build` with `API_URL` on a closed port (as in CI) | pass |
| Backend import, migrations, backend tests | not affected (no backend change); run by PR checks |
| wm-content `tools/validate.py --renderer` and `unittest` | pass (0 errors, 0 warnings) |
| wm-content `build-azure` | `page.json` carries the new `seo_title` and `seo_description` |

## Rendered output (built site, run locally against the live public API)

- `/robots.txt`: the admin text followed by a blank line and `Sitemap: https://webmagicinformatica.com/sitemap.xml`.
- `/courses/azure-foundation` (before the wm-content copy is imported):
  - `<meta name="description">` and `og:description` end at a full sentence: "…monitoring, security and cost."
    (was "…security and cost. 42…").
  - Course JSON-LD: full description (1,027 characters, no "…"), `image` the OG image (returns `image/png`),
    `inLanguage` "en", `offers.category` "Paid", price 129.00 INR, `hasCourseInstance` Online with
    `courseWorkload` "PT16H11M".
  - BreadcrumbList JSON-LD: Home › Courses › Azure Foundation, absolute URLs.
- `/courses/git-for-beginners` (same page code, content untouched): same structure, `courseWorkload` "PT15H54M",
  description cut at a full sentence.

## Helper checks

| Input | Output |
|---|---|
| Azure Foundation's old 213-character SEO description | its first sentence (152 characters) |
| 250 characters of words with no full stop | whole words, 160 characters with "…" |
| 200 characters with no space | 159 characters + "…" |
| `isoDuration` 0 / 45,000 s / 2,700 s / 7,200 s | null / PT12H30M / PT45M / PT2H |
| robots text with its own `Sitemap:` line | left as it is |
| empty robots text | only the Sitemap line |

## Not done, and why

- **Rich Results Test:** Google retired the Course info rich result in 2025, so the test shows no Course item.
  The BreadcrumbList is still a supported rich result; check it in the Rich Results Test after deploy, and the
  Course markup at validator.schema.org.
- **Screenshots:** nothing visible changed on public pages (the only visible change is one help sentence under the
  robots.txt box in admin).

## Independent review (a separate agent, 22 Dec)

No security, crash or invalid-markup problems. Findings and fixes:

| # | Finding | Fix |
|---|---|---|
| 1 | A "." at exactly character 160 ("Python3.5", "example.com") counted as a sentence end | Sentence ends are found in the whole text; a full stop counts only before whitespace and a capital, digit or the end |
| 2 | "e.g.", "vs." and list numbers ("1.") counted as sentence ends | Skipped (`NOT_SENTENCE_END`) |
| 3 | The now-full JSON-LD description read "VNets , compute" (tags became spaces) | `stripHtml` closes the space before punctuation |
| 4 | SEO title ~81 characters with " \| WebMagic Informatica" | Shortened to "Azure Course with Hands-On Labs" (55 in full) |
| 5 | Docs said "always a full sentence"; CHANGELOG placeholders | Docs state the 80-character fallback; PR numbers filled in |
| 6 | A cut could split an emoji | A trailing lone high surrogate is dropped |

Re-checked after the fixes: the six edge cases above, typecheck, lint, build and wm-content validation.
