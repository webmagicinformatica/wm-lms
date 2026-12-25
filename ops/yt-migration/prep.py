#!/usr/bin/env python3
"""Prepares one old dabeer.ai lesson for a WebMagic re-render (P8-27).

The lesson's source (scenes, script.json, recorded narration) lives in the owner's PRIVATE repo
dab8106/dabeer-ai-course. This script never copies that source into wm-lms: it builds a local work tree outside
the repo, with the engine files, the WebMagic brand shim and the lesson, then applies the lesson's edit spec.

  python3 ops/yt-migration/prep.py <source-checkout> <lesson> <work-root> [--spec specs/<course>/<lesson>.json]
  python3 ops/yt-migration/prep.py <source-checkout> <lesson> <work-root> --words   # print every line's words with indexes

Every lesson is narrated with Kokoro am_fenrir, the renderer's own voice and settings (owner, 23 Dec: never the
owner's voice). Lessons recorded in the owner's voice are narrated again in full and their recordings are never
copied out of the source checkout; Kokoro lessons keep their clips except rewritten or missing lines.

Edit spec (JSON, every key optional):
  "drop":    ["u3", ...]                 narration lines removed (no audio, no caption, no time)
  "text":    {"w1": "First, welcome."}  lines rewritten (narrated again)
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


VOICE = "kokoro:am_fenrir"  # the renderer's voice (wm-course-renderer src/voice.py, speed 1.0), owner, 23 Dec
RENDERER_VOICE = os.environ.get("RENDERER_VOICE", "/home/user/webmagicinformatica/wm-course-renderer/src/voice.py")
TTS_PY = os.environ.get("TTS_PY", "/home/user/venv-tts/bin/python")
KOKORO_SKIP = {"imagine"}

# Lines every old YouTube lesson shares, rewritten for the site unless the lesson's spec rewrites the line itself
# (owner, 23-24 Dec: no dabeer.ai, YouTube, "subscribe" or "free" wording; the courses are paid on the site).
GENERIC_TEXT = [
    (r"(?:The|And the) link is in the description\.", "It's on the course page, next to this lesson."),
    (r"(?:You'll )?[Ff]ind it (?:through|in) the link in the description\.", "You'll find it on the course page."),
    (r"comes from the link in the description", "is on the course page"),
    (r"is linked in the description", "is on the course page"),
    (r",? (?:in|through|from) the link in the description", " on the course page"),
    (r"(?:,? and)? the same commands in the description", ", and the same commands in the lab guide"),
    (r"[Ee]very command is in the description", "Every command is in the lab guide"),
    (r"(?:start with )?the free (?:AI|A I) for Beginners course on this channel", "start with our AI for Beginners course"),
    (r"start with start with", "start with"),
    (r"the free beginner course on (?:this|the) channel", "our AI for Beginners course"),
    (r"\bthis series\b", "this course"),
]
GENERIC_HTML = [
    (r"Link in the description", "On the course page"),
    (r"[Ll]inked in the description", "on the course page"),
    (r"link in the description", "on the course page"),
]


def generic(text, rules):
    import re
    for pat, rep in rules:
        text = re.sub(pat, rep, text)
    return text  # respellings tuned for the cloned voice that Kokoro already says correctly


def spoken(text):
    """The source's pronunciation list (pronounce.json), as its own Kokoro lessons use it."""
    import re
    lex = {k: v for k, v in json.load(open(os.path.join(HERE, "pronounce.json"))).items()
           if not k.startswith("_") and k not in KOKORO_SKIP}
    for k, v in lex.items():
        text = re.sub(rf"\b{re.escape(k)}\b", lambda m: v[0].upper() + v[1:] if m.group(0)[0].isupper() else v, text, flags=re.I)
    return text


