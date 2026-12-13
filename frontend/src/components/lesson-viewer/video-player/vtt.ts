/** Small helpers for the site's video player: time formatting and a
 * minimal WebVTT chapters parser (one cue per chapter, title on the line
 * after the timing line). */

export type Chapter = { start: number; end: number; title: string };

/** "1:02:05", "2:31", "0:07". */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/** "2 minutes 31 seconds" for screen readers. */
export function spokenTime(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts: string[] = [];
  if (h) parts.push(`${h} hour${h === 1 ? "" : "s"}`);
  if (m) parts.push(`${m} minute${m === 1 ? "" : "s"}`);
  if (sec || parts.length === 0) parts.push(`${sec} second${sec === 1 ? "" : "s"}`);
  return parts.join(" ");
}

/** "00:01:02.500" or "01:02.500" (hours optional) → seconds; NaN if invalid. */
export function parseTimestamp(value: string): number {
  const m = value.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/);
  if (!m) return NaN;
  const [, h, min, sec, ms] = m;
  return (Number(h ?? 0) * 3600) + Number(min) * 60 + Number(sec) + (ms ? Number(ms.padEnd(3, "0")) / 1000 : 0);
}

const TAGS = /<[^>]+>/g;

/** Plain text of a cue: tags stripped, the common entities decoded. */
export function cueText(raw: string): string {
  return raw
    .replace(TAGS, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
}

/** Parses a WebVTT chapters file. Cues without a title or with a bad timing
 * line are skipped; the result is sorted, and an open end runs to the next
 * chapter (or `Infinity` for the last). */
export function parseChapters(text: string): Chapter[] {
  if (!/^﻿?WEBVTT/.test(text)) return [];
  const blocks = text.replace(/\r\n?/g, "\n").split(/\n{2,}/);
  const out: Chapter[] = [];
  for (const block of blocks) {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    const timingAt = lines.findIndex((l) => l.includes("-->"));
    if (timingAt < 0) continue;
    const [from, rest] = lines[timingAt].split("-->");
    const to = (rest ?? "").trim().split(/\s+/)[0] ?? "";
    const start = parseTimestamp(from);
    const end = parseTimestamp(to);
    const title = cueText(lines.slice(timingAt + 1).join(" "));
    if (!Number.isFinite(start) || !title) continue;
    out.push({ start, end: Number.isFinite(end) ? end : NaN, title: title.slice(0, 120) });
  }
  out.sort((a, b) => a.start - b.start);
  return out.map((c, i) => ({
    ...c,
    end: Number.isFinite(c.end) && c.end > c.start ? c.end : (out[i + 1]?.start ?? Infinity),
  }));
}

/** The chapter playing at `t` (the last one that has started), else null. */
export function chapterAt(chapters: Chapter[], t: number): Chapter | null {
  let found: Chapter | null = null;
  for (const c of chapters) {
    if (c.start <= t + 0.05) found = c;
    else break;
  }
  return found;
}
