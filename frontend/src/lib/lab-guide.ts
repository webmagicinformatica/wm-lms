/**
 * LU-01: reads the structure of a lab guide out of its HTML (`labs.description`), so the lab page can show a
 * summary card, a step checklist, collapsible checks and a clean-up checklist without any new import fields.
 *
 * The guides (wm-content `labs/<key>/guide.md`, rendered by markdown-it, cleaned by nh3 on save) follow one shape:
 * a bold **Goal**, **Where and cost** and **Before you start** (a bold paragraph or a `##` heading), the work as
 * `##` sections ("1. Create the bucket", "Step 2: …", "Deploy the service"), then **Check your work**,
 * **Troubleshooting** and **Clean up**. Older hand-written labs may follow none of it.
 *
 * The rule that matters: **nothing is dropped**. Every top-level block of the guide ends up in exactly one place
 * (the intro, the summary card's goal / where / before-you-start, or one section, in the original order), and a
 * guide with fewer than two recognisable steps is shown as it always was. `scripts/lab-guide.test.mjs` checks this
 * against fixtures, and the LU-10 report records the run over every guide in wm-content.
 *
 * Server-only in practice (the lab page is a server component), but it has no Node-only imports.
 */
import { parseDocument } from "htmlparser2";
import { getOuterHTML, textContent } from "domutils";
import type { ChildNode, Element } from "domhandler";

export type GuideSectionKind =
  | "step"
  | "goal"
  | "where"
  | "before"
  | "check"
  | "troubleshoot"
  | "cleanup"
  | "answer"
  | "other";

export type GuideSection = {
  kind: GuideSectionKind;
  /** Stable id for saved ticks (steps and clean-up): derived from the title, so rewording one step clears only it. */
  key: string;
  /** Anchor id on the page. */
  anchor: string;
  /** Heading as written. */
  title: string;
  /** Heading without its own "1." / "Step 1:" / "Part 1:" prefix (the page numbers steps itself). */
  label: string;
  /** 1-based step number (steps only). */
  number?: number;
  /** The section's body HTML (without its heading or bold label). */
  html: string;
  /** How the section started: a `##` heading or a bold label paragraph. */
  source: "heading" | "label";
};

export type CleanupItem = { key: string; html: string };
export type CleanupPart = { kind: "html"; html: string } | { kind: "list"; ordered: boolean; start: number; items: CleanupItem[] };

export type LabGuide = {
  /** Blocks before the first recognised section that aren't the goal / where / before. */
  introHtml: string;
  goal: GuideSection | null;
  where: GuideSection | null;
  before: GuideSection | null;
  /** Every other section in guide order: steps, checks, troubleshooting, clean-up, answers, other. */
  sections: GuideSection[];
  steps: GuideSection[];
  check: GuideSection | null;
  cleanup: GuideSection | null;
  /** The clean-up list as tick boxes (each `<li>` of its lists; one "done it" box when it has no list). */
  cleanupItems: CleanupItem[];
  /** The clean-up section in order: its text as HTML, each list as tick boxes (in place, numbered lists kept). */
  cleanupParts: CleanupPart[];
  /** The guide says there is nothing to clean up. */
  nothingToCleanUp: boolean;
  /** Enough structure (two or more steps) for the checklist view; otherwise the page shows the guide as before. */
  structured: boolean;
  /** Plain text of the "Where and cost" part, for the platform and cost labels. */
  whereText: string;
};

const LABEL_KINDS: GuideSectionKind[] = ["goal", "where", "before", "check", "cleanup", "troubleshoot"];

