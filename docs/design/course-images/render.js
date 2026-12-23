// Renders course cover images in the house style (1280x720 JPG): dark navy grid,
// a soft glow, a glowing centre tile with the course's main mark, four floating
// glass "UI" cards and white logo tiles. Same composition as the Docker: Zero to
// Pro and AI Builder covers. The share image (/courses/<slug>/opengraph-image)
// is generated from this cover automatically.
//
// Usage (from this folder): node render.js [slug ...]   -> writes <slug>.jpg into backend/app/scripts/data/course_images/ (uploaded by the set_course_images script).
// Icons are Simple Icons (CC0) in ./icons; generic glyphs are inline below.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const icon = (name) => fs.readFileSync(path.join(__dirname, "icons", `${name}.svg`), "utf8")
  .replace(/<title>.*?<\/title>/, "");
const colored = (svg, color) => svg.replace("<svg ", `<svg fill="${color}" `);

// Generic line glyphs (stroke) for clouds without a usable brand mark.
const glyph = {
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 0 0 0-9h-1.26A7 7 0 1 0 4 15.25"/><path d="M8 19h9.5"/></svg>',
  server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>',
  database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/></svg>',
  coins: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.6-2.4-2.9-5.5-3"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  cube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/></svg>',
};
const g = (name, color) => glyph[name].replace("<svg ", `<svg style="color:${color}" `);

