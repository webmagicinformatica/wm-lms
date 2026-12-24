#!/usr/bin/env python3
"""One-time sign-in that gives Claude's tools full Search Console API access (SEO-16).

Run it yourself in a terminal on the dev VM (not through Claude, so no code or token
ever appears in a chat):

    python3 -I ~/wm-lms/ops/search-console/connect.py

It needs the OAuth client file from Google Cloud at ~/.config/wmi/gsc-oauth-client.json
(see README.md). It prints a Google link; open it, sign in as the Search Console owner
(info@webmagicinformatica.com) and allow access. Your browser then lands on a page that
won't load ("127.0.0.1 refused to connect"): that is expected. Copy that page's full
address from the address bar and paste it here. The script stores a refresh token at
~/.config/wmi/gsc-oauth-token.json (only you can read it) and checks the access.

The token can only use Search Console (scope `webmasters`), nothing else in the Google
account. To take access back: myaccount.google.com -> Security -> Third-party access,
or delete the token file. Standard library only (the VM has no pip).
"""
import base64
import hashlib
import json
import os
import secrets
import sys
import urllib.error
import urllib.parse
import urllib.request

HOME = os.path.expanduser("~/.config/wmi")
CLIENT_FILE = os.path.join(HOME, "gsc-oauth-client.json")
TOKEN_FILE = os.path.join(HOME, "gsc-oauth-token.json")
SCOPE = "https://www.googleapis.com/auth/webmasters"
REDIRECT = "http://127.0.0.1:8765/"
# Fixed Google endpoints: never taken from the client file, so an edited file can't send the
# code, the secret or the token anywhere else.
AUTH_URI = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URI = "https://oauth2.googleapis.com/token"


def error_body(e):
    try:
        return json.loads(e.read() or b"{}")
    except ValueError:
        return {"error": f"HTTP {e.code}"}


def load_client():
    if not os.path.exists(CLIENT_FILE):
        sys.exit(f"Missing {CLIENT_FILE}: download the OAuth client (Desktop app) JSON and save it there.")
    data = json.load(open(CLIENT_FILE))
    client = data.get("installed") or data.get("web")
    if not client or "client_id" not in client:
        sys.exit("That file isn't an OAuth client JSON (expected an 'installed' Desktop app client).")
    return client


def post_form(url, form):
    req = urllib.request.Request(url, data=urllib.parse.urlencode(form).encode())
    try:
        with urllib.request.urlopen(req) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        body = error_body(e)
        sys.exit(f"Google refused the sign-in: {body.get('error')!r}: {body.get('error_description', '')!r}")
    except urllib.error.URLError as e:
        sys.exit(f"Couldn't reach Google ({e.reason}). Check the internet connection and try again.")


def save_token(data):
    """Atomic write, mode 600 from the start, never through a symlink."""
    os.makedirs(HOME, mode=0o700, exist_ok=True)
    tmp = TOKEN_FILE + ".new"
    try:
        os.unlink(tmp)
    except FileNotFoundError:
        pass
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    os.fchmod(fd, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump(data, f)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, TOKEN_FILE)


def main():
    client = load_client()
    verifier = secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    state = secrets.token_urlsafe(16)
    url = AUTH_URI + "?" + urllib.parse.urlencode({
        "client_id": client["client_id"], "redirect_uri": REDIRECT, "response_type": "code",
        "scope": SCOPE, "access_type": "offline", "prompt": "consent", "state": state,
        "code_challenge": challenge, "code_challenge_method": "S256",
    })
    print("\n1. Open this link, sign in as the Search Console owner and click Allow:\n")
    print(url)
    print("\n2. The browser then shows a page that won't load. Copy its full address and paste it here.\n")
    pasted = input("Address: ").strip()
    parsed = urllib.parse.urlparse(pasted)
    if (parsed.scheme, parsed.hostname, parsed.port) != ("http", "127.0.0.1", 8765):
        sys.exit("That isn't the address Google sent you to. It starts with http://127.0.0.1:8765/")
    query = urllib.parse.parse_qs(parsed.query)
    if query.get("error"):
        sys.exit(f"Google said: {query['error'][0]!r}")
    if not secrets.compare_digest(query.get("state", [""])[0], state):
        sys.exit("That address is from a different sign-in. Run the script again and paste the newest address.")
    code = query.get("code", [""])[0]
    if not code:
        sys.exit("No code in that address. Copy the whole address, starting with http://127.0.0.1")
    tok = post_form(TOKEN_URI, {
        "grant_type": "authorization_code", "code": code, "redirect_uri": REDIRECT,
        "client_id": client["client_id"], "client_secret": client.get("client_secret", ""),
        "code_verifier": verifier,
    })
    if "refresh_token" not in tok:
        sys.exit("Google gave no refresh token. Remove the app at myaccount.google.com -> Security -> "
                 "Third-party access, then run this again.")
    save_token({"refresh_token": tok["refresh_token"], "scope": tok.get("scope", SCOPE)})
    print(f"\nSaved {TOKEN_FILE}.")
    req = urllib.request.Request("https://searchconsole.googleapis.com/webmasters/v3/sites",
                                 headers={"Authorization": f"Bearer {tok['access_token']}"})
    try:
        with urllib.request.urlopen(req) as r:
            sites = json.load(r).get("siteEntry", [])
    except urllib.error.HTTPError as e:
        msg = error_body(e).get("error", {})
        msg = msg.get("message", "") if isinstance(msg, dict) else msg
        sys.exit(f"The token is saved, but the check failed ({e.code}: {msg!r}). Make sure the Search "
                 "Console API is on in webmagic-prod and that you signed in as the owner, then tell Claude.")
    except urllib.error.URLError as e:
        sys.exit(f"The token is saved, but Google couldn't be reached for the check ({e.reason}). Tell Claude.")
    print("Search Console properties this sign-in can use:")
    for s in sites:
        print(f"  {s['siteUrl']}  ({s['permissionLevel']})")
    if not sites:
        print("  none: you may have signed in with an account that isn't a Search Console user.")
    print("\nDone. Tell Claude: \"Search Console is connected\".")


if __name__ == "__main__":
    main()
