# TR-01..05: Website traffic, people and bots (30 Dec 2026)

Owner request (30 Dec): look at yesterday's traffic, then "instead of leaving bots out of the report, add a
filter". Plan: BLUEPRINT v99. Branch `claude/traffic-filter`.

## Why

On 29 Dec the site's own counter showed a record 1,459 visitors. Cloudflare showed `/login` alone got 7,489
page loads that day, nearly all from US and Singapore data centres posing as desktop Chrome, plus Baidu's
crawler. Only 2 failed logins, so it is crawling, not an attack. These bots run JavaScript, so the visit beacon
counted them as people. Bots that name themselves were dropped entirely.

## What was checked

| Check | Result |
|---|---|
| `tsc --noEmit`, `eslint src` | clean |
| `next build` (production) | passes |
| Backend import (`import app.main`) | ok |
| Migration `2aaf6cab82e5`: upgrade, downgrade, upgrade (local Postgres 16) | ok; page-view key becomes `day, path, kind` |
| New tests `tests/test_site_traffic_db.py` (4): people/bot counts and page views, filtered top pages, landing pages and referrers, daily report counts people, a visitor that turns automated becomes a bot | 4 passed |
| Full backend suite | 191 passed, 5 failed: all in `test_icon_tone.py`, which fail the same way on `main` (unrelated) |
| `GET /api/admin/traffic?range=7d&audience=people` (local, seeded 95 days) | 200; totals split into people, named and likely bots |
| `/robots.txt` (local) | `Disallow: /login` and `/signup` added to every `User-agent` group (checked with `*` only, a shared `*`+Bingbot group, an own Googlebot group, empty text, and text with no groups) |
| Playwright, production build, desktop 1366, iPhone 13, 320 px; People, Bots and All each | **63 of 63 passed** |

Playwright covered: page status 200, heading, the filter tab marked current, **no horizontal scroll**, 30 bars
for 30 days, the 7/30/90-day links keep the filter, top pages listed, the hover readout on a bar
("… people · … bots"), the per-day table (7 rows for 7 days), the dashboard tile ("Visitors (people)" with
"N bots not counted"), and no console errors.

Fixed after looking at the screenshots: the chart's top value touched the legend; the People filter showed the
same number twice (Visitors and People); the shared date picker cut the dates off at 320 px (also on Analytics).

## Independent review (separate agent)

No high findings. Fixed: (1) robots.txt no longer blocks learner pages, which carry `noindex` (earlier SEO
decision); (2) the extra lines go into every `User-agent` group, after its last `User-agent` line; (3) bad or
half-filled custom dates fall back to the last 7 days instead of an error page; (4) chart bars are no longer
silent keyboard stops (the table is the accessible view); (5) a visitor that shows as automated later in the day
becomes a bot; (6) the `site_stats` script counts people the same way; (7) the dashboard note reads "N bots not
counted". Re-checked after the fixes: tsc, eslint, build, 4 tests, Playwright 63 of 63.

## Screenshots (`screenshots/`)

- `tr-traffic-desktop-people.png`, `tr-traffic-desktop-bots.png`, `tr-traffic-desktop-all.png`
- `tr-traffic-desktop-hover-table.png` (hover readout and the table), `tr-traffic-desktop-dark.png`
- `tr-traffic-phone-people.png`, `tr-traffic-phone-bots.png`, `tr-traffic-phone-all.png`
- `tr-traffic-320-people.png`
- `tr-dashboard-tile.png`

Local data is seeded sample traffic, not live numbers.

## Limits

- "Likely bot" is a rule, not proof. A real person who opens only the login page and leaves is counted as a
  likely bot, so People can be slightly low. Bots that browse several pages like a person are still counted as
  people.
- robots.txt only stops crawlers that obey it. The filter handles the rest.
- Days before this change have no named bots (they were never stored); likely bots are worked out for old days too.