const COURSES = [
  {
    slug: "cka-exam-prep",
    glow: "#326ce5", glow2: "#f59e0b",
    centre: { bg: "linear-gradient(145deg,#5b8ff0,#1f4fbf)", mark: colored(icon("kubernetes"), "#fff") },
    tiles: [colored(icon("helm"), "#0F1689"), colored(icon("containerd"), "#575757"), g("database", "#419EDA"),
      colored(icon("linux"), "#111827"), colored(icon("ubuntu"), "#E95420"), g("shield", "#16A34A")],
    accent: "#fbbf24",
  },
  {
    slug: "kcna-exam-prep",
    glow: "#326ce5", glow2: "#22d3ee",
    centre: { bg: "linear-gradient(145deg,#6aa0ff,#1f4fbf)", mark: colored(icon("kubernetes"), "#fff") },
    tiles: [colored(icon("helm"), "#0F1689"), colored(icon("argo"), "#EF7B4D"), colored(icon("prometheus"), "#E6522C"),
      colored(icon("opentelemetry"), "#425CC7"), colored(icon("containerd"), "#575757"), colored(icon("podman"), "#892CA0")],
    accent: "#22d3ee",
  },
  {
    slug: "aws-cloud-practitioner-clf-c02-prep",
    glow: "#ff9900", glow2: "#3b82f6",
    centre: { bg: "linear-gradient(145deg,#ffb84d,#ff8a00)", mark: colored(icon("amazonwebservices"), "#fff") },
    tiles: [colored(icon("amazonec2"), "#FF9900"), colored(icon("amazons3"), "#569A31"), colored(icon("awslambda"), "#FF9900"),
      colored(icon("amazondynamodb"), "#4053D6"), colored(icon("amazoniam"), "#DD344C"), colored(icon("amazoncloudwatch"), "#FF4F8B")],
    accent: "#ff9900",
  },
  {
    slug: "azure-fundamentals-az-900-prep",
    glow: "#0078d4", glow2: "#22d3ee",
    centre: { bg: "linear-gradient(145deg,#4cc2ff,#0067c0)", mark: g("cloud", "#fff") },
    tiles: [g("server", "#0078D4"), g("database", "#0EA5E9"), g("shield", "#16A34A"), g("key", "#F59E0B"), g("globe", "#6366F1"), g("coins", "#E11D48")],
    accent: "#38bdf8",
  },
  {
    slug: "azure-foundation",
    glow: "#2563eb", glow2: "#14b8a6",
    centre: { bg: "linear-gradient(145deg,#60a5fa,#1d4ed8)", mark: g("cube", "#fff") },
    tiles: [g("cloud", "#0078D4"), g("server", "#2563EB"), g("database", "#0D9488"), g("shield", "#16A34A"), g("globe", "#7C3AED"), g("key", "#D97706")],
    accent: "#60a5fa",
  },
  {
    slug: "aws-foundation",
    glow: "#f59e0b", glow2: "#14b8a6",
    centre: { bg: "linear-gradient(145deg,#ffb84d,#ea7a00)", mark: g("cloud", "#fff") },
    tiles: [colored(icon("amazonec2"), "#FF9900"), colored(icon("amazons3"), "#569A31"), colored(icon("amazonrds"), "#527FFF"),
      colored(icon("awslambda"), "#FF9900"), colored(icon("amazoniam"), "#DD344C"), colored(icon("amazoncloudwatch"), "#FF4F8B")],
    accent: "#fbbf24",
  },
  {
    slug: "terraform-associate-004-prep",
    glow: "#844fba", glow2: "#22d3ee",
    centre: { bg: "linear-gradient(145deg,#a274db,#6a3aa6)", mark: colored(icon("terraform"), "#fff") },
    tiles: [colored(icon("hashicorp"), "#111827"), colored(icon("vault"), "#111827"), colored(icon("packer"), "#02A8EF"),
      colored(icon("consul"), "#F24C53"), colored(icon("amazonwebservices"), "#232F3E"), colored(icon("githubactions"), "#2088FF")],
    accent: "#a78bfa",
  },
  {
    slug: "kubernetes-essentials-cka-ckad",
    glow: "#326ce5", glow2: "#14b8a6",
    centre: { bg: "linear-gradient(145deg,#5b8ff0,#2457c5)", mark: colored(icon("kubernetes"), "#fff") },
    tiles: [colored(icon("helm"), "#0F1689"), colored(icon("docker"), "#2496ED"), colored(icon("prometheus"), "#E6522C"),
      colored(icon("argo"), "#EF7B4D"), colored(icon("containerd"), "#575757"), colored(icon("linux"), "#111827")],
    accent: "#60a5fa",
  },
  {
    slug: "ckad-exam-prep",
    glow: "#326ce5", glow2: "#a855f7",
    centre: { bg: "linear-gradient(145deg,#6d9cf5,#2a5fd0)", mark: colored(icon("kubernetes"), "#fff") },
    tiles: [colored(icon("helm"), "#0F1689"), colored(icon("docker"), "#2496ED"), colored(icon("podman"), "#892CA0"),
      colored(icon("gnubash"), "#4EAA25"), g("shield", "#16A34A"), g("key", "#D97706")],
    accent: "#818cf8",
  },
  {
    slug: "prometheus-certified-associate-pca-exam-prep",
    glow: "#e6522c", glow2: "#f59e0b",
    centre: { bg: "linear-gradient(145deg,#ff8a5c,#d9431f)", mark: colored(icon("prometheus"), "#fff") },
    tiles: [colored(icon("grafana"), "#F46800"), colored(icon("docker"), "#2496ED"), colored(icon("kubernetes"), "#326CE5"),
      colored(icon("opentelemetry"), "#425CC7"), g("server", "#E6522C"), colored(icon("linux"), "#111827")],
    accent: "#fb923c",
  },
  {
    slug: "lfcs-exam-prep",
    glow: "#facc15", glow2: "#22c55e",
    centre: { bg: "linear-gradient(145deg,#fde047,#eab308)", mark: colored(icon("linux"), "#111827") },
    tiles: [colored(icon("ubuntu"), "#E95420"), colored(icon("rockylinux"), "#10B981"), colored(icon("gnubash"), "#4EAA25"),
      colored(icon("podman"), "#892CA0"), g("server", "#EAB308"), g("shield", "#22C55E")],
    accent: "#facc15",
  },
  {
    slug: "kubernetes-for-beginners",
    glow: "#326ce5", glow2: "#ac6199",
    centre: { bg: "linear-gradient(145deg,#6a9cf5,#2a5fd0)", mark: colored(icon("kubernetes"), "#fff") },
    tiles: [colored(icon("docker"), "#2496ED"), colored(icon("helm"), "#0F1689"), colored(icon("envoyproxy"), "#AC6199"),
      colored(icon("postgresql"), "#4169E1"), colored(icon("redis"), "#FF4438"), colored(icon("prometheus"), "#E6522C")],
    accent: "#38bdf8",
  },
  {
    slug: "cks-exam-prep",
    glow: "#326ce5", glow2: "#00aec7",
    centre: { bg: "linear-gradient(145deg,#5b8ff0,#1e40af)", mark: colored(icon("kubernetes"), "#fff") },
    tiles: [colored(icon("falco"), "#00AEC7"), colored(icon("cilium"), "#D9A70F"), colored(icon("trivy"), "#1904DA"),
      colored(icon("istio"), "#466BB0"), colored(icon("etcd"), "#419EDA"), colored(icon("containerd"), "#575757")],
    accent: "#22d3ee",
  },
];

const tilePos = [ // white logo tiles, as in the Docker cover
  [290, 58, -7], [1076, 44, 6], [70, 548, -8], [720, 572, 4], [1110, 560, 5], [438, 80, 5],
];

