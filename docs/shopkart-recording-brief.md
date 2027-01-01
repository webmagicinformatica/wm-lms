# Recording brief: the ShopKart capstone labs on a real deploy (LV-14, LV-15)

Owner (31 Dec): "You should ideally re-record those videos with proper application deployment, and then showing
them how to access the application." The three ShopKart capstone labs are re-recorded the way the other Azure
Foundation lab videos were made: a real screen recording of a real Azure deployment on the lab VM, rendered by
`lab-render`. **No generated substitute.** Read with [`azure-lab-recording-handover.md`](azure-lab-recording-handover.md)
(the VM flow, blur, frame check, upload) and the owner's rules in BLUEPRINT ("Big picture, why, running result").

## What is ready (in this order)

| What | Where | State |
|---|---|---|
| The fixed guides (real app deployed as code to App Service, big picture, why, demo, clean-up) | wm-content `labs/azure-foundation.capstone-shopkart-{1,2,3}/guide.html`, app in `tools/lab-apps/shopkart` | wm-content #169, App Service switch #173 |
| Cards for the three labs (no course name, `arch` card) | renderer `labs/azure-foundation/capstone-shopkart-{1,2,3}/cards.js` | renderer #141, App Service cards #143 |
| Replacing the published videos (they are over 3 days old) | LMS `rerender_video_labs` (Actions → run-course-script) | wm-lms #544, deployed |

## Before recording

1. The guides are merged (the recording follows the live guide; fix the guide in wm-content wherever the real portal
   differs, as before).
2. On the VM: the owner's signed-in portal, subscription "Visual Studio 1", resource group `rg-azlab-capstone` only
   (every other group blurred). `TAG` from the setup lab exported in Cloud Shell.
3. No registry or image: the app's code is zipped in Cloud Shell and deployed to App Service, which works on
   credit subscriptions (owner via parent, 31 Dec). If the B1 plan hits a quota error, follow the guide's fallback
   (another region, then F1) and say so in the narration.

## What each video shows (record in one sitting: the parts chain, under ₹15 in all: the B1 plan is about ₹1.7 an hour)

**Part 1 (about 12 minutes of video):** open on the `arch` card (part 1 lit) and say what ShopKart is, what the
learner has at the end, how one order flows (browser → App Service → the app → Blob / Key Vault, as the identity) and which
part builds what. Then each component as it is created, with its what / why / what breaks without it / the
alternative (the guide's table): group, storage and the two containers, the catalogue upload, Key Vault and the
secret (value never shown), the identity and its three scoped roles. End on "Check your work".

**Part 2 (about 15 minutes):** `arch` (part 2 lit). The app's files pasted (scroll through `app.py` and say what each
route does, and what is *not* in it: no key, no password) and zipped; the plan and the web app with the identity;
the settings, explaining each (`keyVaultReferenceIdentity`, the Key Vault reference, `SCM_DO_BUILD_DURING_DEPLOYMENT`,
the start command); `az webapp deploy` running. Portal: Identity, Environment variables (Key vault Reference, green
tick), Deployment Center logs; the `az rest` status `Resolved`. **Then the running app:** open the URL in the browser, show the three products, add
2 × mug and 1 × cap, place the order, read the receipt line. Then `curl` on `/healthz`, `/api/products`,
`POST /api/orders` and `GET /api/orders/<id>` (`receipt_valid: true`). Then the evidence: the `orders` blobs (CLI and
portal), the log lines (`az webapp log tail` and the portal Log stream), the setting that is a
reference and not the value (`az webapp config appsettings list`), and the anonymous image URL refused (409).

**Part 3 (about 10 minutes):** `arch` (all lit). Fleet query (every part, three roles), scale out to two
instances (two instance ids from `/healthz`, one order in the browser, back to one), the design review questions (read them out, a model
answer for two), then the clean-up shown in full: delete the group, purge the vault, and the proof (`echo $URL`,
curl fails, both lists empty).

Narration as before: calm, second person, Kokoro `am_fenrir`. **English only: Hindi is paused (owner, 31 Dec)**, so no Hindi script. No course
name anywhere (say "this lab", "the next lab").

## Publishing (replaces the old videos)

1. For each lab, an admin allows the replacement (7 days): Actions → **run-course-script** →
   `rerender_video_labs` with `--key azure-foundation.lab-capstone-shopkart-1 --key azure-foundation.lab-capstone-shopkart-2 --key azure-foundation.lab-capstone-shopkart-3`,
   first as a dry run, then with `--apply`.
2. Upload the blurred proxies and scripts to `lab-recordings/azure-foundation/capstone-shopkart-{1,2,3}/` as before,
   then run **lab-render** with `lab` = `azure-foundation/capstone-shopkart-N`, `langs` = `en` and the lab's id.
   The attach replaces the old video and deletes its files. Hindi is paused (owner, 31 Dec): the attach of a
   replacement allowed by `rerender_video_labs` also removes the old Hindi track (it describes the old capstone).
3. Checks before calling it done: stills from the start, middle and end of each video (no identity, no course name,
   the shop visible in part 2), the lab page plays the new English video and offers no old Hindi track, and a report in `docs/testing/lv-shopkart-recording.md`.
