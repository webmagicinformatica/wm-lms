#!/usr/bin/env python3
"""Search Console API client for Claude's sessions (SEO-16). Uses the refresh token that
connect.py saved; never prints a token. Standard library only.

    python3 -I ops/search-console/gsc.py sites
    python3 -I ops/search-console/gsc.py sitemaps
    python3 -I ops/search-console/gsc.py submit-sitemap https://webmagicinformatica.com/sitemap.xml
    python3 -I ops/search-console/gsc.py delete-sitemap <sitemap url>
    python3 -I ops/search-console/gsc.py query '{"startDate":"2026-09-24","endDate":"2026-12-23","dimensions":["query"],"rowLimit":100}'
    python3 -I ops/search-console/gsc.py inspect https://webmagicinformatica.com/courses/azure-foundation

What the API can't do (only the Search Console website can): request indexing of a URL,
the Removals tool, "Validate fix", users and permissions, settings. Not-indexed pages are
fixed on the site itself (redirects, noindex, canonical, sitemap) and checked here with
`inspect`.
"""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

HOME = os.path.expanduser("~/.config/wmi")
CLIENT_FILE = os.path.join(HOME, "gsc-oauth-client.json")
TOKEN_FILE = os.path.join(HOME, "gsc-oauth-token.json")
SITE = os.environ.get("GSC_SITE", "sc-domain:webmagicinformatica.com")
API = "https://searchconsole.googleapis.com"


def access_token():
    if not os.path.exists(TOKEN_FILE):
        sys.exit(f"Not connected: {TOKEN_FILE} is missing. The owner runs ops/search-console/connect.py once.")
    data = json.load(open(CLIENT_FILE))
    client = data.get("installed") or data.get("web")
    refresh = json.load(open(TOKEN_FILE))["refresh_token"]
    form = urllib.parse.urlencode({"grant_type": "refresh_token", "refresh_token": refresh,
                                   "client_id": client["client_id"],
                                   "client_secret": client.get("client_secret", "")}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(
                client.get("token_uri", "https://oauth2.googleapis.com/token"), data=form)) as r:
            return json.load(r)["access_token"]
    except urllib.error.HTTPError as e:
        body = json.loads(e.read() or b"{}")
        sys.exit(f"Token refused ({body.get('error')}): the owner runs connect.py again.")


def call(method, path, body=None):
    req = urllib.request.Request(API + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None)
    req.add_header("Authorization", f"Bearer {access_token()}")
    if body is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read()
        return e.code, (json.loads(raw) if raw else {})


def main(argv):
    if not argv:
        sys.exit(__doc__)
    site = urllib.parse.quote(SITE, safe="")
    cmd, args = argv[0], argv[1:]
    q = lambda u: urllib.parse.quote(u, safe="")
    if cmd == "sites":
        r = call("GET", "/webmasters/v3/sites")
    elif cmd == "sitemaps":
        r = call("GET", f"/webmasters/v3/sites/{site}/sitemaps")
    elif cmd == "submit-sitemap":
        r = call("PUT", f"/webmasters/v3/sites/{site}/sitemaps/{q(args[0])}")
    elif cmd == "delete-sitemap":
        r = call("DELETE", f"/webmasters/v3/sites/{site}/sitemaps/{q(args[0])}")
    elif cmd == "query":
        r = call("POST", f"/webmasters/v3/sites/{site}/searchAnalytics/query", json.loads(args[0]))
    elif cmd == "inspect":
        r = call("POST", "/v1/urlInspection/index:inspect", {"inspectionUrl": args[0], "siteUrl": SITE})
    else:
        sys.exit(f"Unknown command {cmd!r}.\n{__doc__}")
    print(r[0])
    print(json.dumps(r[1], indent=1))
    return 0 if r[0] < 300 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
