# Phase 10a · Safety: test report (19 Dec 2026)

Items: P10-01 (HTML cleaned on every write), P10-02 (stable keys; video never deleted), P10-03 (DB tests in CI),
P10-04 (renderer blocks internal host names). PRs: wm-lms #190, renderer #36.

## Automated checks

| Check | Result |
|---|---|
| `python -c "import app.main"` | ok |
| Alembic: one head; `upgrade head`, `downgrade -1`, `upgrade head` (migration `e4a9c2f7b1d3`) | ok |
| Backend tests with `TEST_DATABASE_URL` (local Postgres 16) | 101 passed, 0 skipped |
| New tests | `test_content_html.py` (allowlist, iframe bypasses, idempotence, validators, backfill dry run and apply), `test_content_keys_db.py` (key match, rename/move keeps ids, key change keeps rows, no sharing of another course's key, `--replace` and the Azure script never delete video) |
| ruff on new files; `tsc --noEmit`; `eslint` on changed files | clean |
| Renderer `no-internal-hosts` step, run against a scratch repo | VM-style author fails; clean commit passes; unreadable base fails; host name in the PR title fails |
| PR checks on GitHub (database tests now run there) | see PR #190 |

Before this change the CI Backend job skipped every database test (`TEST_DATABASE_URL` was not set). Turning them
on found two stale autopay tests (they assumed a ₹399 plan; a migrated database has ₹499) and a missing `httpx`
dev dependency: both fixed.

## Independent review (separate agent)

No high findings.

| Finding | Severity | Outcome |
|---|---|---|
| M1 iframe host check bypassed by `https://evil.com\@www.youtube.com/...` (Python and browsers parse it differently) | medium | fixed: the whole `src` must match a YouTube `/embed/<id>` or Vimeo `/video/<n>` pattern; `allow` dropped; tests added |
| M2 renderer check passes when the commit range can't be read | medium | fixed: `set -euo pipefail`, plain assignment, empty range fails |
| L1 a PR description edited later isn't re-checked | low | fixed: `edited` events (the render jobs skip them) |
| L2 a key changed in the bundle made a duplicate lesson (Azure: deleted the lab) | low | fixed: same row, new key; test added |
| L3 two "has a video" rules | low | fixed: the importer uses the delete guard's rule too |
| L4 untrusted iframe with inner text left an empty frame | low | fixed |
| L5 course descriptions allowed pictures/embeds (shown in cards) | low | fixed: `clean_rich_html` |
| L6 a database restore brings back uncleaned HTML | low | documented in HANDOFF |
| L7 raw `<tags>` inside code in two outline bundles | low | P10-05 |
| L8 `update_docker_for_beginners` deletes video-less lessons without the learner-record check | low | P10-06 |

## Live checks after deploy

- Deploys of #190 and #191 succeeded; `/health` 200.
- `clean_content_html` dry run on the live database: 786 rows (493 lesson bodies, 292 lab instructions, 1 course
  description). Almost all of it is entity normalisation (`&quot;` → `"`, `&mdash;` → `—`, `<br/>` → `<br>`) and
  attribute order. Real removals: raw `<placeholder>` tags inside code (already invisible in browsers; P10-05) and
  picture styles. The picture size/centring styles are now kept (#191); a second run with `--apply` cleaned the 786
  rows, dropping only a light background, padding and a caption font size on 3 lessons.
- `find_text dabeer.ai` found two leftovers on AWS Foundation (description, SEO title); `remove_dabeer_mentions
  --apply` fixed both (owner request P2-35).
- Playwright on the live site, desktop 1440×900 and iPhone 13: AWS Foundation course page, a preview lesson, the home
  page. All 200, no horizontal scroll, meta descriptions read as plain text. Screenshots:
  `screenshots/p10a-{course,lesson,home}-{desktop,phone}.png`.
