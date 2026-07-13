export function parseTagNames(raw: string): string[] {
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export function formatTagNames(tags: { name: string }[]): string {
  return tags.map((t) => t.name).join(", ");
}
