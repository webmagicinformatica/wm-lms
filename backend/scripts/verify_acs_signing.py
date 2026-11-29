"""Offline checks for app.services.azure_email (no network, no database).

Run from backend/:  PYTHONPATH=. .venv/bin/python scripts/verify_acs_signing.py

1. The HMAC signer matches an independent computation of Azure's scheme
   (string-to-sign = VERB\\npath_and_query\\nx-ms-date;host;x-ms-content-sha256,
   key = base64-decoded access key, signature = base64(HMAC-SHA256)), and a
   fixed known vector.
2. Access-key sends sign exactly the bytes they send, for the send call and
   the status poll, and never send a Bearer token.
3. The managed-identity path is unchanged: Bearer token from IMDS, same URL,
   params and JSON body as before, no HMAC headers.
4. Endpoint validation, and the key never shows in repr or error messages.
5. The status poll: 401/403 raise; other answers count as accepted (202 already
   happened); the key hint skips base64 padding.
"""

import base64
import hashlib
import hmac
import json
import sys

from app.services import azure_email as az

KEY = base64.b64encode(b"0123456789abcdef0123456789abcdef").decode()  # test-only key
DATE = "Sun, 29 Nov 2026 10:00:00 GMT"
URL = "https://wm-acs.india.communication.azure.com/emails:send?api-version=2023-03-31"
BODY = b'{"hello": "world"}'

failures = 0


def check(name: str, cond: bool) -> None:
    global failures
    print(("PASS " if cond else "FAIL ") + name)
    if not cond:
        failures += 1


def independent_signature(verb: str, host: str, path_and_query: str, body: bytes, key_b64: str, date: str) -> tuple[str, str]:
    content_hash = base64.b64encode(hashlib.sha256(body).digest()).decode()
    to_sign = "\n".join([verb, path_and_query, ";".join([date, host, content_hash])])
    mac = hmac.digest(base64.b64decode(key_b64), to_sign.encode(), "sha256")
    return content_hash, base64.b64encode(mac).decode()


# 1. Signer vs independent computation and a fixed vector -------------------
h = az.sign_request("POST", URL, BODY, KEY, date=DATE)
exp_hash, exp_sig = independent_signature(
    "POST", "wm-acs.india.communication.azure.com", "/emails:send?api-version=2023-03-31", BODY, KEY, DATE
)
check("content hash matches", h["x-ms-content-sha256"] == exp_hash)
check("date header passed through", h["x-ms-date"] == DATE)
check(
    "authorization header matches independent computation",
    h["Authorization"] == f"HMAC-SHA256 SignedHeaders=x-ms-date;host;x-ms-content-sha256&Signature={exp_sig}",
)
# Fixed vector, derived outside Python with openssl:
#   printf "%s" BODY | openssl dgst -sha256 -binary | base64
#   printf "POST\\n<path>\\n<date>;<host>;<hash>" | openssl dgst -sha256 -mac HMAC -macopt key:<raw key> -binary | base64
check("known vector: content hash", exp_hash == "X48E9qOokqqrvdts8nOJRJN3OWDUoyWxBf7kbu9DBPE=")
check("known vector: signature", exp_sig == "H3FgPtWqdZUn9Kx0nSyPh0dP2Rn0E2GjxAkHx0wKaDo=")
g = az.sign_request("GET", "https://wm-acs.india.communication.azure.com/emails/operations/abc?api-version=2023-03-31", b"", KEY, date=DATE)
check("empty-body hash for GET", g["x-ms-content-sha256"] == base64.b64encode(hashlib.sha256(b"").digest()).decode())
try:
    az.sign_request("POST", URL, BODY, "not base64 !!", date=DATE)
    check("bad key rejected", False)
except RuntimeError as exc:
    check("bad key rejected without echoing it", "not base64" not in str(exc))


# Fake HTTP layer for 2 and 3 -------------------------------------------------
class Resp:
    def __init__(self, status: int, headers=None, payload=None):
        self.status_code, self.headers, self._payload, self.text = status, headers or {}, payload or {}, ""

    def json(self):
        return self._payload


calls: list[tuple] = []


def fake_post(url, params=None, headers=None, json=None, data=None, timeout=None):
    calls.append(("POST", url, params, dict(headers or {}), json, data))
    return Resp(202, {"operation-location": "https://wm-acs.india.communication.azure.com/emails/operations/op1?api-version=2023-03-31"})


def fake_get(url, headers=None, timeout=None, **kw):
    calls.append(("GET", url, None, dict(headers or {}), None, None))
    return Resp(200, payload={"status": "Succeeded"})


az.requests.post = fake_post
az.requests.get = fake_get

