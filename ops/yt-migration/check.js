// Hard-rule check for a prepared lesson (P8-27, owner 23 Dec): no "dabeer" (any form) and no "subscribe" in the
// narration text, the captions (also YouTube and "free course" wording), or anything visible on screen at the end of every line (visible text and SVG text).
//   node ops/yt-migration/check.js <work-root>/<lesson>      (run after mix.js; exit 1 on any hit)
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const dir = path.resolve(process.argv[2]);
const BAD = new RegExp([
  "dabeer", "d\\s*a\\s*b\\s*e\\s*e\\s*r", "subscri", // owner, 23 Dec
  "in the description", "the comments", "this channel", "on the channel", "instagram", "\\blecture\\b", // YouTube wording
  "\\bfree (?:course|series|beginner|ai|a i|linux|lesson)", "\\bis free\\b", "\\bfor free\\b", "\\bfree,", // paid courses (owner, 23 Dec)
].join("|"), "i");
const hits = [];
const script = JSON.parse(fs.readFileSync(path.join(dir, "script.json"), "utf8"));
for (const l of script.lines) if (!l.drop) for (const k of ["text", "say", "cap"]) if (l[k] && BAD.test(l[k])) hits.push(`script ${l.id}.${k}: ${l[k]}`);
for (const f of fs.readdirSync(path.join(dir, "out")).filter((f) => /\.(vtt|srt)$/.test(f)))
  fs.readFileSync(path.join(dir, "out", f), "utf8").split("\n").forEach((line, i) => BAD.test(line) && hits.push(`${f}:${i + 1}: ${line}`));
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto("file://" + path.join(dir, "index.html"));
  await page.evaluate(() => window.READY);
  const beats = await page.evaluate(() => Object.entries(window.TIMING.beats).map(([id, b]) => [id, b.end]));
  for (const [id, t] of beats) {
    const seen = await page.evaluate((t) => {
      window.seek(t);
      const vis = (el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === "none" || s.visibility === "hidden" || +s.opacity < 0.02) return false; } return true; };
      const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = w.nextNode()); ) if (n.textContent.trim() && n.parentElement && n.parentElement.tagName !== "SCRIPT" && n.parentElement.tagName !== "STYLE" && vis(n.parentElement)) out.push(n.textContent);
      return out.join("\n");
    }, Math.max(0, t - 0.05));
    seen.split("\n").forEach((s) => BAD.test(s) && hits.push(`screen at ${id} (${t.toFixed(1)}s): ${s.trim().slice(0, 100)}`));
  }
  await browser.close();
  const uniq = [...new Set(hits)];
  console.log(uniq.length ? uniq.join("\n") : `${path.basename(dir)}: clean (${beats.length} lines checked)`);
  process.exit(uniq.length ? 1 : 0);
})();
