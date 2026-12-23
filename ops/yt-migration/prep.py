#!/usr/bin/env python3
"""Prepares one old dabeer.ai lesson for a WebMagic re-render (P8-27).

The lesson's source (scenes, script.json, recorded narration) lives in the owner's PRIVATE repo
dab8106/dabeer-ai-course. This script never copies that source into wm-lms: it builds a local work tree outside
the repo, with the engine files, the WebMagic brand shim and the lesson, then applies the lesson's edit spec.

  python3 ops/yt-migration/prep.py <source-checkout> <lesson> <work-root> [--spec specs/<course>/<lesson>.json]
  python3 ops/yt-migration/prep.py <source-checkout> <lesson> <work-root> --words   # print every line's words with indexes

Edit spec (JSON, every key optional):
  "drop":    ["u3", ...]                 narration lines removed (no audio, no caption, no time)
  "cut":     {"w1": [[2, 9]]}            word ranges [from, to) removed from a line's recorded audio
  "text":    {"w1": "First, welcome."}  the caption text after a cut
  "revoice": {"p5": "New words"}        Kokoro lessons only: lines narrated again with the lesson's own Kokoro voice
  "hide":    ["#uc2", "#wl0"]            on-screen elements hidden
  "replace": [["old html", "new html"]]  exact replacements in the lesson's HTML (each must match)
  "css":     "extra CSS"
The brand shim (brand/brand.js) is always loaded: dabeer.ai logo -> WebMagic lockup, handles -> site address.
"""
import argparse
import json
import os
import shutil
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = ["lib.js", "iso.js", "timeline.js", "render.js", "mix.js", "synth.py"]


def read_wav(path):
    with wave.open(path) as w:
        p = w.getparams()
        data = np.frombuffer(w.readframes(p.nframes), dtype=np.int16).reshape(-1, p.nchannels)
    return p, data


def write_wav(path, p, data):
    with wave.open(path, "wb") as w:
        w.setnchannels(p.nchannels)
        w.setsampwidth(p.sampwidth)
        w.setframerate(p.framerate)
        w.writeframes(data.astype(np.int16).tobytes())


def cut_audio(path, words, ranges, dur):
    """Removes word ranges [a, b) from a clip, with 25 ms fades at each join. Returns the new words and length."""
    p, data = read_wav(path)
    sr = p.framerate
    starts = [w[1] for w in words]
    iv = []  # removed time intervals
    for a, b in sorted(ranges):
        t0 = max(0.0, starts[a] - 0.04)
        t1 = max(t0, starts[b] - 0.04) if b < len(words) else dur
        iv.append((t0, t1))
    segs, pos = [], 0.0
    for t0, t1 in iv:
        segs.append((pos, t0))
        pos = t1
    segs.append((pos, dur))
    fade = int(0.025 * sr)
    ramp = np.linspace(0, 1, fade)[:, None]
    out = []
    for s0, s1 in segs:
        chunk = data[int(s0 * sr): int(s1 * sr)].astype(np.float32)
        if len(chunk) > 2 * fade:
            if s0 > 0:
                chunk[:fade] *= ramp
            if s1 < dur:
                chunk[-fade:] *= ramp[::-1]
        out.append(chunk)
    write_wav(path, p, np.concatenate(out))
    removed = {i for a, b in ranges for i in range(a, b)}
    new_words = [[wd, round(st - sum(max(0.0, min(t1, st) - t0) for t0, t1 in iv), 3)]
                 for i, (wd, st) in enumerate(words) if i not in removed]
    return new_words, round(sum(s1 - s0 for s0, s1 in segs), 3)


def silent(path, like):
    p, _ = read_wav(like)
    write_wav(path, p, np.zeros((int(0.02 * p.framerate), p.nchannels)))