function html(c) {
  const tiles = c.tiles.map((svg, i) => {
    const [x, y, r] = tilePos[i];
    return `<div class="tile" style="left:${x}px;top:${y}px;transform:rotate(${r}deg)">${svg}</div>`;
  }).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}
  body{width:1280px;height:720px;overflow:hidden;background:#070b16;font-family:system-ui,sans-serif;position:relative}
  .grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:48px 48px}
  .glow{position:absolute;inset:0;background:radial-gradient(520px 380px at 50% 46%,${c.glow}55,transparent 70%),radial-gradient(420px 320px at 12% 85%,${c.glow2}22,transparent 70%),radial-gradient(420px 320px at 90% 90%,${c.glow}1f,transparent 70%)}
  .card{position:absolute;width:310px;border-radius:18px;background:linear-gradient(160deg,rgba(40,48,72,.78),rgba(22,27,44,.78));border:1px solid rgba(255,255,255,.08);box-shadow:0 20px 50px rgba(0,0,0,.45);padding:26px}
  .bar{height:12px;border-radius:6px;background:rgba(255,255,255,.18);margin:14px 0}
  .dot{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:8px}
  .centre{position:absolute;left:530px;top:250px;width:220px;height:220px;border-radius:44px;background:${c.centre.bg};box-shadow:0 0 90px ${c.glow}aa,0 0 0 10px rgba(255,255,255,.04);display:flex;align-items:center;justify-content:center}
  .centre svg{width:116px;height:116px}
  .tile{position:absolute;width:96px;height:96px;border-radius:22px;background:#fff;box-shadow:0 14px 34px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center}
  .tile svg{width:54px;height:54px}
  .spark{position:absolute;color:#fff}
  .pip{position:absolute;width:10px;height:10px;border-radius:50%}
  </style></head><body><div class="grid"></div><div class="glow"></div>
  <div class="card" style="left:84px;top:136px;transform:rotate(-4deg)">
    <span class="dot" style="background:#f87171"></span><span class="dot" style="background:#fbbf24"></span><span class="dot" style="background:#34d399"></span>
    <div class="bar" style="width:78%;background:${c.accent}aa;margin-top:22px"></div><div class="bar" style="width:52%"></div><div class="bar" style="width:66%"></div><div class="bar" style="width:40%"></div>
  </div>
  <div class="card" style="left:128px;top:398px;transform:rotate(3deg)">
    <div style="width:52px;height:52px;border-radius:12px;background:${c.accent}33"></div>
    <div class="bar" style="width:72%;background:${c.accent}88;margin-top:22px"></div><div class="bar" style="width:46%"></div>
  </div>
  <div class="card" style="left:868px;top:146px;transform:rotate(4deg)">
    <div style="display:flex;align-items:center;gap:10px">
      <span style="width:34px;height:34px;border-radius:50%;background:#22c55e"></span><span style="flex:1;height:4px;background:#22c55e88"></span>
      <span style="width:34px;height:34px;border-radius:50%;background:#22c55e"></span><span style="flex:1;height:4px;background:#ffffff33"></span>
      <span style="width:34px;height:34px;border-radius:50%;background:${c.accent};box-shadow:0 0 18px ${c.accent}"></span><span style="flex:1;height:4px;background:#ffffff22"></span>
      <span style="width:30px;height:30px;border-radius:50%;border:3px solid #ffffff55"></span>
    </div>
    <div class="bar" style="width:84%;margin-top:26px"></div><div class="bar" style="width:56%;background:${c.accent}99"></div>
  </div>
  <div class="card" style="left:856px;top:392px;transform:rotate(-3deg)">
    <div style="display:flex;align-items:flex-end;gap:16px;height:80px">
      <span style="width:30px;height:30px;border-radius:6px;background:#ffffff33"></span><span style="width:30px;height:46px;border-radius:6px;background:#ffffff33"></span>
      <span style="width:30px;height:38px;border-radius:6px;background:#ffffff33"></span><span style="width:30px;height:70px;border-radius:6px;background:${c.accent}"></span><span style="width:30px;height:54px;border-radius:6px;background:${c.accent}88"></span>
    </div>
    <div class="bar" style="width:80%;margin-top:22px"></div><div class="bar" style="width:52%"></div>
  </div>
  <div class="centre">${c.centre.mark}</div>
  <svg class="spark" style="left:742px;top:206px;width:74px;height:74px" viewBox="0 0 24 24"><path fill="#fff" d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z"/></svg>
  <svg class="spark" style="left:448px;top:520px;width:34px;height:34px" viewBox="0 0 24 24"><path fill="#f9a8d4" d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z"/></svg>
  <span class="pip" style="left:446px;top:116px;background:#a5b4fc"></span><span class="pip" style="left:600px;top:612px;background:#fbbf24"></span><span class="pip" style="left:852px;top:560px;background:#5eead4"></span>
  ${tiles}
  </body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const only = process.argv.slice(2);
  for (const c of COURSES.filter((x) => !only.length || only.includes(x.slug))) {
    await page.setContent(html(c));
    await page.screenshot({ path: path.join(__dirname, "../../../backend/app/scripts/data/course_images", `${c.slug}.jpg`), type: "jpeg", quality: 90 });
    console.log("wrote", c.slug + ".jpg");
  }
  await browser.close();
})();
