#!/usr/bin/env python3
"""Writes <lesson>/out/<lesson>.chapters.vtt for a built lesson (P8-27), one cue per scene with words spoken.
Titles come from the old YouTube chapters (youtube.json, matched to scenes by the source's own timing.js) when the
lesson has them, else from the scene's label in its HTML. Titles with YouTube, dabeer.ai or "free" wording are left out
(the scene joins the chapter before it).
  python3 ops/yt-migration/chapters.py <src-checkout> <work-root> <lesson>
"""
import json
import os
import re
import sys

BAD = re.compile(r"dabeer|subscri|youtube|instagram|channel|description|comment|\bfree\b|link", re.I)
NAMES = {"hook": "Introduction", "title": "Introduction", "welcome": "Welcome", "recap": "Recap", "recap0": "Quick recap",
         "next": "Up next", "quiz": "Quick quiz", "tip": "Pro tip", "lab": "Lab", "mistake": "Common mistake",
         "def": "The one line to remember", "definition": "The one line to remember", "story": "Back to the story", "callback": "Back to the story", "trade": "Trade-offs"}


def load_timing(path):
    s = open(path).read()
    return json.loads(s[s.index("{"): s.rindex("}") + 1])


def scene_starts(timing):
    starts = {}
    for b in timing["beats"].values():
        if b.get("dur", 1) > 0 and b["scene"] not in starts:
            starts[b["scene"]] = b["start"]
    return sorted(starts.items(), key=lambda x: x[1])


def ts(t):
    h, r = divmod(max(t, 0), 3600)
    m, s = divmod(r, 60)
    return f"{int(h):02d}:{int(m):02d}:{s:06.3f}"


def main():
    src, root, lesson = sys.argv[1:4]
    d = os.path.join(root, lesson)
    new = scene_starts(load_timing(os.path.join(d, "timing.js")))
    total = load_timing(os.path.join(d, "timing.js"))["total"]
    names = {}
    yt = os.path.join(src, lesson, "youtube.json")
    old_t = os.path.join(src, lesson, "timing.js")
    if os.path.exists(yt) and os.path.exists(old_t):
        old = scene_starts(load_timing(old_t))
        for line in json.load(open(yt)).get("description", []):
            m = re.match(r"^(?:(\d+):)?(\d+):(\d\d) (.+)$", line.strip())
            if not m:
                continue
            t = int(m.group(1) or 0) * 3600 + int(m.group(2)) * 60 + int(m.group(3))
            scene, st = min(old, key=lambda x: abs(x[1] - t))
            if abs(st - t) <= 4 and scene not in names:
                names[scene] = m.group(4).strip()
    html = open(os.path.join(d, "index.html")).read()
    labels = dict((sid, lab) for lab, sid in re.findall(r"<!--\s*([^>]*?)\s*-->\s*<div id=\"([\w-]+)\" class=\"scene", html))
    cues = []
    for scene, start in new:
        if names:
            title = names.get(scene)
        else:
            title = NAMES.get(scene) or (labels.get(scene, scene).split(":")[0].strip().capitalize().replace("-", " "))
        if not title or BAD.search(title):
            continue
        if cues and cues[-1][1] == title:
            continue
        cues.append((start if cues else 0.0, title))
    with open(os.path.join(d, "out", f"{lesson}.chapters.vtt"), "w") as fh:
        fh.write("WEBVTT\n\n")
        for i, (start, title) in enumerate(cues):
            end = cues[i + 1][0] if i + 1 < len(cues) else total
            fh.write(f"{ts(start)} --> {ts(end)}\n{title}\n\n")
    print(f"{lesson}: {len(cues)} chapters ({'YouTube titles' if names else 'scene labels'})")


if __name__ == "__main__":
    main()
