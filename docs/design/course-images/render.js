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

// Generic line glyphs (stroke) for products without a usable brand mark (Microsoft marks are not in Simple
// Icons; AWS service marks come from Simple Icons 13, the last release that had them).
const glyph = {
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 0 0 0-9h-1.26A7 7 0 1 0 4 15.25"/><path d="M8 19h9.5"/></svg>',
  server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>',
  database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/></svg>',
  coins: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.6-2.4-2.9-5.5-3"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  cube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/></svg>',
  terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="M7 9.5l3 2.5-3 2.5M12.5 15h4.5"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/><path d="M16 8h4v4"/></svg>',
  bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 4h6M9 13.5h.01M15 13.5h.01M2 13v3M22 13v3"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>',
  briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.3A6.5 6.5 0 0 1 21.5 20"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
};
const g = (name, color) => glyph[name].replace("<svg ", `<svg style="color:${color}" `);
const c = (name, color) => colored(icon(name), color); // brand mark in its brand colour (Simple Icons hex)
const W = (name) => colored(icon(name), "#fff"); // brand mark in white, for the centre tile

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
    slug: "terraform-for-beginners",
    glow: "#7b42bc", glow2: "#2496ed",
    centre: { bg: "linear-gradient(145deg,#8f5bd6,#4b2a84)", mark: colored(icon("terraform"), "#fff") },
    tiles: [colored(icon("docker"), "#2496ED"), colored(icon("github"), "#181717"), colored(icon("git"), "#F05032"),
      colored(icon("vault"), "#111827"), colored(icon("hashicorp"), "#111827"), g("terminal", "#111827")],
    accent: "#c4b5fd",
  },
  {
    slug: "ansible-for-beginners",
    glow: "#ee0000", glow2: "#22d3ee",
    centre: { bg: "linear-gradient(145deg,#2b2b2b,#0b0b0b)", mark: colored(icon("ansible"), "#fff") },
    tiles: [colored(icon("ubuntu"), "#E95420"), colored(icon("rockylinux"), "#10B981"), colored(icon("docker"), "#2496ED"),
      colored(icon("redhat"), "#EE0000"), colored(icon("githubactions"), "#2088FF"), g("terminal", "#111827")],
    accent: "#fca5a5",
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
    slug: "hashicorp-certified-terraform-associate",
    glow: "#844fba", glow2: "#2496ed",
    centre: { bg: "linear-gradient(145deg,#9b6ad8,#5a2f96)", mark: colored(icon("terraform"), "#fff") },
    tiles: [colored(icon("hashicorp"), "#111827"), colored(icon("vault"), "#111827"), colored(icon("docker"), "#2496ED"),
      colored(icon("github"), "#181717"), g("terminal", "#111827"), g("shield", "#22C55E")],
    accent: "#c4b5fd",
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
  // CI-02 (23 Dec): covers for the courses that had none. Tiles follow each course's tools list and outline.
  // AWS centre: the AWS mark on orange. Google Cloud centre: the Google Cloud mark on blue. Microsoft marks are not
  // in Simple Icons, so Azure courses use generic glyphs, like the AZ-900 and Azure Foundation covers.
  {
    slug: "hashicorp-vault-associate-exam-prep",
    glow: "#facc15", glow2: "#22d3ee",
    centre: { bg: "linear-gradient(145deg,#fff27a,#f5d300)", mark: c("vault", "#000") },
    tiles: [c("hashicorp", "#000"), c("docker", "#2496ED"), c("postgresql", "#4169E1"), c("kubernetes", "#326CE5"), g("key", "#D97706"), g("shield", "#16A34A")],
    accent: "#facc15",
  },
  {
    slug: "capa-argo-exam-prep",
    glow: "#ef7b4d", glow2: "#326ce5",
    centre: { bg: "linear-gradient(145deg,#ffa47e,#e0602e)", mark: W("argo") },
    tiles: [c("kubernetes", "#326CE5"), c("helm", "#0F1689"), c("git", "#F03C2E"), c("github", "#181717"), c("docker", "#2496ED"), g("cube", "#EF7B4D")],
    accent: "#fb923c",
  },
  {
    slug: "ai-agents-in-practice",
    glow: "#a855f7", glow2: "#22d3ee",
    centre: { bg: "linear-gradient(145deg,#c084fc,#7e22ce)", mark: g("bot", "#fff") },
    tiles: [c("modelcontextprotocol", "#111111"), c("python", "#3776AB"), c("claude", "#D97757"), c("langchain", "#1C3C3C"), c("docker", "#2496ED"), g("chart", "#A855F7")],
    accent: "#c084fc",
  },
  {
    slug: "apis-and-integrations-for-ai-engineers",
    glow: "#14b8a6", glow2: "#3b82f6",
    centre: { bg: "linear-gradient(145deg,#2dd4bf,#0f766e)", mark: c("fastapi", "#fff") },
    tiles: [c("python", "#3776AB"), c("postgresql", "#4169E1"), c("sqlite", "#003B57"), c("postman", "#FF6C37"), c("docker", "#2496ED"), g("key", "#14B8A6")],
    accent: "#2dd4bf",
  },
  {
    slug: "cloud-security-fundamentals",
    glow: "#ef4444", glow2: "#f59e0b",
    centre: { bg: "linear-gradient(145deg,#f87171,#b91c1c)", mark: g("shield", "#fff") },
    tiles: [c("amazonwebservices", "#232F3E"), c("googlecloud", "#4285F4"), g("cloud", "#0078D4"), c("vault", "#FFEC6E"), c("terraform", "#844FBA"), g("key", "#EF4444")],
    accent: "#f87171",
  },
  {
    slug: "jenkins-zero-to-pro",
    glow: "#d33833", glow2: "#3b82f6",
    centre: { bg: "linear-gradient(145deg,#f87171,#b91c1c)", mark: c("jenkins", "#fff") },
    tiles: [c("docker", "#2496ED"), c("git", "#F05032"), c("apachemaven", "#C71A36"), c("kubernetes", "#326CE5"), c("githubactions", "#2088FF"), g("terminal", "#D33833")],
    accent: "#f87171",
  },
  {
    slug: "cloud-architecture-and-system-design",
    glow: "#3b82f6", glow2: "#a855f7",
    centre: { bg: "linear-gradient(145deg,#60a5fa,#1d4ed8)", mark: g("cube", "#fff") },
    tiles: [c("amazonwebservices", "#232F3E"), c("googlecloud", "#4285F4"), g("cloud", "#0078D4"), c("kubernetes", "#326CE5"), c("redis", "#FF4438"), g("database", "#3B82F6")],
    accent: "#60a5fa",
  },
  {
    slug: "cloud-devops-interview-prep",
    glow: "#22c55e", glow2: "#3b82f6",
    centre: { bg: "linear-gradient(145deg,#4ade80,#15803d)", mark: g("briefcase", "#fff") },
    tiles: [c("github", "#181717"), c("githubactions", "#2088FF"), c("docker", "#2496ED"), c("prometheus", "#E6522C"), c("grafana", "#F46800"), g("doc", "#16A34A")],
    accent: "#4ade80",
  },
  {
    slug: "google-cloud-professional-cloud-devops-engineer-exam-prep",
    glow: "#4285f4", glow2: "#34a853",
    centre: { bg: "linear-gradient(145deg,#6ea6ff,#1a5fd6)", mark: W("googlecloud") },
    tiles: [c("terraform", "#844FBA"), c("docker", "#2496ED"), c("kubernetes", "#326CE5"), g("server", "#4285F4"), g("chart", "#34A853"), g("cube", "#EA4335")],
    accent: "#60a5fa",
  },
  {
    slug: "github-administration-gh-100-exam-prep",
    glow: "#8b5cf6", glow2: "#22c55e",
    centre: { bg: "linear-gradient(145deg,#4b5563,#111827)", mark: W("github") },
    tiles: [c("githubactions", "#2088FF"), c("dependabot", "#025E8C"), c("git", "#F03C2E"), g("users", "#7C3AED"), g("shield", "#16A34A"), g("server", "#374151")],
    accent: "#a78bfa",
  },
  {
    slug: "aws-certified-security-specialty-exam-prep",
    glow: "#ff9900", glow2: "#dd344c",
    centre: { bg: "linear-gradient(145deg,#ffb84d,#ff8a00)", mark: W("amazonwebservices") },
    tiles: [c("amazoniam", "#DD344C"), c("awssecretsmanager", "#DD344C"), c("amazoncloudwatch", "#FF4F8B"), c("awsorganizations", "#E7157B"), g("shield", "#16A34A"), g("key", "#D97706")],
    accent: "#ff9900",
  },
  {
    slug: "google-cloud-professional-agentic-architect-exam-prep",
    glow: "#4285f4", glow2: "#8e75b2",
    centre: { bg: "linear-gradient(145deg,#6ea6ff,#1a5fd6)", mark: W("googlecloud") },
    tiles: [c("googlegemini", "#8E75B2"), c("googlebigquery", "#4285F4"), c("python", "#3776AB"), c("docker", "#2496ED"), g("bot", "#4285F4"), g("shield", "#16A34A")],
    accent: "#60a5fa",
  },
  {
    slug: "azure-ai-fundamentals-ai-901-exam-prep",
    glow: "#0078d4", glow2: "#a855f7",
    centre: { bg: "linear-gradient(145deg,#4cc2ff,#0067c0)", mark: g("bot", "#fff") },
    tiles: [c("python", "#3776AB"), g("chat", "#0078D4"), g("mic", "#7C3AED"), g("doc", "#0EA5E9"), g("search", "#6366F1"), g("shield", "#16A34A")],
    accent: "#38bdf8",
  },
  {
    slug: "llmops-running-ai-in-production",
    glow: "#8b5cf6", glow2: "#22d3ee",
    centre: { bg: "linear-gradient(145deg,#a78bfa,#6d28d9)", mark: g("bot", "#fff") },
    tiles: [c("ollama", "#000"), c("vllm", "#30A2FF"), c("opentelemetry", "#425CC7"), c("prometheus", "#E6522C"), c("kubernetes", "#326CE5"), c("githubactions", "#2088FF")],
    accent: "#a78bfa",
  },
  {
    slug: "ai-coding-assistants-for-engineers",
    glow: "#6366f1", glow2: "#d97757",
    centre: { bg: "linear-gradient(145deg,#4b5563,#111827)", mark: W("githubcopilot") },
    tiles: [c("claude", "#D97757"), c("github", "#181717"), c("git", "#F03C2E"), c("python", "#3776AB"), g("terminal", "#111827"), g("chat", "#6366F1")],
    accent: "#818cf8",
  },
  {
    slug: "google-cloud-generative-ai-leader-exam-prep",
    glow: "#8e75b2", glow2: "#4285f4",
    centre: { bg: "linear-gradient(145deg,#6ea6ff,#7c5cc4)", mark: W("googlegemini") },
    tiles: [c("googlecloud", "#4285F4"), c("notebooklm", "#000"), c("gmail", "#EA4335"), c("googledocs", "#4285F4"), c("googlesheets", "#34A853"), c("googledrive", "#4285F4")],
    accent: "#a78bfa",
  },
  {
    slug: "azure-ai-apps-and-agents-developer-ai-103-exam-prep",
    glow: "#2563eb", glow2: "#a855f7",
    centre: { bg: "linear-gradient(145deg,#60a5fa,#1d4ed8)", mark: g("terminal", "#fff") },
    tiles: [c("python", "#3776AB"), g("bot", "#0078D4"), g("search", "#7C3AED"), g("doc", "#0EA5E9"), g("database", "#0D9488"), g("key", "#D97706")],
    accent: "#38bdf8",
  },
  {
    slug: "aws-generative-ai-developer-professional-exam-prep",
    glow: "#ff9900", glow2: "#8b5cf6",
    centre: { bg: "linear-gradient(145deg,#ffb84d,#ff8a00)", mark: W("amazonwebservices") },
    tiles: [c("awslambda", "#FF9900"), c("amazons3", "#569A31"), c("python", "#3776AB"), g("bot", "#7C3AED"), g("search", "#0EA5E9"), g("shield", "#16A34A")],
    accent: "#ff9900",
  },
  {
    slug: "aws-certified-ai-practitioner-exam-prep",
    glow: "#ff9900", glow2: "#22d3ee",
    centre: { bg: "linear-gradient(145deg,#ffb84d,#ff8a00)", mark: W("amazonwebservices") },
    tiles: [c("amazoniam", "#DD344C"), g("bot", "#7C3AED"), g("chat", "#0EA5E9"), g("doc", "#2563EB"), g("chart", "#16A34A"), g("shield", "#E11D48")],
    accent: "#ff9900",
  },
  {
    slug: "generative-ai-on-aws-bedrock",
    glow: "#ff9900", glow2: "#a855f7",
    centre: { bg: "linear-gradient(145deg,#ffb84d,#ff8a00)", mark: W("amazonwebservices") },
    tiles: [c("amazons3", "#569A31"), c("python", "#3776AB"), g("bot", "#7C3AED"), g("terminal", "#111827"), g("chat", "#0EA5E9"), g("database", "#0D9488")],
    accent: "#ff9900",
  },
  {
    slug: "ai-automation-with-n8n",
    glow: "#ea4b71", glow2: "#8b5cf6",
    centre: { bg: "linear-gradient(145deg,#ff7a9c,#d6355d)", mark: W("n8n") },
    tiles: [c("docker", "#2496ED"), c("googlegemini", "#8E75B2"), c("googlesheets", "#34A853"), c("gmail", "#EA4335"), g("chat", "#0EA5E9"), g("bot", "#EA4B71")],
    accent: "#f472b6",
  },
  {
    slug: "working-with-customers-fde-playbook",
    glow: "#14b8a6", glow2: "#6366f1",
    centre: { bg: "linear-gradient(145deg,#2dd4bf,#0f766e)", mark: g("users", "#fff") },
    tiles: [c("markdown", "#000"), c("sqlite", "#003B57"), c("python", "#3776AB"), c("mermaid", "#FF3670"), g("chat", "#0D9488"), g("doc", "#6366F1")],
    accent: "#2dd4bf",
  },
  {
    slug: "aws-devops-engineer-professional-exam-prep",
    glow: "#ff9900", glow2: "#3b82f6",
    centre: { bg: "linear-gradient(145deg,#ffb84d,#ff8a00)", mark: W("amazonwebservices") },
    tiles: [c("amazoncloudwatch", "#FF4F8B"), c("amazonec2", "#FF9900"), c("amazonecs", "#FF9900"), g("terminal", "#111827"), g("cube", "#E7157B"), g("shield", "#16A34A")],
    accent: "#ff9900",
  },
  {
    slug: "aws-solutions-architect-professional-exam-prep",
    glow: "#ff9900", glow2: "#8c4fff",
    centre: { bg: "linear-gradient(145deg,#ffb84d,#ff8a00)", mark: W("amazonwebservices") },
    tiles: [c("awslambda", "#FF9900"), c("amazoneks", "#FF9900"), c("awsorganizations", "#E7157B"), c("amazonroute53", "#8C4FFF"), c("amazons3", "#569A31"), g("globe", "#2563EB")],
    accent: "#ff9900",
  },
  {
    slug: "cloud-computing-fundamentals",
    glow: "#0ea5e9", glow2: "#ff9900",
    centre: { bg: "linear-gradient(145deg,#67d3ff,#0284c7)", mark: g("cloud", "#fff") },
    tiles: [c("amazonwebservices", "#232F3E"), c("googlecloud", "#4285F4"), g("server", "#0078D4"), g("database", "#0D9488"), g("globe", "#6366F1"), g("shield", "#16A34A")],
    accent: "#38bdf8",
  },
  {
    slug: "gitops-with-argo-cd",
    glow: "#ef7b4d", glow2: "#f03c2e",
    centre: { bg: "linear-gradient(145deg,#ffa47e,#e0602e)", mark: W("argo") },
    tiles: [c("kubernetes", "#326CE5"), c("git", "#F03C2E"), c("github", "#181717"), c("helm", "#0F1689"), c("githubactions", "#2088FF"), c("docker", "#2496ED")],
    accent: "#fb923c",
  },
  {
    slug: "google-cloud-associate-cloud-engineer",
    glow: "#4285f4", glow2: "#34a853",
    centre: { bg: "linear-gradient(145deg,#6ea6ff,#1a5fd6)", mark: W("googlecloud") },
    tiles: [c("kubernetes", "#326CE5"), c("terraform", "#844FBA"), c("googlecloudstorage", "#4285F4"), c("googlebigquery", "#4285F4"), g("terminal", "#111827"), g("shield", "#34A853")],
    accent: "#60a5fa",
  },
  {
    slug: "google-cloud-professional-cloud-architect",
    glow: "#4285f4", glow2: "#fbbc04",
    centre: { bg: "linear-gradient(145deg,#6ea6ff,#1a5fd6)", mark: W("googlecloud") },
    tiles: [c("kubernetes", "#326CE5"), c("googlegemini", "#8E75B2"), c("googlebigquery", "#669DF6"), g("globe", "#4285F4"), g("shield", "#34A853"), g("database", "#EA4335")],
    accent: "#fbbf24",
  },
  {
    slug: "google-cloud-digital-leader",
    glow: "#4285f4", glow2: "#34a853",
    centre: { bg: "linear-gradient(145deg,#6ea6ff,#1a5fd6)", mark: W("googlecloud") },
    tiles: [c("googlebigquery", "#669DF6"), c("googlegemini", "#8E75B2"), c("kubernetes", "#326CE5"), g("shield", "#EA4335"), g("database", "#34A853"), g("chart", "#FBBC04")],
    accent: "#34d399",
  },
  {
    slug: "google-cloud-foundation",
    glow: "#4285f4", glow2: "#fbbc04",
    centre: { bg: "linear-gradient(145deg,#6ea6ff,#1a5fd6)", mark: W("googlecloud") },
    tiles: [c("googlecloudstorage", "#4285F4"), c("kubernetes", "#326CE5"), c("docker", "#2496ED"), g("server", "#4285F4"), g("database", "#34A853"), g("shield", "#EA4335")],
    accent: "#60a5fa",
  },
  {
    slug: "intro-to-python",
    glow: "#3776ab", glow2: "#ffd43b",
    centre: { bg: "linear-gradient(145deg,#5a9fd6,#2b5b84)", mark: W("python") },
    tiles: [c("uv", "#DE5FE9"), c("pytest", "#0A9EDC"), c("amazons3", "#569A31"), c("docker", "#2496ED"), c("githubactions", "#2088FF"), g("bot", "#7C3AED")],
    accent: "#facc15",
  },
  {
    slug: "networking-for-cloud-and-devops",
    glow: "#06b6d4", glow2: "#6366f1",
    centre: { bg: "linear-gradient(145deg,#4fd8ee,#0e7490)", mark: g("globe", "#fff") },
    tiles: [c("wireshark", "#1679A7"), c("amazonwebservices", "#232F3E"), c("nginx", "#009639"), c("linux", "#111827"), c("wireguard", "#88171A"), g("shield", "#16A34A")],
    accent: "#22d3ee",
  },
  {
    slug: "observability-prometheus-grafana-opentelemetry",
    glow: "#f46800", glow2: "#425cc7",
    centre: { bg: "linear-gradient(145deg,#ffa04d,#e05600)", mark: W("grafana") },
    tiles: [c("prometheus", "#E6522C"), c("opentelemetry", "#425CC7"), c("jaeger", "#66CFE3"), c("kubernetes", "#326CE5"), c("docker", "#2496ED"), c("linux", "#111827")],
    accent: "#fb923c",
  },
  {
    slug: "platform-engineering-and-sre",
    glow: "#14b8a6", glow2: "#8b5cf6",
    centre: { bg: "linear-gradient(145deg,#34d3bf,#0f766e)", mark: W("backstage") },
    tiles: [c("kubernetes", "#326CE5"), c("prometheus", "#E6522C"), c("grafana", "#F46800"), c("argo", "#EF7B4D"), c("helm", "#0F1689"), c("github", "#181717")],
    accent: "#2dd4bf",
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
  {
    slug: "aiops-for-devops-and-cloud-engineers",
    glow: "#f43f5e", glow2: "#8b5cf6",
    centre: { bg: "linear-gradient(145deg,#fb7185,#be123c)", mark: g("bot", "#fff") },
    tiles: [c("kubernetes", "#326CE5"), c("modelcontextprotocol", "#000"), c("prometheus", "#E6522C"), c("terraform", "#844FBA"),
      g("doc", "#E11D48"), g("shield", "#16A34A")],
    accent: "#fb7185",
  },
  {
    slug: "networking-for-cloud-and-devops",
    glow: "#0ea5e9", glow2: "#22c55e",
    centre: { bg: "linear-gradient(145deg,#38bdf8,#0369a1)", mark: g("globe", "#fff") },
    tiles: [c("amazonwebservices", "#232F3E"), c("googlecloud", "#4285F4"), c("kubernetes", "#326CE5"), c("nginx", "#009639"),
      c("wireguard", "#88171A"), c("wireshark", "#1679A7")],
    accent: "#38bdf8",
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
