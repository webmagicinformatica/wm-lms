# Test report: old live-class pages and the www address (SEO-17, SEO-18)

24 Dec 2026 · branch `claude/seo-redirects` · PR #435

| Check | Result |
|---|---|
| `tsc --noEmit`, `eslint src` | pass |
| `next build` with `API_URL` on a closed port | pass |
| `caddy validate` (caddy:2) on the new `Caddyfile` | valid |
| Built site against the live API: `/classrooms`, `/classrooms/agentic-ai-training-online`, `/events`, `/events/<id>`, `/talk-to-advisor` | 308 → `/courses` |
| Same: `/courses/azure-foundation` | 200 |
| PR checks (Frontend, Backend) | see the PR |

After deploy: `https://www.webmagicinformatica.com/<path>` must answer 308 to the same path on
`https://webmagicinformatica.com`, and the five paths above 308 to `/courses`.

## Independent review (a separate agent)

Nothing serious; no loop; the Caddy block is valid; `requireLiveTraining` is used only by the five pages, and the
redirect comes before any streaming, so it is a real HTTP 308.

| Finding | Fix |
|---|---|
| `/classrooms/[slug]` metadata called the API (404 while live training is off) and could race the redirect, giving some crawlers (Bingbot, Twitterbot) a 404 | `generateMetadata` calls `requireLiveTraining()` first |
| A 308 is cached by browsers; if live training comes back, some visitors keep landing on `/courses` | Kept: live training is switched off (CLAUDE.md rule 10). Noted in HANDOFF |
| www redirect: people signed in on `www` sign in again once; a tab left open on `www` may fail one form post | Accepted (one-off) |
| Two comments still said these pages 404; no test report | Comments updated; this report |
