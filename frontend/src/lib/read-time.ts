const WORDS_PER_MINUTE = 200;

/** Rough "N min read" estimate from rendered rich-text HTML -- strips tags,
 * counts words, and rounds up so a 30-second post still reads "1 min". */
export function estimateReadTime(html: string | null): number {
  if (!html) return 1;
  const text = html.replace(/<[^>]+>/g, " ");
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
}
