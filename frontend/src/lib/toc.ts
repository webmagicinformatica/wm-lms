export type TocItem = { id: string; text: string };

function slugifyHeading(text: string, seen: Map<string, number>): string {
  const base =
    text
      .toLowerCase()
      .replace(/<[^>]+>/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "section";
  const count = seen.get(base) ?? 0;
  seen.set(base, count + 1);
  return count === 0 ? base : `${base}-${count}`;
}

/**
 * Parses top-level h2 headings out of admin-authored rich-text HTML (same
 * trust boundary as the existing dangerouslySetInnerHTML rendering of this
 * content) to build a table of contents, and returns the HTML with `id`
 * attributes injected onto those headings so the TOC's anchor links work.
 */
export function extractHeadings(html: string): { items: TocItem[]; html: string } {
  const items: TocItem[] = [];
  const seen = new Map<string, number>();

  const withIds = html.replace(/<h2(\s[^>]*)?>(.*?)<\/h2>/gi, (match, attrs = "", inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "").trim();
    if (!text) return match;
    const id = slugifyHeading(text, seen);
    items.push({ id, text });
    return `<h2${attrs ?? ""} id="${id}">${inner}</h2>`;
  });

  return { items, html: withIds };
}
