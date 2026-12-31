# Test report: ShopKart capstone rebuilt (LV-11, LV-12, LV-15), 31 Dec 2026

Owner rule (30 Dec): big picture first, the why of every component, the running result, clean-up shown. Owner
(31 Dec): re-record the three labs on a real deploy. This report covers everything up to the recording, which is
LV-14 (the lab VM, Y-57).

| Shipped | PR |
|---|---|
| ShopKart app (`tools/lab-apps/shopkart`), guides 1-3 rewritten, lesson 42 script | wm-content #169 |
| Cards for the three labs (no course name, architecture card), default tag "HANDS-ON LAB" | renderer #141 |
| Lesson 42 job (diagram of what the labs build, outro to the labs) | renderer #142 |
| `rerender_video_labs` (replace a lab's own video after 3 days, admin-approved, 7 days) | wm-lms #544 |
| Recording brief for the lab VM | wm-lms #544 (`docs/shopkart-recording-brief.md`) |

## Checks

| Check | Result |
|---|---|
| App against Azurite: `/healthz`, products, images, order 201, `GET` order with `receipt_valid: true` | pass |
| Error paths: bad body, empty, unknown id, bad qty → 400; unknown image, missing order → 404; hand-edited order blob → 400 | pass |
| Docker image builds (245 MB), runs as a non-root user | pass |
| Browser flow (Playwright): browse → cart → order → receipt; phone 390 px, no horizontal scroll; a failed order shows its error | pass |
| Guides: the heredocs in part 2 equal the app files; seed script reproduces the seed (`tools/tests/test_lab_apps.py`) | pass |
| `az` flags checked against Microsoft Learn (independent review): `env create --logs-destination log-analytics`, `containerapp create --registry-identity`, Key Vault reference with a user-assigned identity, `logs show --format text` | pass |
| wm-content `validate.py --renderer` | 0 errors, 0 warnings |
| Cards: 11 stills per lab checked (no overlap, nothing cut, no course name); `npm run check` | pass |
| Lesson 42: `validate-jobs --strict` (2778 files); silent render stills of the new diagram and outro | pass |
| wm-lms: migration up/down, `import app.main`, `test_video_pipeline_db.py` + `test_content_library_db.py` (16 passed, incl. abandoned uploads), CI | pass |
| Lesson 42 claim: `rerender_video_lessons` dry run "would claim", then `--apply` "claimed for 7 days" | pass |
| Lesson 42 re-rendered: daily run with `only` (English "blob: attached", then Hindi "hi: attached", both published) | pass |

## App Service switch (31 Dec, later)

Registry builds are paused on free-credit, trial and student subscriptions, so part 2 now zips the code in Cloud Shell
and deploys it to App Service (wm-content #173, renderer #143). Checks:

| Check | Result |
|---|---|
| Every command checked against Microsoft Learn (agent research, Nov-Dec 2026 docs); B1 Linux Central India ₹1.67/h | pass |
| The guide's zip (`python3 -m zipfile`) extracted and run with the guide's exact gunicorn start command against Azurite: `/healthz` ok with the instance, order 201, the log line | pass |
| An unresolved Key Vault reference: `/healthz` 500 with "Key Vault reference not resolved" | pass |
| `bash -n` on every shell block of the three guides; `test_lab_apps`; `validate.py --renderer` | pass |
| The `.bashrc` clean-up line removes only the saved URL | pass |
| Cards (arch, concept, recap) and lesson 42's new diagram: rendered stills checked | pass |
| Second independent review of #173 (6 findings: clean-up kept part 1, names after a restart, renamed app, quota fallback, instance loop, minutes) | fixed |
| Lesson 42 re-rendered again with the App Service narration (claim, English attached, Hindi attached) | pass |
| Test-run session's static check of #169: findings 1 (registry), 2 (purge after either route), 3 (URL saved before delete), 4 (retry the secret), 5 (workspace, now moot) | fixed |

## Independent review

A separate agent reviewed the replace path and the guides. Fixed: an upload left unattached no longer blocks a
claim for ever; "not attached to any course" message; usage on a bare `--key`; the page shows a failed order;
hand-edited order blobs answer 400; part 2 re-declares `ACR`; the Hindi track is re-made in the same `lab-render`
run (brief and HANDOFF). The first review's ten findings on the guides were fixed earlier (one, a public image, is
moot since learners build the image).

## Not yet done

- The real Azure recording of the three labs (LV-14, Y-57): the lab VM session, which this session doesn't touch.
- Lab videos replaced and checked (LV-15): after the recording.
