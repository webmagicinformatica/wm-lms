import { LearningPathCourseCatalogItem, Tool } from "@/lib/types";

/**
 * Display helpers for the public learning path page. Colours mirror the
 * approved mockup (LearningPath.dc.html) in dark mode, with light-theme
 * counterparts so the page works under both data-theme values.
 */

export type Provider = "AWS" | "AZ" | "GCP" | "OTHER";

export const PROVIDER_NAMES: Record<Exclude<Provider, "OTHER">, string> = {
  AWS: "AWS",
  AZ: "Azure",
  GCP: "Google",
};

export const PROVIDER_TILE: Record<Provider, string> = {
  AWS: "bg-amber-100 text-amber-800 dark:bg-[#3a2a14] dark:text-[#fcd34d]",
  AZ: "bg-sky-100 text-sky-800 dark:bg-[#14354a] dark:text-[#7dd3fc]",
  GCP: "bg-violet-100 text-violet-800 dark:bg-[#2a1f3d] dark:text-[#c4b5fd]",
  OTHER: "bg-emerald-100 text-emerald-800 dark:bg-[#123a33] dark:text-[#6ee7b7]",
};

/** Neutral pill (mockup #1a2440 / #cbd5e1). */
export const NEUTRAL_CHIP = "bg-slate-200/70 text-slate-700 dark:bg-[#1a2440] dark:text-[#cbd5e1]";
/** Hero band background (mockup #0e1628). */
export const HERO_BAND = "bg-[#eef2f7] dark:bg-[#0e1628]";
export const SUCCESS_TEXT = "text-green-700 dark:text-[#86efac]";
export const SUCCESS_BADGE = "bg-green-600/10 text-green-700 dark:bg-[#86efac]/15 dark:text-[#86efac]";
export const SOON_BADGE = "bg-sky-500/10 text-sky-700 dark:bg-[#7dd3fc]/12 dark:text-[#7dd3fc]";

/** Longer provider names for certification pages ("Exam details from Google Cloud"). */
export const PROVIDER_FULL_NAMES: Record<Exclude<Provider, "OTHER">, string> = {
  AWS: "AWS",
  AZ: "Microsoft Azure",
  GCP: "Google Cloud",
};

/** Provider-coloured text on a neutral chip (mockup: Google Cloud chip #c4b5fd). */
export const PROVIDER_TEXT: Record<Provider, string> = {
  AWS: "text-amber-800 dark:text-[#fcd34d]",
  AZ: "text-sky-800 dark:text-[#7dd3fc]",
  GCP: "text-violet-700 dark:text-[#c4b5fd]",
  OTHER: "text-slate-700 dark:text-[#cbd5e1]",
};

/** Cloud provider named in free text (title, cert name), or "OTHER". */
export function textProvider(text: string): Provider {
  return detect(text);
}

function detect(text: string): Provider {
  const t = ` ${text.toLowerCase()} `;
  if (/\b(aws|amazon|bedrock|sagemaker)\b/.test(t)) return "AWS";
  if (/\b(azure|microsoft)\b/.test(t)) return "AZ";
  if (/\b(google|gcp|gemini|vertex)\b/.test(t)) return "GCP";
  return "OTHER";
}

/** Cloud provider of a course, from its tags, certs and title (in that order). */
export function courseProvider(course: Pick<LearningPathCourseCatalogItem, "title" | "tags" | "certs">): Provider {
  for (const source of [course.tags.map((t) => t.name).join(" "), course.certs.map((c) => c.name).join(" "), course.title]) {
    const p = detect(source);
    if (p !== "OTHER") return p;
  }
  return "OTHER";
}

export function certProvider(cert: Tool): Provider {
  return detect(cert.name);
}

/** Short label drawn on a provider tile ("AWS", "AZ", "GCP", or e.g. "AI"). */
export function providerLabel(provider: Provider, fallbackText: string): string {
  if (provider !== "OTHER") return provider;
  if (/\b(ai|ml|llm|genai|generative)\b/i.test(fallbackText)) return "AI";
  const words = fallbackText.split(/\s+/).filter((w) => /^[A-Za-z0-9]/.test(w));
  return (words.slice(0, 2).map((w) => w[0]).join("") || "?").toUpperCase();
}

const LEVEL_RANK: [RegExp, number][] = [
  [/beginner|fundamental|foundation|practitioner|entry/i, 0],
  [/intermediate|associate/i, 1],
  [/advanced|professional/i, 2],
  [/expert|specialty|specialist/i, 3],
];

function levelRank(level: string): number {
  for (const [re, rank] of LEVEL_RANK) if (re.test(level)) return rank;
  return -1;
}

/** "Foundational → Professional" from the linked certifications' levels, or null. */
export function levelRange(certs: Tool[]): string | null {
  const levels = certs
    .map((c) => (c.level ?? "").trim())
    .filter((l) => l && levelRank(l) >= 0)
    .sort((a, b) => levelRank(a) - levelRank(b));
  if (levels.length === 0) return null;
  const first = levels[0];
  const last = levels[levels.length - 1];
  return levelRank(first) === levelRank(last) ? first : `${first} → ${last}`;
}

/** The path course that prepares for a certification: tagged with it, else named after its exam code. */
export function prepCourseFor(
  cert: Tool,
  courses: LearningPathCourseCatalogItem[],
): LearningPathCourseCatalogItem | null {
  const tagged = courses.find((c) => c.certs.some((cc) => cc.id === cert.id));
  if (tagged) return tagged;
  const code = cert.exam_code?.trim().toLowerCase();
  if (code) return courses.find((c) => c.title.toLowerCase().includes(code)) ?? null;
  return null;
}

/** Consecutive courses sharing a stage label become one group; null label = ungrouped. */
export function groupByStage(
  courses: LearningPathCourseCatalogItem[],
): { label: string | null; courses: { course: LearningPathCourseCatalogItem; number: number }[] }[] {
  const groups: { label: string | null; courses: { course: LearningPathCourseCatalogItem; number: number }[] }[] = [];
  courses.forEach((course, index) => {
    const label = course.stage?.trim() || null;
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.courses.push({ course, number: index + 1 });
    else groups.push({ label, courses: [{ course, number: index + 1 }] });
  });
  return groups;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "AWS, Azure and Google" style list. */
export function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
