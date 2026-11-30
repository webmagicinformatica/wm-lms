/**
 * The app's real routes (P6-09), worked out from src/app when the app is
 * built (next.config.ts appRoutePatterns, passed in as APP_ROUTE_PATTERNS).
 * Used to hide admin-entered site links (footer) that would 404.
 */

function loadPatterns(): string[][] | null {
  try {
    const raw = JSON.parse(process.env.APP_ROUTE_PATTERNS ?? "null") as unknown;
    if (!Array.isArray(raw) || raw.length === 0) return null;
    return raw.filter((p): p is string => typeof p === "string").map((p) => (p ? p.split("/") : []));
  } catch {
    return null;
  }
}

const PATTERNS = loadPatterns();

function matches(pattern: string[], segments: string[]): boolean {
  for (let i = 0; i < pattern.length; i++) {
    const p = pattern[i];
    if (/^\[\[\.\.\..+\]\]$/.test(p)) return true; // optional catch-all: zero or more
    if (/^\[\.\.\..+\]$/.test(p)) return segments.length > i; // catch-all: one or more
    if (i >= segments.length) return false;
    if (/^\[.+\]$/.test(p)) continue; // dynamic segment: any one
    if (p !== segments[i]) return false;
  }
  return pattern.length === segments.length;
}

/**
 * True for a path this app serves ("/courses", "/mock-tests/aws/practice/x")
 * and for anything that isn't a site path (https://, mailto:, tel:, "#...").
 * If the route list is missing (it never should be) every link is allowed
 * rather than hiding the whole footer.
 */
export function isAppRoute(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return true;
  if (!PATTERNS) return true;
  const path = href.split(/[?#]/)[0];
  let segments: string[];
  try {
    segments = path.split("/").filter(Boolean).map((s) => decodeURIComponent(s));
  } catch {
    return false;
  }
  return PATTERNS.some((p) => matches(p, segments));
}
