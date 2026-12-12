import { miniMarkdown } from "@/lib/mini-markdown";

export const PROSE =
  "prose prose-sm max-w-none break-words dark:prose-invert prose-code:before:content-none prose-code:after:content-none prose-pre:overflow-x-auto prose-pre:max-w-full";

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * The site's safe mini-Markdown (lib/mini-markdown.ts: escaped first, then
 * code, bold, italics, links and lists), plus `#` headings, which reading
 * text and lab guides use. Headings inside ``` fences are left alone.
 */
export function studioMarkdown(src: string): string {
  const out: string[] = [];
  let chunk: string[] = [];
  let inFence = false;
  const flush = () => {
    if (chunk.length) out.push(miniMarkdown(chunk.join("\n")));
    chunk = [];
  };
  for (const line of src.replace(/\r\n/g, "\n").split("\n")) {
    if (/^```/.test(line)) inFence = !inFence;
    const h = !inFence && /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      flush();
      // Lesson pages already have a title: keep headings at h3/h4 for the preview.
      const level = Math.min(4, h[1].length + 2);
      out.push(`<h${level}>${escapeHtml(h[2].replace(/\s*#+\s*$/, ""))}</h${level}>`);
    } else {
      chunk.push(line);
    }
  }
  flush();
  return out.join("");
}

export function MarkdownView({ source }: { source: string }) {
  return <div className={PROSE} dangerouslySetInnerHTML={{ __html: studioMarkdown(source) }} />;
}
