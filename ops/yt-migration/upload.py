#!/usr/bin/env python3
"""Uploads built lessons through the video pipeline API and attaches them (P8-27). Each lesson must already hold a
YouTube-move claim (claim_youtube_lessons --apply). Never prints upload links (they are signed).
  python3 ops/yt-migration/upload.py <work-root> <map.json> <course-slug> [<src-folder>...]   (default: every built one)
The pipeline token is added to requests to the API host by the session's network proxy; PIPELINE_TOKEN overrides.
Writes <work-root>/uploaded.json (lesson id -> source folder) and skips lessons already there.
"""
import json
import os
import re
import subprocess
import sys

import requests

API = os.environ.get("PIPELINE_API", "https://api.webmagicinformatica.com/api/video-pipeline")
HDR = {"X-Pipeline-Token": os.environ.get("PIPELINE_TOKEN", "injected-by-proxy"), "User-Agent": "wm-yt-migration"}


def duration(mp4):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4],
                         capture_output=True, text=True, check=True).stdout
    return int(round(float(out.strip())))


def put(url, path, ctype):
    with open(path, "rb") as fh:
        r = requests.put(url, data=fh, headers={"x-ms-blob-type": "BlockBlob", "Content-Type": ctype}, timeout=900)
    if r.status_code not in (200, 201):
        raise SystemExit(f"blob upload failed for {os.path.basename(path)}: HTTP {r.status_code}")


def main():
    root, mapf, course = sys.argv[1:4]
    only = set(sys.argv[4:])
    rows = json.load(open(mapf))[course]
    done_f = os.path.join(root, "uploaded.json")
    done = json.load(open(done_f)) if os.path.exists(done_f) else {}
    for row in rows:
        lid, src = row["lesson"], row["src"]
        out = os.path.join(root, src, "out")
        mp4, vtt, chap = (os.path.join(out, f"{src}{x}") for x in (".mp4", ".vtt", ".chapters.vtt"))
        if (only and src not in only) or lid in done:
            continue
        if not (os.path.exists(mp4) and os.path.exists(vtt) and os.path.exists(os.path.join(root, f"{src}.build.log"))):
            print(f"{src}: not built yet")
            continue
        if not re.search(r"clean \(", open(os.path.join(root, f"{src}.build.log")).read()):
            print(f"{src}: check did not pass, not uploading")
            continue
        r = requests.post(f"{API}/lessons/{lid}/upload", headers=HDR, timeout=60)
        if r.status_code != 200:
            print(f"{src}: upload link refused: HTTP {r.status_code} {r.text[:200]}")
            continue
        up = r.json()
        put(up["video_put_url"], mp4, "video/mp4")
        put(up["captions_put_url"], vtt, "text/vtt")
        if os.path.exists(chap):
            put(up["chapters_put_url"], chap, "text/vtt")
        r = requests.post(f"{API}/lessons/{lid}/attach", headers=HDR, timeout=120,
                          json={"source": "blob", "upload_id": up["upload_id"], "duration_seconds": duration(mp4)})
        if r.status_code != 200:
            print(f"{src}: attach refused: HTTP {r.status_code} {r.text[:200]}")
            continue
        done[lid] = src
        json.dump(done, open(done_f, "w"), indent=1)
        print(f"{src}: attached to lesson {lid} ({row['title'][:60]})")


if __name__ == "__main__":
    main()
