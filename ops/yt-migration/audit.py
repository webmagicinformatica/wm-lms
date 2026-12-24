#!/usr/bin/env python3
"""Quick pre-render audit of prepared lessons (P8-27): prints narration lines and on-page text that still carry
dabeer.ai, YouTube or "free course" wording, so the lesson's spec can fix them before the (slow) render and check.js.
  python3 ops/yt-migration/audit.py <work-root> <lesson>...     (HTML hits may be in hidden elements: check.js decides)
"""
import json
import os
import re
import sys

BAD = re.compile(r"dabeer|d\s*a\s*b\s*e\s*e\s*r|subscri|in the description|the comments|this channel|on the channel|instagram"
                 r"|\blecture\b|\bfree (?:course|series|beginner|ai|a i|linux|lesson)|\bis free\b|\bfor free\b|\bfree,", re.I)
WARN = re.compile(r"\bfree\b|youtube|channel|description|comment", re.I)

root = sys.argv[1]
bad = 0
for lesson in sys.argv[2:]:
    d = os.path.join(root, lesson)
    for l in json.load(open(os.path.join(d, "script.json")))["lines"]:
        if l.get("drop"):
            continue
        for rx, tag in ((BAD, "BAD "), (WARN, "warn")):
            if rx.search(l["text"]):
                print(f"{lesson} {tag} line {l['id']}: {l['text']}")
                bad += tag == "BAD "
                break
    html = open(os.path.join(d, "index.html")).read()
    hidden = re.findall(r"(#[\w-]+)\{display:none", html)
    text = re.sub(r"<script.*?</script>|<style.*?</style>", " ", html, flags=re.S)
    for m in BAD.finditer(re.sub(r"<[^>]+>", " ", text)):
        t = re.sub(r"<[^>]+>", " ", text)
        print(f"{lesson} html: …{' '.join(t[max(0, m.start() - 70):m.end() + 50].split())}…  (hidden: {' '.join(hidden) or '-'})")
sys.exit(1 if bad else 0)
