# Old courses off YouTube (P8-27)

Re-renders the old dabeer.ai lessons (AI for Beginners, Prompting for Professionals, AI Builder, AWS Foundation,
Docker: Zero to Pro) from their own source with WebMagic branding. Plan: BLUEPRINT v48 "P8-27".

The source is the owner's **private** repo `dab8106/dabeer-ai-course`. Nothing from it (scenes, scripts, narration)
is committed here; this folder holds only the tools and the per-lesson edit specs.

```bash
# source checkout (partial clone), work tree outside this repo
python3 ops/yt-migration/prep.py <src> ai0.1 <work> --words                       # line ids and word indexes
python3 ops/yt-migration/prep.py <src> ai0.1 <work> --spec ops/yt-migration/specs/ai-for-beginners/ai0.1.json
cd <work> && node render.js ai0.1 --stills 3,20 && node render.js ai0.1 --parallel 4 && OUT_NAME=ai0.1 node mix.js ai0.1
```

- `brand/brand.js`: loaded after the source's `assets/logo.js`; the dabeer.ai logo becomes the WebMagic lockup and the
  Instagram/YouTube handles become the site address.
- `prep.py`: copies the engine and one lesson into the work tree, patches the engine (dropped lines take no time,
  captions also as `.vtt`), applies the spec (`drop`, `text`, `hide`, `replace`, `css`) and narrates with Kokoro
  `am_fenrir` through the renderer's own `src/voice.py` (needs a Python 3.12 venv with the renderer's
  `requirements.txt` and `espeak-ng`; paths in `TTS_PY` and `RENDERER_VOICE`).
- `pronounce.json`: the source's respellings (Kokoro skips "imagine").
- Never the owner's voice (owner, 23 Dec): lessons recorded in his voice clone are narrated again in full, and those
  recordings are never copied out of the source checkout, uploaded or published.
- Before upload, check: no "dabeer" or "subscribe" in `script.json`, the `.vtt` or the lesson's HTML.
