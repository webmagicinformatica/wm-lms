/** Small, safe Markdown → HTML for mock-exam prompts and explanations
 * (authored by us, but never trusted as raw HTML): everything is escaped
 * first, then a handful of constructs are turned back on -- fenced code,
 * `inline code`, **bold**, *italic*, [links](https://...), bullet and
 * numbered lists, and paragraphs. */

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function inline(s: string) {
  return s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(
      /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
    );
}

export function miniMarkdown(src: string): string {
  const out: string[] = [];
  const pushText = (t: string) => {
    for (const para of t.split(/\n{2,}/)) {
      const lines = para.split("\n").filter((l) => l.trim() !== "");
      if (lines.length === 0) continue;
      if (lines.every((l) => /^\s*[-*] /.test(l))) {
        out.push(`<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*] /, ""))}</li>`).join("")}</ul>`);
      } else if (lines.every((l) => /^\s*\d+[.)] /.test(l))) {
        out.push(`<ol>${lines.map((l) => `<li>${inline(l.replace(/^\s*\d+[.)] /, ""))}</li>`).join("")}</ol>`);
      } else {
        out.push(`<p>${lines.map(inline).join("<br>")}</p>`);
      }
    }
  };
  // Split on fence lines: even pieces are text, odd pieces are code.
  const pieces = escapeHtml(src.replace(/\r\n/g, "\n")).split(/^```[^\n]*$/m);
  pieces.forEach((piece, i) => {
    if (i % 2 === 0) pushText(piece);
    else out.push(`<pre><code>${piece.replace(/^\n/, "").replace(/\n$/, "")}</code></pre>`);
  });
  return out.join("");
}

/** The same Markdown as plain text (structured data, meta descriptions):
 * inline marks and list markers removed, links reduced to their text. The
 * content of code fences is kept exactly, line breaks included, so YAML and
 * code still read right (only the ``` lines go). */
export function markdownToText(src: string): string {
  const text = (t: string) =>
    t
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1$2")
      .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, "$1")
      .replace(/^\s*(?:[-*]|\d+[.)]) /gm, "")
      .replace(/\s+/g, " ")
      .trim();
  // Split on fence lines: even pieces are text, odd pieces are code.
  return src
    .replace(/\r\n/g, "\n")
    .split(/^```[^\n]*$/m)
    .map((piece, i) => (i % 2 === 0 ? text(piece) : piece.replace(/^\n/, "").replace(/\s+$/, "")))
    .filter(Boolean)
    .join("\n");
}

/** Classes for an answer option rendered with miniMarkdown outside `prose`: a code block scrolls inside the
 * option instead of widening the page (a YAML option made the CKA pack page 496px wide on a 390px phone). */
export const OPTION_HTML_CLASS =
  "min-w-0 flex-1 break-words [&_p]:m-0 [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-background [&_:not(pre)>code]:px-1 " +
  "[&_pre]:my-1 [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-background [&_pre]:p-2 [&_pre]:text-xs [&_pre]:leading-relaxed";
