# UI-01..05: tool logos readable in both themes: test report (24 Dec 2026)

Owner (24 Dec): "in the dark theme, black or dark icons aren't visible … if there's a light icon, its colour should
change. If the icon is visible in both themes, don't change it." Plan: BLUEPRINT v87. Design: HANDOFF "Tool logos in
both themes".

## Where tool logos appear (UI-01)

All tool and certification logos are `tools.icon_url` (Simple Icons CDN or an official file in blob storage) and are
drawn by `ToolAvatar` (`components/ui/tool-icon.tsx`) or the home rail's white tile (`components/home/course-rail.tsx`):

| Surface | Component |
|---|---|
| Course cards (catalog, home "latest", collections, explore tiles) | `ToolIconRow` → `ToolAvatar` |
| Home course rail (avatars next to the category; white tiles when a course has no cover) | `ToolAvatar`, white tile |
| Course page "Tools you'll learn" / "Prepares you for" | `ToolBadges` → `ToolAvatar` |
| Admin → Tools, Certs & Companies | `ToolAvatar` |
| Classrooms and events (switched off, rule 10) | `ToolAvatar` / partner logos: covered or out of scope |

The nav, certification pages and learning paths show no tool logos (learning paths show milestone badges, not tools).

## Audit: the 65 logos on live courses (UI-01)

Measured by `app/services/icon_tone.py` from the live files. "Reads on light/dark" is the share of the logo that does
not melt into the white card / the dark card (`#131b2e`).

| Logo | Reads on light | Reads on dark | Tone |
|---|---:|---:|---|
| Anthropic | 0.99 | 0.00 | `dark` |
| CodeQL | 1.00 | 0.00 | `dark` |
| GitHub | 0.99 | 0.00 | `dark` |
| GitHub Advanced Security | 0.99 | 0.00 | `dark` |
| GitHub CLI | 1.00 | 0.00 | `dark` |
| GitHub Codespaces | 0.99 | 0.39 | `dark` |
| GitHub Copilot | 1.00 | 0.00 | `dark` |
| GitHub Copilot CLI | 1.00 | 0.00 | `dark` |
| GitHub Desktop | 0.97 | 0.00 | `dark` |
| GitHub Projects | 1.00 | 0.00 | `dark` |
| Linux (Simple Icons, yellow Tux) | 0.00 | 1.00 | `light` |
| Trivy | 0.99 | 0.00 | `dark` |

`ok`, untouched (53): Apigee, Azure App Service, Azure Cosmos DB, Azure Cost Management, Azure DevOps, Azure Functions,
Azure Key Vault, Azure Kubernetes Service, Azure Load Balancer, Azure Monitor, Azure Policy, Azure SQL Database, Azure
Storage, Azure Virtual Machines, Azure Virtual Network, Bash, BigQuery, Claude, Cloud Run, Cloud SQL, Cloud Storage,
Compute Engine, Dependabot, Docker, Gemini, Git, GitHub Actions, Google Cloud, Grafana, Kubernetes, Kyverno, Looker,
Microsoft Azure, Microsoft Certified: Azure Security Engineer Associate, Microsoft Entra ID, Microsoft Sentinel,
Multipass, Nginx, OPA and Conftest, OpenAI, OpenSSH, PostgreSQL, Prometheus, pytest, Python, Redis, Sigstore cosign,
systemd, Terraform, Ubuntu, Visual Studio Code, VS Code, YAML.

Tuning notes: a first version flagged Azure Key Vault (white disc inside a blue ring) and Azure Cosmos DB / Functions
(pale cyan and yellow parts). They read fine on white, so the measure now ignores fills enclosed by an outline, and
the light-theme flip is stricter (official files are drawn for white pages). Nearest misses: Cosmos DB 0.46 on light
(kept), Codespaces 0.39 on dark (flipped). Vercel, Ollama, Apple, Next.js and HashiCorp black aren't on any live
course today; black marks like them are `dark` by the unit tests.

## Checks

