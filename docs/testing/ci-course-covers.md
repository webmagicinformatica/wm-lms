# Test report: house-style covers for every course (CI-01..CI-05)

24 Dec 2026 · PRs #354, #355 (merged) and this PR

## What was done

- `set_course_images --missing` (read-only) lists every course without a cover (not archived) with its tools and
  sections. `set_course_images <slugs>` now skips a course that already has a cover unless `--replace` is passed.
- 26 covers rendered with `docs/design/course-images/render.js` (same composition as the LFCS, PCA and Docker
  covers), uploaded and set: run 51483529383 printed "cover set" for all 26 and skipped none.
- `--missing` after the deploy (run 51483447340): 27 courses without a cover, the 26 above plus
  `aiops-for-devops-and-cloud-engineers` (Coming soon). No draft course was missing one. The AIOps cover followed in #380 (run 51485266096); `--missing` afterwards (run 51485311343): 0 courses without a cover.
- KCNA, CKA, CKAD, CKS and Kubernetes: Zero to Pro got their covers from their own course sessions (#360, #362,
  #363, #365, #371). The covers made for them here were dropped and theirs were kept.
- AZ-104, AZ-305, AZ-401, AZ-900, the Google Cloud ACE/Digital Leader/Architect courses and other courses that
  already had an (older-style) cover were left alone, as asked.

## Icons

- Official marks only, from Simple Icons (CC0): the current release, plus the AWS service marks from Simple Icons 13
  (later releases dropped them; the earlier AWS covers use the same files). Microsoft marks aren't in Simple Icons,
  so the Azure AI courses use the generic line glyphs, as the AZ-900 and Azure Foundation covers do. Nine generic
  glyphs were added (terminal, chart, bot, chat, doc, search, briefcase, users, mic). No hand-drawn logo.
- Tiles follow each course's tools list and outline (from the live catalog), or the official exam outline for
  shells with no tools yet.

## Independent review

A separate agent compared every icon file with the Simple Icons packages (all match exactly), checked each cover
against its course's tools and the reference covers, and found nothing clipped, invisible or off-style. Its 8
suggestions were applied before merge: Python (uv and YAML instead of pandas and Jupyter), Networking (AWS instead
of Cloudflare), AI-103 (own centre glyph so it doesn't look like AI-901), Platform Engineering (FinOps glyph instead
of PagerDuty), DOP-C02 (ECS and a terminal glyph instead of Docker and Git), Google Cloud Foundation (Cloud Storage
instead of BigQuery), GCP DevOps Engineer (server glyph instead of Git), n8n (neutral chat colour).

## Live checks (24 Dec, Playwright, live site)

| Page | Desktop 1440 | iPhone 13 |
|---|---|---|
| `/courses` (catalog) | 200, covers shown, no horizontal scroll | 200, covers shown, no horizontal scroll |
| HashiCorp Vault, AWS Security Specialty, GCP DevOps Engineer course pages | 200, cover in the purchase card | 200, cover loads, no horizontal scroll |
| Python (Coming soon) page | 200, cover shown | 200, no horizontal scroll |
| Console errors | 0 | 0 |
| Broken cover images | 0 | 0 |

Share images: `/courses/<slug>/opengraph-image` for Vault, CAPA and SAP-C03 return `image/png` 200 with the new
cover in the frame (screenshots below).

Screenshots: `docs/testing/screenshots/ci-course-covers/`: `desktop-catalog.jpg`, `iphone13-catalog.jpg`,
`desktop-aws-security.jpg`, `iphone13-python-coming-soon.jpg`, `og-hashicorp-vault-associate-exam-prep.jpg`,
`og-capa-argo-exam-prep.jpg`.

## Checks

- `ruff` and module import of `set_course_images`; PR checks (Backend, Frontend) green on #354, #355.
- Existing cover JPGs unchanged (byte-identical) after the render runs.
