# P10-45: real product logos in lesson videos (test report, 23 Dec 2026)

Owner, 22 Dec: "whenever the lessons are being written or recorded, we use actual icons of the products …
Don't draw product logo. Try to find a product logo and use it." Built in `wm-course-renderer` PR #86.
Lab videos (screen recordings) are out of scope.

## What was built

- **Library**: `assets/logos/` in the renderer, 430 files with `index.json` (key, name, aliases, source URL, source
  file, kind) and `LICENSES.md` (sources and terms). Sources: AWS Architecture Icons (Icon-package_07312026),
  Azure Public Service Icons V25, Google Cloud icons (core products and product sets), the CNCF artwork repository,
  Simple Icons 16.41.0 (CC0) and devicon 2.18.0 (MIT), in that order of preference. Nothing drawn, traced or
  AI-generated; files are unmodified apart from a missing `viewBox` and the fill of Simple Icons marks (their
  recorded brand colour, or black where the real logo has several colours).
- **Matching** (`src/logos.js`): aliases as whole words, case-insensitive, longest first; exact case for names
  that are ordinary words; short names shared between clouds only in that cloud's lessons; no fuzzy guesses.
- **On screen**: title cards, bullets that start with or bold a product, diagram boxes, compare headings; never
  quiz, code or recap scenes. A light rounded tile behind every logo; `object-fit: contain`, never stretched.
- **Writers**: `"icon"` on a scene or the job, `[icon:<key>]` in an item, `"none"` to turn off. Unknown or
  malformed keys fail `validate-jobs`.

## Checks

| Check | Result |
|---|---|
| `npm run check` (syntax, sample job, `validate-jobs` on every job file, daily tests, TOTP, logo tests) | Pass: daily 42/42, logos 12 tests |
| Renderer CI on PR #86 (no internal hosts, job files, sample render with real voice) | Pass on the final commit (8fe13ac): all three jobs green; merged |
| wm-content PR #24 (writer rules in the generator prompt, README) | `tools/validate.py --renderer` 0 errors, 107 unit tests OK, run locally: GitHub Actions did not start jobs in the private repos (billing, Y-41) |
| Existing jobs that gain logos with no edits | 300 of 611 English jobs (324 title cards, 326 bullets, 201 diagram boxes, 118 compare headings) |
| False-positive scan: every (matched text → logo) pair across all 611 jobs listed and read | Fixed `.github/…` paths matching GitHub; the rest correct |
| Contact sheets of every logo on its tile (`library-sheet-1..4.jpg`) | All load; tall CNCF files overflowed the tile until the tile became a flex box; wordmark-only files dropped |
| Stills of real lessons at 1080p, looked at full size | AWS (AIF-C01 service drill), Google Cloud (ADK to Cloud Run), Kubernetes/CNCF (Kyverno admission), GitHub Actions (action types), Azure (capstone), sample job |
| Phone (frame scaled to 390 px wide, `aws-bullets-phone-390px.jpg`) | Logos read at the same scale as the text beside them (vendor colour and shape); title and diagram logos are larger |

Stills in `docs/testing/screenshots/p10-45/`:
`aws-title.jpg`, `aws-bullets.jpg`, `aws-diagram.jpg`, `gcp-diagram.jpg`, `k8s-title.jpg`, `k8s-diagram.jpg`,
`github-title.jpg` (title names JavaScript and Docker, neither is the course's product, so no title logo by
design), `github-diagram.jpg`.

## Fixed during testing

- Diagram boxes with the logo above the label overlapped in tall columns → logo beside the label; stacked above it
  only in wide pipelines (4+ steps), with every box the same height.
- A GitHub Actions lesson got the JavaScript logo on its title → title cards use the only product the title names,
  or the course's product, else none.
- "Runs on Linux, Windows and macOS" got a Linux logo → bullets need to start with the product or bold exactly it.

## Independent review (separate agent: licensing and visual quality)

Findings and what was done:

- Multicolour marks (Gmail, Google Workspace apps, Gemini, Firebase, Airtable…) were flattened into one brand
  colour → shown in black instead, or devicon's full-colour file where one exists (Firebase, Colab, Hugging Face,
  Neovim, pytest, Pulumi, Logstash).
- LICENSES.md overstated provenance (Simple Icons and devicon are not vendor kits) → reworded to say exactly what
  each source is; vendor kits stay preferred.
- HashiCorp logos from devicon were the pre-2023 marks → HashiCorp's current product marks via Simple Icons
  (sourced from hashicorp.com/brand).
- Aliases matching ordinary words or the wrong product (Notation, Gatekeeper, v0, SUSE, Dockerfile, bare Flux,
  Harbor, Envoy, Rook, Packer, Nomad, Consul, Alpine, Litmus, Puppet; Copilot after Microsoft/Azure/Security,
  Copilot Studio; Vault inside "Key Vault") → removed or guarded, with tests.
- devicon's Go file is the Gopher mascot, and the OpenSSL, Splunk, Zapier and gRPC files are wordmarks too small to read → dropped.
- Malformed `[icon: …]` markers could show on screen → any `[icon:…]` is stripped and validated.
- A logo that failed to load was silently removed → the render now fails (the files ship with the renderer).
- Uneven heights in stacked diagrams → equal heights.

## Not included (no official file found)

OpenAI/ChatGPT/Codex, Microsoft Entra ID (the product icon), Kustomize, Teams/Outlook/Excel, GitHub Advanced
Security/CodeQL/Packages/Pages marks, systemd/OpenSSH/SELinux/firewalld, HashiCorp Boundary/Waypoint/HCP, plus Go,
OpenSSL, Splunk, Zapier, gRPC, Dex and Cortex (left out on review). Listed under `misses` in `index.json`.

## Existing videos

Not re-rendered for this item. About 300 of the 611 English lessons (49%) would gain logos. Videos re-rendered from
now on (P10-43's re-render included) get them.
