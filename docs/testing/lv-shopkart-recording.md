# LV-14: ShopKart capstone lab videos, recorded on a real deployment (1 Jan 2027)

The three ShopKart capstone labs (`azure-foundation.capstone-shopkart-1/2/3`) were re-recorded on the lab VM with
the P9-31 flow (`rec.sh`, the portal browser, live identity blur), following
[`shopkart-recording-brief.md`](../shopkart-recording-brief.md). One deployment served all three parts: group
`rg-azlab-capstone`, Central India, plan B1 (no quota fallback was needed).

## What was run and seen on camera

| Part | Take | Checks (all passed) |
|---|---|---|
| 1 | 1442 s | Group with `app=shopkart`, `env=dev`; storage account (LRS, secure transfer, no anonymous access, Entra default, TLS 1.2); your own Storage Blob Data Contributor; private containers `product-images` and `orders`; catalogue upload listed `cap.svg`, `mug.svg`, `products.json`, `tee.svg`; vault (RBAC, 7 days, no purge protection), your Secrets Officer role, `order-signing-key` set (output only its URI); identity `id-shopkart-web`; three roles, each printed with the end of its scope |
| 2 | 1522 s | `app.py` scroll; zip; plan and web app with the identity; settings; zip deploy (`RuntimeSuccessful`); portal Identity and Deployment Center; `az rest` says `Resolved`; browser order 2 mugs + 1 cap = ₹1,147 with a receipt; curl: health ok, products, order ₹599, `receipt_valid: true`; order blobs in the CLI and the portal (Entra auth); log tail and portal Log stream; the setting holds only the reference; a direct picture URL gets 409 |
| 3 | 903 s | Resource Graph lists all 5 resources; the identity's 3 roles; scale to 2 (the second instance answered after about 4 minutes: 9 + 3 of 12 requests), one browser order, back to 1; portal group delete (with the second confirmation), wait, vault purge; proof: health `000`, no `rg-azlab` groups, no deleted vaults |

Cost: well under ₹15 (about an hour of B1 plus a few minutes of a second instance, and pennies of storage and
Key Vault). Nothing is left in the subscription.

## Editing and blur

- Narration is English only (Kokoro `am_fenrir` at render time), second person, no course name. Each part has cards
  (hook, title, goal, what you need, the architecture, why, steps, a common mistake, recap, next) and screen lines;
  part 3's design review reads the guide's eight points and gives model answers for reliability and security.
- Idle stretches were cut (frame-difference detection), and the terminal spans were set by hand so each line ends
  on its command's output. Estimated lengths: about 7, 7 and 6 minutes.
- Blur: live identity blur while recording, plus a blur over the bottom link-preview bubble for the whole of every
  part (it showed the subscription id and tenant), and over the elevated-access banner on IAM pages.
- A Chrome "save password" bubble and a tab hover card sat over the top corners for all of part 1 and the first
  731 s of part 2. They are covered in the proxy with clean header strips cut from part 3, plus white fills on
  portal pages, or an empty Cloud Shell patch while the shell is maximised. The env-vars Source column was under the
  bubble, so the narration doesn't claim it (the `Resolved` check and the reference check prove it instead).
- Stills of every proxy were checked for names, ids and the subscription id.

## Guide fixes from the real portal (wm-content #189)

Primary service label; `+ Add container`; the identity's region defaults to East US, Isolation scope; the part 1
and part 3 checks print each resource's type and each role with the end of its scope (no subscription id); the
env-vars Source reads "Key vault"; the order download writes to `~/order.json` (`/dev/stdout` fails in Cloud
Shell); Log stream's table view; the second instance can take a few minutes.

## Next

The lab-videos chat runs `rerender_video_labs --apply` and `lab-render` (en) for the three labs, removes the old
Hindi versions and checks the stills.