| Check | Result |
|---|---|
| Backend unit tests `tests/test_icon_tone.py` (classifier: black/white/yellow marks, brand colours, two-tone, enclosed fills, avatars, PNG, broken files, unsafe SVGs, huge bitmaps, private hosts, stale tone) | 16 passed |
| DB test `tests/test_icon_tone_db.py` (sweep measures new logos, a logo changed by plain SQL is re-measured, unchanged ones aren't fetched again) | passed |
| Whole backend suite with a local Postgres | 173 passed |
| `python -c "import app.main"` | OK |
| Alembic: one head (`e5c2a8f4b7d1`), upgrade → downgrade -1 → upgrade | OK |
| Frontend `tsc --noEmit`, `eslint src`, `next build` | clean |
| Live logos re-measured after the review fixes | identical tones |

## Screenshots (UI-04)

A local production build of this branch, fed by the live public API through a test proxy: **before** = the API as
today (no tone, so nothing changes: the same as `main`); **after** = the same responses with the tone the new
classifier gives each logo (what the deployed backend will serve). Desktop 1440×900 and iPhone 13, light and dark;
home, catalog, three course pages and learning paths: 48 screenshots, curated ones in `ui-icon-themes/`.

- **No horizontal scroll** on any of the 48. No broken images.
- Logos flipped per page (after): dark theme — course GH-900 5 of 6, catalog 6 of 24, home 10 of 28, Linux course
  2 of 7, AI Builder 1 of 3; light theme — only the Linux Tux (1 per page where it appears). Logos marked `ok` show
  `filter: none` in every view.

| View | Before | After |
|---|---|---|
| GH-900 course, desktop, dark | ![](ui-icon-themes/before-course-gh900-desktop-dark.jpg) | ![](ui-icon-themes/after-course-gh900-desktop-dark.jpg) |
| GH-900 course, phone, dark | ![](ui-icon-themes/before-course-gh900-phone-dark.jpg) | ![](ui-icon-themes/after-course-gh900-phone-dark.jpg) |
| GH-900 course, desktop, light (unchanged) | ![](ui-icon-themes/before-course-gh900-desktop-light.jpg) | ![](ui-icon-themes/after-course-gh900-desktop-light.jpg) |
| Catalog cards, desktop, dark | ![](ui-icon-themes/before-catalog-desktop-dark-2.jpg) | ![](ui-icon-themes/after-catalog-desktop-dark-2.jpg) |
| Catalog cards, phone, dark | ![](ui-icon-themes/before-catalog-phone-dark-2.jpg) | ![](ui-icon-themes/after-catalog-phone-dark-2.jpg) |
| Linux course, desktop, light (Tux) | ![](ui-icon-themes/before-course-linux-desktop-light.jpg) | ![](ui-icon-themes/after-course-linux-desktop-light.jpg) |
| Linux course, phone, light | ![](ui-icon-themes/before-course-linux-phone-light.jpg) | ![](ui-icon-themes/after-course-linux-phone-light.jpg) |
| Linux course, desktop, dark | ![](ui-icon-themes/before-course-linux-desktop-dark.jpg) | ![](ui-icon-themes/after-course-linux-desktop-dark.jpg) |
| Home, desktop, dark | ![](ui-icon-themes/before-home-desktop-dark-2.jpg) | ![](ui-icon-themes/after-home-desktop-dark-2.jpg) |
| Home, phone, dark | ![](ui-icon-themes/before-home-phone-dark-2.jpg) | ![](ui-icon-themes/after-home-phone-dark-2.jpg) |
| AI Builder course (Anthropic), desktop, dark | ![](ui-icon-themes/before-course-ai-builder-desktop-dark.jpg) | ![](ui-icon-themes/after-course-ai-builder-desktop-dark.jpg) |
| Learning paths, phone, dark | ![](ui-icon-themes/before-learning-paths-phone-dark.jpg) | ![](ui-icon-themes/after-learning-paths-phone-dark.jpg) |

## Independent review

A separate agent reviewed the first commit. It confirmed the Tailwind filter classes compose correctly with the
`data-theme` dark variant, the stale-tone guard, `ToolRead` aliasing, non-square/palette images, and the migration.
Findings and fixes:

| Finding | Fix |
|---|---|
| A tiny PNG declaring 13000×13000 px used ~2 GB when decoded | Size checked before decoding; over 4096×4096 is refused (left `ok`); JPEG draft decode |
| The `<image>` strip could be bypassed (`<s:image>`, `>` in an attribute, `<feImage>`), letting resvg read a local file | SVGs with any `image`/`feImage` element (any prefix) or `<!ENTITY` are not rendered at all |
| Redirects followed to any host; timeout per read, not total | Redirects followed by hand (max 3), each hop https and resolving to public addresses only; one total deadline |
| Network fetches while a DB transaction is open (sweep held one for up to 50 fetches) | Sweep reads ids and URLs, ends the transaction, fetches, then writes each tone only if the logo is unchanged; inline measurement in requests capped at 3 s (the sweep catches the rest) |
| Undecodable files stored as `ok` for that URL; failing URLs retried every 10 min | Accepted: changing the URL re-measures; retries are cheap and random-ordered |
| Classroom partner logos not covered | Out of scope: classrooms are switched off (rule 10) |

## Not done / follow-ups

- No per-logo admin override: if a future logo is misjudged, adjust the thresholds in `icon_tone.py` (HANDOFF).