def patch_engine(root):
    """Small patches to the copied engine: dropped lines take no time and make no sound or caption; captions as
    WebVTT too; output named after the lesson folder."""
    tl = os.path.join(root, "timeline.js")
    s = open(tl).read()
    s = s.replace("t += line.pre ?? 0.3;", "if (line.drop) { line.pre = 0; line.post = 0; }\n    t += line.pre ?? 0.3;", 1)
    s = s.replace("const dur = clips[line.id]?.dur ??", "const dur = line.drop ? 0 : clips[line.id]?.dur ??", 1)
    # a scene whose lines are all dropped still gets a (zero-length) place, so the page code keeps working
    open(tl, "w").write(s)
    mx = os.path.join(root, "mix.js")
    s = open(mx).read()
    s = s.replace("script.lines.forEach((l, i) => {", "script.lines = script.lines.filter((l) => !l.drop);\nscript.lines.forEach((l, i) => {", 1)
    s = s.replace("const slug = `", "const slug = process.env.OUT_NAME || `", 1)
    s = s.replace(
        'fs.writeFileSync(out.replace(/\\.mp4$/, ".srt"), srt);',
        'fs.writeFileSync(out.replace(/\\.mp4$/, ".srt"), srt);\n'
        'const vt = (s) => ts(s).replace(",", ".");\n'
        'fs.writeFileSync(out.replace(/\\.mp4$/, ".vtt"), "WEBVTT\\n\\n" + script.lines.map((l) => `${vt(T.beats[l.id].start)} --> ${vt(T.beats[l.id].end)}\\n${l.cap ?? l.text}\\n`).join("\\n"));',
        1,
    )
    open(mx, "w").write(s)
    assert "line.drop" in open(tl).read() and "OUT_NAME" in open(mx).read() and ".vtt" in open(mx).read(), "engine patch failed"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("lesson")
    ap.add_argument("root")
    ap.add_argument("--spec")
    ap.add_argument("--words", action="store_true")
    a = ap.parse_args()

    src_dir = os.path.join(a.src, a.lesson)
    if a.words:
        script = json.load(open(os.path.join(src_dir, "script.json")))
        clips = json.load(open(os.path.join(src_dir, "audio", "clips.json")))
        for l in script["lines"]:
            ws = (clips.get(l["id"]) or {}).get("words") or []
            print(f'{l["id"]:>6} {l["scene"]:<10} ' + " ".join(f"{i}:{w}" for i, (w, _) in enumerate(ws)))
        return

    os.makedirs(a.root, exist_ok=True)
    for f in ENGINE:
        if os.path.exists(os.path.join(a.src, f)):
            shutil.copy(os.path.join(a.src, f), a.root)
    patch_engine(a.root)
    assets = os.path.join(a.root, "assets")
    if os.path.exists(assets):
        shutil.rmtree(assets)
    shutil.copytree(os.path.join(a.src, "assets"), assets)
    with open(os.path.join(assets, "logo.js"), "a") as fh:
        fh.write("\n" + open(os.path.join(HERE, "brand", "brand.js")).read())

    dst = os.path.join(a.root, a.lesson)
    if os.path.exists(dst):
        shutil.rmtree(dst)
    shutil.copytree(src_dir, dst, ignore=shutil.ignore_patterns("out", "frames", "qa", "*.jpg", "*.log"))
    spec = json.load(open(a.spec)) if a.spec else {}

    script = json.load(open(os.path.join(dst, "script.json")))
    clips_f = os.path.join(dst, "audio", "clips.json")
    clips = json.load(open(clips_f))
    ids = {l["id"] for l in script["lines"]}
    for lid in list(spec.get("drop", [])) + list(spec.get("cut", {})) + list(spec.get("revoice", {})):
        if lid not in ids:
            sys.exit(f"{a.lesson}: no line {lid!r}")
    if spec.get("revoice") and not str(script.get("voice", "")).startswith("kokoro:"):
        sys.exit(f"{a.lesson}: revoice is only for Kokoro lessons (this one is the owner's own voice)")
    for l in script["lines"]:
        lid = l["id"]
        if lid in spec.get("drop", []):
            l["drop"] = True
            l["cap"] = ""
            silent(os.path.join(dst, "audio", f"{lid}.wav"), os.path.join(dst, "audio", f"{script['lines'][0]['id']}.wav"))
            clips[lid] = {"dur": 0.0, "words": []}
        elif lid in spec.get("cut", {}):
            c = clips[lid]
            c["words"], c["dur"] = cut_audio(os.path.join(dst, "audio", f"{lid}.wav"), c["words"], spec["cut"][lid], c["dur"])
            if lid not in spec.get("text", {}):
                sys.exit(f"{a.lesson}: give the caption text for cut line {lid}")
        if lid in spec.get("text", {}):
            l["text"] = spec["text"][lid]
            l.pop("cap", None)
    json.dump(script, open(os.path.join(dst, "script.json"), "w"), indent=1)
    json.dump(clips, open(clips_f, "w"), indent=1)
    if spec.get("revoice"):
        json.dump(spec["revoice"], open(os.path.join(dst, "revoice.json"), "w"), indent=1)

    head = open(os.path.join(dst, "_head.html")).read()
    body = open(os.path.join(dst, "_body.html")).read()
    for old, new in spec.get("replace", []):
        n = (head + body).count(old)
        if n != 1:
            sys.exit(f"{a.lesson}: replace text found {n} times: {old[:60]!r}")
        head, body = head.replace(old, new), body.replace(old, new)
    css = "".join(f"{sel}{{visibility:hidden !important}}" for sel in spec.get("hide", [])) + spec.get("css", "")
    if css:
        head = head.replace("</head>", f"<style>{css}</style>\n</head>", 1) if "</head>" in head else head + f"<style>{css}</style>\n"
    open(os.path.join(dst, "index.html"), "w").write(head + body)
    print(f"{a.lesson}: ready in {dst} (dropped {len(spec.get('drop', []))}, cut {len(spec.get('cut', {}))}, "
          f"revoice {len(spec.get('revoice', {}))}, hidden {len(spec.get('hide', []))}, replaced {len(spec.get('replace', []))})")


if __name__ == "__main__":
    main()
