// Renders the WhatsApp Status video from scenes.html: node render.js <voice-dir> <out-dir> [full|short|poster ...]
// Frames: Playwright's Chromium screenshots the 1080×1920 stage at 30 fps; ffmpeg encodes H.264 + AAC.
// Voice: Kokoro (am_fenrir) WAVs made by wm-course-renderer's src/voice.py from voice.json, placed at VOICE times.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const [voiceDir, outDir, ...cuts] = process.argv.slice(2);
const FPS = 30;
const CUTS = {
  full: { len: 30, file: 'webmagic-premium-status-30s.mp4',
    voice: [['hook', 0.25], ['learn', 2.75], ['practise', 6.85], ['prove', 10.45], ['hired', 14.95], ['price', 20.05], ['cta', 27.0]] },
  short: { len: 15, file: 'webmagic-premium-status-15s.mp4',
    voice: [['hook', 0.15], ['s_all', 2.4], ['s_price', 8.5], ['cta', 12.5]] },
  poster: { file: 'webmagic-premium-status-poster.png' },
};

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (const cut of cuts.length ? cuts : ['full', 'short', 'poster']) {
    const c = CUTS[cut];
    await page.goto('file://' + path.join(__dirname, 'scenes.html'));
    await page.evaluate((k) => window.setup(k), cut);
    if (cut === 'poster') {
      await page.evaluate(() => window.frame(5));
      await page.screenshot({ path: path.join(outDir, c.file) });
      console.log('poster done');
      continue;
    }
    const wav = path.join(outDir, `.${cut}-voice.wav`);
    buildAudio(c, wav);
    const out = path.join(outDir, c.file);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
      '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '19',
      '-pix_fmt', 'yuv420p', '-r', String(FPS), '-g', String(FPS * 2), '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2',
      '-t', String(c.len), '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round(c.len * FPS);
    for (let f = 0; f < n; f++) {
      await page.evaluate((t) => window.frame(t), f / FPS);
      const buf = await page.screenshot({ type: 'png' });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (f % 150 === 0) console.log(cut, `frame ${f}/${n}`);
    }
    ff.stdin.end();
    await new Promise((r, j) => ff.on('close', (code) => (code ? j(new Error('ffmpeg ' + code)) : r())));
    fs.unlinkSync(wav);
    console.log(cut, 'done', out);
  }
  await browser.close();
}

function buildAudio(c, wav) {
  const args = ['-y', '-loglevel', 'error'];
  c.voice.forEach(([id]) => args.push('-i', path.join(voiceDir, id + '.wav')));
  const parts = c.voice.map(([, at], i) => `[${i}]aresample=48000,adelay=${Math.round(at * 1000)}:all=1[v${i}]`);
  const mix = `${c.voice.map((_, i) => `[v${i}]`).join('')}amix=inputs=${c.voice.length}:normalize=0,` +
    `apad,atrim=0:${c.len},loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]`;
  args.push('-filter_complex', parts.join(';') + ';' + mix, '-map', '[a]', '-ac', '2', '-ar', '48000', wav);
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
}

main().catch((e) => { console.error(e); process.exit(1); });
