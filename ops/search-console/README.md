# Search Console API access (SEO-16)

Claude's sessions use the Search Console API for `sc-domain:webmagicinformatica.com` with **full**
API access (scope `webmasters`): search data, URL inspection, and adding or removing sitemaps. Access is
the owner's own Google sign-in (OAuth), because Search Console refuses new service accounts ("email not
found" for `wmi-search-console`, which does exist: Google issues it tokens. A Google bug with new service
accounts has been reported since May 2026).

Files on the dev VM, never in the repo or in chat:

| File | What | Made by |
|---|---|---|
| `~/.config/wmi/gsc-oauth-client.json` | OAuth client (Desktop app) from Google Cloud | the owner, once |
| `~/.config/wmi/gsc-oauth-token.json` | refresh token, mode 600 | `connect.py` |

## Owner: set it up once (about 10 minutes)

In the **Google Cloud console**, project **webmagic-prod** (the Search Console API is already on):

1. **Google Auth Platform** (APIs & Services → OAuth consent screen) → **Get started**. App name
   `WMI Search Console`, support email `info@webmagicinformatica.com`. Audience: **Internal** if it is
   offered (only when webmagic-prod belongs to a webmagicinformatica.com Google Workspace), otherwise **External**. Contact email: yours. Agree, **Create**.
2. Only if you chose External: **Audience** → **Publish app** → Confirm. (While an app is "Testing",
   Google ends its sign-ins after 7 days.)
3. **Clients** → **Create client** → Application type **Desktop app**, name `wmi-search-console-cli` →
   **Create** → click **Download JSON** in that dialog right away (Google shows the secret only then).
4. Put that file on the dev VM as `~/.config/wmi/gsc-oauth-client.json` (in VS Code, drag it into the
   `~/.config/wmi` folder and rename it), then in a terminal: `chmod 600 ~/.config/wmi/gsc-oauth-client.json`.
5. In your own terminal on the VM (not through Claude): `python3 -I ~/wm-lms/ops/search-console/connect.py`.
   Open the link, sign in as **info@webmagicinformatica.com**, and allow. If Google says "Google hasn't
   verified this app", click **Advanced → Go to WMI Search Console**: it is your own app. The browser then
   shows a page that won't load; copy its whole address into the terminal.
6. The script lists the property with its permission (`siteOwner`). Tell Claude it is connected.

**To take access back:** myaccount.google.com → Security → Third-party access → WMI Search Console →
Remove, or delete `gsc-oauth-token.json`.

## Claude: using it

`python3 -I ops/search-console/gsc.py <command>`: `sites`, `sitemaps`, `submit-sitemap <url>`,
`delete-sitemap <url>`, `query '<Search Analytics JSON>'`, `inspect <url>`. It never prints a token.
The `webmasters` scope is full control of the properties this sign-in can manage (the owner's choice,
24 Dec), including adding or removing a property; `webmasters.readonly` is the fallback if write access is
ever unwanted.

The API can't request indexing, use the Removals tool, press "Validate fix", or change users and settings;
those stay in the Search Console website (owner). Not-indexed pages are fixed on the site itself
(redirects, `noindex`, canonical, sitemap) and then checked with `inspect`.
