# CF-01..03: Contact form CAPTCHA (31 Dec 2026)

Owner request (31 Dec): the Contact us page gets fake, bot and marketing leads; "I want captcha". Plan: BLUEPRINT
v104. Branch `claude/contact-captcha`.

## Evidence before the change

Cloudflare, 17 to 31 Dec, form posts to `/contact`: about 12 got through (mostly US data centres), and about 110
failed (bots from Russia, the Netherlands and Lithuania posting a broken form). Nobody posted to `/api/contact`
directly.

## What was checked

| Check | Result |
|---|---|
| `tsc --noEmit`, `eslint` | clean |
| `next build` (production, with Cloudflare's test site key) | passes |
| Backend import | ok |
| New tests `tests/test_contact_captcha_db.py` (10): trap field gets "thanks" but nothing saved or emailed; no secret = no CAPTCHA; missing token refused; bad token refused (and the visitor IP is passed to Cloudflare); good token saved; Cloudflare unreachable lets the message through; network error handled; tokens from another host or form refused; test keys skip the host check | 10 passed |
| Cloudflare siteverify reachable from the server side (test secret) | `success: true` |
| Playwright, production build + backend with Cloudflare's always-pass test keys | **31 of 31 passed** (twice) |

Playwright covered, on desktop 1366 (light and dark), iPhone 13 and 320 px:
- the widget appears and fills in its token;
- no horizontal scroll (the compact widget is used under 300 px);
- the trap field is off-screen;
- a real send shows "Thanks for reaching out" and saves one row;
- at 320 px the trap field was filled on purpose: "thanks" is shown and nothing is saved;
- no CSP errors.

With Cloudflare blocked (as a strict ad blocker would), the send is refused with "Please complete the 'I'm not a
robot' check and send again." and nothing is saved. A note under the widget explains it couldn't load and gives
the email address. Switching light/dark after load re-draws the widget and still gives a token (4 of 4 runs).

## Independent review (separate agent)

No blockers. Fixed:
1. Rollout risk: documented that both keys go in before the deploy, and how to switch it off. The form now says
   when the check can't load (ad blockers) and gives the email address.
2. The trap field was named `website`, which autofill might fill for a real person. It's now `leave_blank`, and
   each dropped message is logged.
3. Tokens must come from our host and the contact form's action.
4. Cloudflare being unreachable is logged as an error.
5. The widget follows the light/dark switch.

Noted for later (6): the other public forms (lead forms, waitlist, newsletter) have no CAPTCHA yet; BLUEPRINT
says how to add it if bots move there.

## Screenshots (`screenshots/`)

`cf-contact-desktop-light.png`, `cf-contact-desktop-dark.png`, `cf-contact-phone-light.png`,
`cf-contact-320-light.png`, `cf-contact-refused.png`. The red "For testing only" label comes from Cloudflare's
test key and does not appear with the real key.

## Rollout

The trap field works as soon as this deploys. The CAPTCHA switches on once the owner creates the Turnstile widget
and adds the GitHub secrets `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`, then re-runs the deploy
(Y-58).