/** What a heading or bold label is, from its words. */
export function classifyTitle(raw: string): GuideSectionKind {
  const t = raw
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/\s*\/\s*/g, " and ")
    .replace(/^(step|part)?\s*\d+\s*[:.)\-–]\s*/, "")
    .replace(/[:.!?\s]+$/, "")
    .trim();
  if (/^(the )?goal$|^goals?$|^what you('ll| will) (do|build|make)$/.test(t)) return "goal";
  if (/^where( and cost| it runs| you work)?$|^cost$|^where, time and cost$|^time and cost$/.test(t)) return "where";
  if (/^before you (start|begin)$|^prerequisites$|^what you need$|^you('ll| will) need$|^setup$|^set ?up first$/.test(t))
    return "before";
  if (/^check (your|the) work$|^check it( works)?$|^done when$|^verify( your work)?$|^how (to|you) know (it|you)('re| are)? ?(worked|done)?/.test(t))
    return "check";
  if (/^clean ?-?up( \(.*\))?$|^tidy up$|^clean up (everything|afterwards|after(wards)?)$/.test(t)) return "cleanup";
  if (/^troubleshoot(ing)?$|^if something goes wrong$|^if (it|something) (fails|breaks)$|^if you (get|got) stuck$|^common (problems|mistakes|issues|errors)$|^stuck$/.test(t))
    return "troubleshoot";
  if (/^(model|sample|example|suggested) answers?( \(.*\))?$|^answer key$|^solutions?$|^(reference|sample|model|example|worked) solutions?\b.*$|^model answer.*$/.test(t)) return "answer";
  if (/^(summary|recap|what you (built|learned|did)|next steps?|going further|further reading|wrap[ -]?up|review|introduction|overview|background|context|(the )?scenario|about this lab)$/.test(t))
    return "other";
  return "step";
}

/** "1. Create the bucket" → "Create the bucket"; "Step 2: Deploy" → "Deploy"; "Part 1: A bucket" → "A bucket". */
export function stepLabel(title: string): string {
  const stripped = title.replace(/^\s*(step|part|task)?\s*\d+\s*[:.)\-–]\s*/i, "").trim();
  return stripped || title.trim();
}

function slug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 48) || "item"
  );
}

function isElement(node: ChildNode): node is Element {
  return node.type === "tag" || node.type === "script" || node.type === "style";
}

function isBlank(node: ChildNode): boolean {
  return node.type === "text" && !textContent(node).trim();
}

/** A paragraph that starts with a bold label we know ("**Goal:** …", "**Clean up**"): its kind and the rest. */
function labelParagraph(node: ChildNode): { kind: GuideSectionKind; title: string; restHtml: string } | null {
  if (!isElement(node) || node.name !== "p") return null;
  const kids = node.children.filter((c) => !isBlank(c));
  const first = kids[0];
  if (!first || !isElement(first) || (first.name !== "strong" && first.name !== "b")) return null;
  const title = htmlText(getOuterHTML(first, { decodeEntities: false }));
  const kind = classifyTitle(title);
  if (!LABEL_KINDS.includes(kind)) return null;
  // The rest of the paragraph, without the label and a leading ":" / "." / "-".
  const idx = node.children.indexOf(first);
  let rest = node.children
    .slice(idx + 1)
    .map((c) => getOuterHTML(c, { decodeEntities: false }))
    .join("");
  rest = rest.replace(/^\s*[:.\-–—]\s*/, "").trim();
  // "**Goal:** create a role" reads as a sentence once the label is gone: "Create a role".
  rest = rest.replace(/^([a-z])/, (c) => c.toUpperCase());
  // Only a label if it reads as one: "Goal:" / "Goal." / "Goal" alone, not a sentence that starts in bold.
  const labelLike = /[:.]\s*$/.test(title) || /^\s*[:.\-–—]/.test(node.children.slice(idx + 1).map((c) => textContent(c)).join("")) || !rest;
  if (!labelLike) return null;
  return { kind, title: title.replace(/[:.]\s*$/, ""), restHtml: rest ? `<p>${rest}</p>` : "" };
}

type Draft = { kind: GuideSectionKind; title: string; source: "heading" | "label"; parts: string[] };

/** Splits a guide into its parts. Pure; safe on any HTML (unknown shapes fall through to "not structured"). */
export function parseLabGuide(html: string | null | undefined): LabGuide {
  const doc = parseDocument(html ?? "", { decodeEntities: false });
  const intro: string[] = [];
  const drafts: Draft[] = [];
  let current: Draft | null = null;

  const nodes = doc.children.filter((n) => !isBlank(n));
  // Index of the last "##" step heading: a bold "Check your work" / "Clean up" label before it is part of a step.
  let lastStepHeading = -1;
  nodes.forEach((n, i) => {
    if (isElement(n) && n.name === "h2" && classifyTitle(htmlText(getOuterHTML(n, { decodeEntities: false }))) === "step") lastStepHeading = i;
  });

  for (const [i, node] of nodes.entries()) {
    const out = getOuterHTML(node, { decodeEntities: false });
    if (isElement(node) && node.name === "h2") {
      const title = htmlText(getOuterHTML(node, { decodeEntities: false }));
      current = { kind: classifyTitle(title), title, source: "heading", parts: [] };
      drafts.push(current);
      continue;
    }
    const label = labelParagraph(node);
    // A bold label starts a section only before the steps (goal / where / before) or for the closing parts
    // (check / clean-up / troubleshooting): "**Goal:**" in the middle of a step's text isn't a new section.
    const opening = label && (label.kind === "goal" || label.kind === "where" || label.kind === "before");
    if (label && (opening ? !drafts.some((d) => d.kind === "step") : i > lastStepHeading)) {
      current = { kind: label.kind, title: label.title, source: "label", parts: label.restHtml ? [label.restHtml] : [] };
      drafts.push(current);
      continue;
    }
    if (current) current.parts.push(out);
    else intro.push(out);
  }

  // A bold-label goal / where / before owns only its own paragraph and what directly belongs to it (a list or a
  // paragraph right after a label that stands alone). Anything after that, before the first heading, is the start
  // of the guide's work: it goes back into the flow as an untitled block so it is never hidden in the summary card.
  const flowSections: Draft[] = [];
  const meta: Partial<Record<"goal" | "where" | "before", Draft>> = {};
  for (const d of drafts) {
    if ((d.kind === "goal" || d.kind === "where" || d.kind === "before") && !meta[d.kind]) {
      if (d.source === "label") {
        const keep = d.kind === "before" ? keepBeforeParts(d.parts) : Math.min(1, d.parts.length);
        const owned = d.parts.slice(0, keep);
        const spill = d.parts.slice(owned.length);
        meta[d.kind] = { ...d, parts: owned };
        if (spill.length) flowSections.push({ kind: "other", title: "", source: "label", parts: spill });
      } else {
        meta[d.kind] = d;
      }
      continue;
    }
    flowSections.push(d);
  }

  let stepNo = 0;
  const used = new Set<string>();
  const uniqueKey = (base: string) => uniqueIn(used, base);

  const toSection = (d: Draft, i: number): GuideSection => {
    const isStep = d.kind === "step";
    if (isStep) stepNo += 1;
    const label = isStep ? stepLabel(d.title) : d.title;
    return {
      kind: d.kind,
      key: uniqueKey(isStep ? `s-${slug(label)}` : d.kind),
      anchor: isStep ? `lab-step-${stepNo}` : d.title ? `lab-${d.kind}-${i + 1}` : `lab-part-${i + 1}`,
      title: d.title,
      label,
      number: isStep ? stepNo : undefined,
      html: d.parts.join("\n"),
      source: d.source,
    };
  };

  // Untitled spill blocks are not steps: merge each into the previous section's body (or the intro), in order.
  const merged: Draft[] = [];
  for (const d of flowSections) {
    if (!d.title && d.kind === "other") {
      const prev = merged[merged.length - 1];
      if (prev) prev.parts.push(...d.parts);
      else intro.push(...d.parts);
      continue;
    }
    merged.push({ ...d, parts: [...d.parts] });
  }

  const sections = merged.map(toSection);
  const steps = sections.filter((s) => s.kind === "step");
  const cleanup = sections.find((s) => s.kind === "cleanup") ?? null;
  const check = sections.find((s) => s.kind === "check") ?? null;
  const metaSection = (k: "goal" | "where" | "before"): GuideSection | null =>
    meta[k] ? { ...toSection(meta[k]!, -1), anchor: `lab-${k}`, key: k } : null;
  const where = metaSection("where");

  const { items, nothing, parts } = cleanupChecklist(cleanup?.html ?? "");

  return {
    introHtml: intro.join("\n"),
    goal: metaSection("goal"),
    where,
    before: metaSection("before"),
    sections,
    steps,
    check,
    cleanup,
    cleanupItems: cleanup ? items : [],
    cleanupParts: cleanup ? parts : [],
    nothingToCleanUp: cleanup ? nothing : false,
    structured: steps.length >= 2,
    whereText: where ? htmlText(where.html) : "",
  };
}

/** `base`, or `base-2`, `base-3`… whichever isn't taken yet (titles "A", "A 2", "A" never share a key). */
function uniqueIn(used: Set<string>, base: string): string {
  let key = base;
  for (let n = 2; used.has(key); n += 1) key = `${base}-${n}`;
  used.add(key);
  return key;
}

/** "Before you start:" owns its first block plus the lists right after it (its checklist). */
function keepBeforeParts(parts: string[]): number {
  if (parts.length === 0) return 0;
  let n = 1;
  while (n < parts.length && /^<(ul|ol)\b/.test(parts[n])) n += 1;
  return n;
}

export function htmlText(html: string): string {
  return textContent(parseDocument(html, { decodeEntities: true })).replace(/\s+/g, " ").trim();
}

/** The clean-up section's list items as tick boxes, in place; one box for a clean-up written as prose. */
export function cleanupChecklist(html: string): { items: CleanupItem[]; nothing: boolean; parts: CleanupPart[] } {
  const text = htmlText(html);
  if (!text) return { items: [], nothing: true, parts: [] };
  // "Nothing to clean up" only when the section asks for nothing at all: "nothing in the cloud, but stop your
  // Codespace" still has something to do.
  const nothing =
    /^(none|nothing)\b|nothing to (clean|delete|remove|tidy)|no clean ?-?up|nothing was created|there is nothing to/i.test(text) &&
    !/\b(delete|remove|destroy|terminate|stop|shut down|tear down|revoke|uninstall|disable|empty)\b/i.test(text);
  if (nothing) return { items: [], nothing: true, parts: [{ kind: "html", html }] };
  const doc = parseDocument(html, { decodeEntities: false });
  const items: CleanupItem[] = [];
  const parts: CleanupPart[] = [];
  const used = new Set<string>();
  for (const node of doc.children) {
    if (isBlank(node)) continue;
    if (isElement(node) && (node.name === "ol" || node.name === "ul")) {
      const listItems: CleanupItem[] = [];
      for (const li of node.children) {
        if (!isElement(li) || li.name !== "li") continue;
        const inner = li.children.map((c) => getOuterHTML(c, { decodeEntities: false })).join("").trim();
        listItems.push({ key: uniqueIn(used, `c-${slug(textContent(li).slice(0, 60))}`), html: inner });
      }
      items.push(...listItems);
      parts.push({ kind: "list", ordered: node.name === "ol", start: Number(node.attribs.start) || 1, items: listItems });
    } else {
      const out = getOuterHTML(node, { decodeEntities: false });
      const last = parts[parts.length - 1];
      if (last?.kind === "html") last.html += `\n${out}`;
      else parts.push({ kind: "html", html: out });
    }
  }
  if (items.length === 0) {
    const all = { key: "c-all", html: "I've done the clean-up above." };
    items.push(all);
    parts.push({ kind: "list", ordered: false, start: 1, items: [all] });
  }
  return { items, nothing: false, parts };
}

export type LabPlatform = {
  /** Short label for the summary card: "AWS", "GitHub Codespaces", "Your computer"… */
  label: string;
  /** A few words under it: "Your own AWS account", "In your browser"… */
  detail: string;
  icon: "cloud" | "terminal" | "github" | "browser" | "laptop" | "doc";
  /** A cloud account that can bill (AWS / Azure / Google Cloud), for the cost warning. */
  cloud: "AWS" | "Azure" | "Google Cloud" | null;
};

const CLOUD_PATTERNS: Array<[NonNullable<LabPlatform["cloud"]>, RegExp]> = [
  ["AWS", /\baws\b|amazon web services|\bamazon (s3|ec2|bedrock)|\bec2\b|\biam console\b|cloudformation|\bbedrock\b/gi],
  ["Azure", /\bazure\b|\bentra\b|\bmicrosoft foundry\b|\bazure portal\b|\baz cli\b|\bresource group\b/gi],
  ["Google Cloud", /google cloud|\bgcp\b|\bgcloud\b|\bvertex ai\b|\bcloud shell\b(?!.*aws)|console\.cloud\.google|\bbigquery\b|\bgke\b/gi],
];

/** Where a lab runs, from the guide's own "Where and cost" words (and the course, to break a tie). */
export function labPlatform(whereText: string, opts: { courseSlug?: string; practice?: boolean } = {}): LabPlatform | null {
  if (opts.practice) {
    return { label: "In your browser", detail: "Practice terminal, nothing to install", icon: "terminal", cloud: null };
  }
  const text = whereText.toLowerCase();
  if (!text) return null;
  const slugText = (opts.courseSlug ?? "").toLowerCase();
  const scores = CLOUD_PATTERNS.map(([name, re]) => [name, (text.match(re) ?? []).length] as const);
  const best = scores.reduce((a, b) => (b[1] > a[1] ? b : a));
  let cloud: LabPlatform["cloud"] = best[1] > 0 ? best[0] : null;
  if (cloud && scores.filter((s) => s[1] === best[1]).length > 1) {
    const hint = /aws|amazon/.test(slugText) ? "AWS" : /azure|microsoft/.test(slugText) ? "Azure" : /google|gcp/.test(slugText) ? "Google Cloud" : null;
    if (hint && scores.find((s) => s[0] === hint)![1] === best[1]) cloud = hint;
  }
  // A cloud named only in passing ("no AWS account needed") is not where it runs.
  if (cloud && new RegExp(`no ${cloud.toLowerCase()}( account)? (is )?needed|without an? ${cloud.toLowerCase()}`).test(text)) cloud = null;

  const local = /your (own )?(computer|machine|laptop|pc|mac)|\blocal(ly)?\b|docker desktop|docker engine|kind cluster|minikube/.test(text);
  if (/codespace/.test(text) && local && !cloud) {
    return { label: "Your computer or Codespaces", detail: "A terminal on your machine, or a Codespace in your browser", icon: "laptop", cloud };
  }
  if (/codespace/.test(text)) {
    return {
      label: "GitHub Codespaces",
      detail: cloud ? `In your browser, with your ${cloud} account` : "A ready-made workspace in your browser",
      icon: "terminal",
      cloud,
    };
  }
  if (cloud === "AWS") return { label: "AWS", detail: "Your own AWS account", icon: "cloud", cloud };
  if (cloud === "Azure") return { label: "Azure", detail: "Your own Azure subscription", icon: "cloud", cloud };
  if (cloud === "Google Cloud") return { label: "Google Cloud", detail: "Your own Google Cloud project", icon: "cloud", cloud };
  if (/github\.com|\bgithub\b/.test(text)) return { label: "GitHub", detail: "In the GitHub website", icon: "github", cloud: null };
  if (/your (own )?(computer|machine|laptop|pc|mac)|\blocal(ly)?\b|a terminal|your terminal|\blinux (vm|machine|box)\b|\bvm\b|virtual machine|docker desktop|kind cluster|minikube|\bwsl\b/.test(text))
    return { label: "Your computer", detail: "A terminal on your own machine", icon: "laptop", cloud: null };
  if (/browser|chatgpt|\bclaude\b|gemini|copilot|ai assistant|web app|\bn8n\b/.test(text))
    return { label: "In your browser", detail: "No install needed", icon: "browser", cloud: null };
  if (/document|spreadsheet|notes|pen and paper|slides|word processor|text editor/.test(text))
    return { label: "Notes or documents", detail: "A document or notes app", icon: "doc", cloud: null };
  return null;
}

/** A short cost label, only when the guide is clear about it. */
export function labCost(whereText: string): "free" | "small" | null {
  const t = whereText.toLowerCase();
  if (!t) return null;
  const money =
    /(\$|us\$|₹|usd|inr)\s?\d|\d\s?(cents?|rupees|usd|dollars)\b|per hour|an hour\b|a few (cents|rupees|dollars)|small (charge|cost)|charges? (apply|of)|is billed|costs? (about|around|under|less than|a little|a few)|pennies/.test(
      t,
    );
  const free =
    /nothing to pay|no cost|costs? nothing|\bfree\b|at no charge|free tier|always free|free account|free allowance|free plan|no charge/.test(t);
  if (money) return "small";
  if (free) return "free";
  return null;
}

/** "About 25 minutes" in the guide's own words, when the lab has no stored length. */
export function minutesFromText(whereText: string): number | null {
  const m = whereText.match(/(\d{1,3})\s*(?:-|to|–)?\s*(\d{1,3})?\s*min(ute)?s?\b/i);
  if (!m) return null;
  return Number(m[2] ?? m[1]) || null;
}