# 2. Access key -----------------------------------------------------------------
cfg = az.AcsConfig("https://wm-acs.india.communication.azure.com", "DoNotReply@example.com", az.ACCESS_KEY, KEY, "admin")
calls.clear()
az.send_sync("learner@example.com", "Hi", "<p>x</p>", reply_to="team@example.com", config=cfg)
post, get = calls[0], calls[1]
ph = post[3]
check("access key: no Bearer token", not ph["Authorization"].startswith("Bearer"))
check("access key: body sent as signed bytes", post[5] is not None and post[4] is None)
sent = json.loads(post[5])
check("access key: body fields", sent["senderAddress"] == cfg.sender and sent["replyTo"] == [{"address": "team@example.com"}])
_, sig = independent_signature("POST", "wm-acs.india.communication.azure.com", "/emails:send?api-version=2023-03-31", post[5], KEY, ph["x-ms-date"])
check("access key: send signature verifies over the sent bytes", ph["Authorization"].endswith(f"Signature={sig}"))
_, gsig = independent_signature("GET", "wm-acs.india.communication.azure.com", "/emails/operations/op1?api-version=2023-03-31", b"", KEY, get[3]["x-ms-date"])
check("access key: status poll is signed", get[3]["Authorization"].endswith(f"Signature={gsig}"))

# 3. Managed identity (env settings, original call shape) ---------------------------
az._get_token = lambda: "TOKEN123"
mi = az.AcsConfig("https://wm-acs.india.communication.azure.com", "DoNotReply@example.com")
calls.clear()
az.send_sync("learner@example.com", "Hi", "<p>x</p>", reply_to=None, config=mi)
post, get = calls[0], calls[1]
check("managed identity: URL", post[1] == "https://wm-acs.india.communication.azure.com/emails:send")
check("managed identity: params", post[2] == {"api-version": "2023-03-31"})
check("managed identity: headers are just the Bearer token", post[3] == {"Authorization": "Bearer TOKEN123"})
check("managed identity: JSON body", post[4] == {
    "senderAddress": "DoNotReply@example.com",
    "recipients": {"to": [{"address": "learner@example.com"}]},
    "content": {"subject": "Hi", "html": "<p>x</p>"},
} and post[5] is None)
check("managed identity: status poll uses Bearer", get[3] == {"Authorization": "Bearer TOKEN123"})

# Operation URL on another host is never called with credentials.
az.requests.post = lambda *a, **k: (calls.append(("POST",)), Resp(202, {"operation-location": "https://evil.example.com/x"}))[1]
calls.clear()
az.send_sync("learner@example.com", "Hi", "<p>x</p>", config=mi)
check("foreign operation-location is not polled", len(calls) == 1)

# 4. Validation and secrecy ----------------------------------------------------
check("endpoint normalised", az.normalize_endpoint(" https://Wm-Acs.India.Communication.Azure.com/ ") == "https://wm-acs.india.communication.azure.com")
for bad in [
    "http://wm.communication.azure.com",
    "https://evil.com",
    "https://communication.azure.com.evil.com",
    "https://wm.communication.azure.com/path",
    "https://wm.communication.azure.com:8443",
    "https://user:pw@wm.communication.azure.com",
    "https://wm.communication.azure.com?x=1",
    "https://evilcommunication.azure.com",
]:
    try:
        az.normalize_endpoint(bad)
        check(f"endpoint rejected: {bad}", False)
    except ValueError:
        check(f"endpoint rejected: {bad}", True)
check("sender check", az.is_valid_sender("DoNotReply@x.azurecomm.net") and not az.is_valid_sender("not-an-email"))
check("repr hides the key", KEY not in repr(cfg))


def failing_post(*a, **k):
    r = Resp(401)
    r.text = f"denied for {KEY}"
    return r


az.requests.post = failing_post
try:
    az.send_sync("a@example.com", "s", "b", config=cfg)
    check("error raised", False)
except RuntimeError as exc:
    check("error message never contains the key", KEY not in str(exc))

# 5. Status poll: refused / odd answers (send already accepted with 202) ------
az.requests.post = fake_post
az.time.sleep = lambda *_: None
for code, payload, expect_raise, name in [
    (401, {}, True, "poll 401 raises 'refused the status check'"),
    (403, {}, True, "poll 403 raises"),
    (500, {}, False, "poll 500 counts as accepted"),
    (200, "BADJSON", False, "poll bad JSON counts as accepted"),
]:
    polls = []

    def odd_get(url, headers=None, timeout=None, _c=code, _p=payload, **kw):
        polls.append(1)
        r = Resp(_c, payload=_p)
        if _p == "BADJSON":
            def bad():
                raise ValueError("not json")
            r.json = bad
        return r

    az.requests.get = odd_get
    try:
        az.send_sync("a@example.com", "s", "b", config=cfg)
        check(name, not expect_raise and len(polls) == 1)
    except RuntimeError as exc:
        check(name, expect_raise and "refused the status check" in str(exc) and len(polls) == 1)

check("key hint skips '=' padding", az.key_hint("abcdWXYZ==") == "WXYZ" and az.key_hint("") == "")

print(f"\n{'ALL PASSED' if failures == 0 else f'{failures} FAILED'}")
sys.exit(1 if failures else 0)