def voice_lines(lines, work, audio_dir, clips):
    """Narrates lines with the renderer's own Kokoro script (word times from Kokoro), into the lesson's audio."""
    import subprocess
    os.makedirs(work, exist_ok=True)
    req = os.path.join(work, "request.json")
    json.dump({"voice": VOICE.split(":", 1)[1], "dir": work, "lines": lines}, open(req, "w"))
    subprocess.run([TTS_PY, "-I", RENDERER_VOICE, req], check=True)
    out = json.load(open(os.path.join(work, "clips.json")))
    for l in lines:
        shutil.copy(os.path.join(work, f"{l['id']}.wav"), os.path.join(audio_dir, f"{l['id']}.wav"))
        clips[l["id"]] = out[l["id"]]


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
    ap.add_argument("--no-voice", action="store_true", help="text and HTML only, for audit.py (no audio)")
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
    spec = json.load(open(a.spec)) if a.spec else {}
    src_script = json.load(open(os.path.join(src_dir, "script.json")))
    kokoro_src = str(src_script.get("voice", "")).startswith("kokoro:")
    # The owner's own recorded voice never leaves the source checkout (owner, 23 Dec: Kokoro fenrir only).
    skip = ["out", "frames", "qa", "*.jpg", "*.log"] + ([] if kokoro_src else ["audio"])
    shutil.copytree(src_dir, dst, ignore=shutil.ignore_patterns(*skip))
    os.makedirs(os.path.join(dst, "audio"), exist_ok=True)

    script = json.load(open(os.path.join(dst, "script.json")))
    clips_f = os.path.join(dst, "audio", "clips.json")
    clips = json.load(open(clips_f)) if os.path.exists(clips_f) else {}
    ids = {l["id"] for l in script["lines"]}
    for lid in list(spec.get("drop", [])) + list(spec.get("text", {})):
        if lid not in ids:
            sys.exit(f"{a.lesson}: no line {lid!r}")
    todo = []
    for l in script["lines"]:
        lid = l["id"]
        if lid in spec.get("drop", []):
            l["drop"] = True
            l["cap"] = ""
            clips[lid] = {"dur": 0.0, "words": []}
            continue
        changed = lid in spec.get("text", {})
        if changed:
            l["text"] = spec["text"][lid]
        elif generic(l["text"], GENERIC_TEXT) != l["text"]:
            l["text"] = generic(l["text"], GENERIC_TEXT)
            changed = True
        if changed:
            l.pop("cap", None)
            l.pop("say", None)
        wav = os.path.join(dst, "audio", f"{lid}.wav")
        if not kokoro_src:
            l.pop("say", None)  # respellings tuned for the cloned voice
        if changed or not kokoro_src or lid not in clips or not os.path.exists(wav):
            todo.append({"id": lid, "spoken": spoken(l.get("say") or l["text"])})
    script["voice"] = VOICE
    script["brand"] = "webmagic"
    if a.no_voice:
        json.dump(script, open(os.path.join(dst, "script.json"), "w"), indent=1)
        todo = []
    if todo:
        voice_lines(todo, os.path.join(a.root, ".voice", a.lesson), os.path.join(dst, "audio"), clips)
    if a.no_voice:
        spec["drop"] = []
    first = os.path.join(dst, "audio", f"{next(l['id'] for l in script['lines'] if not l.get('drop'))}.wav")
    for lid in spec.get("drop", []):
        silent(os.path.join(dst, "audio", f"{lid}.wav"), first)
    json.dump(script, open(os.path.join(dst, "script.json"), "w"), indent=1)
    json.dump(clips, open(clips_f, "w"), indent=1)

    head = open(os.path.join(dst, "_head.html")).read()
    body = open(os.path.join(dst, "_body.html")).read()
    for old, new in spec.get("replace", []):
        n = (head + body).count(old)
        if n != 1:
            sys.exit(f"{a.lesson}: replace text found {n} times: {old[:60]!r}")
        head, body = head.replace(old, new), body.replace(old, new)
    head, body = generic(head, GENERIC_HTML), generic(body, GENERIC_HTML)
    css = "".join(f"{sel}{{display:none !important}}" for sel in spec.get("hide", [])) + spec.get("css", "")
    if css:
        head = head.replace("</head>", f"<style>{css}</style>\n</head>", 1) if "</head>" in head else head + f"<style>{css}</style>\n"
    open(os.path.join(dst, "index.html"), "w").write(head + body)
    print(f"{a.lesson}: ready in {dst} (Kokoro lines {len(todo)}, dropped {len(spec.get('drop', []))}, "
          f"rewritten {len(spec.get('text', {}))}, hidden {len(spec.get('hide', []))}, replaced {len(spec.get('replace', []))})")


if __name__ == "__main__":
    main()
