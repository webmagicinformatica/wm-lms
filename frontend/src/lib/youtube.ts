/** The YouTube channel, opened with the Subscribe confirmation showing. */
export const YOUTUBE_SUBSCRIBE_URL = "https://www.youtube.com/@dabeerai?sub_confirmation=1";

/** Every prompt links here so clicks are counted per placement (see app/yt/route.ts). */
export function youtubeHref(from: string) {
  return `/yt?from=${encodeURIComponent(from)}`;
}

/** YouTube links for the related-video field on lessons and blog posts
 * (P6-06). The backend accepts youtube.com/watch?v=ID, youtu.be/ID and
 * youtube.com/shorts/ID and stores one canonical form; this reads it back. */

const ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);

/** Any-case version of a literal (HTML `pattern` takes no flags, and the
 * backend accepts the scheme and host in any case). */
const ci = (s: string) =>
  s.replace(/[a-z]/g, (c) => `[${c}${c.toUpperCase()}]`).replace(/\./g, "\\.").replace(/\//g, "\\/");

/** Same rule as the backend, for the editor's inline check (HTML pattern):
 * watch?v=ID (any query, /watch/ allowed), youtu.be/ID or shorts/ID (one
 * optional trailing slash, then only a query or #fragment).
 * Browsers compile `pattern` with the regex `v` flag, so "-", "/" and "&"
 * inside character classes must be escaped or the pattern is ignored. */
const VIDEO_ID = "[A-Za-z0-9_\\-]{11}";
export const YOUTUBE_URL_PATTERN =
  `\\s*(${ci("http")}[sS]?:\\/\\/)?(` +
  `(${ci("www.")}|${ci("m.")})?${ci("youtube.com/watch")}\\/?\\?(.*&)?v=${VIDEO_ID}([\\&#].*)?` +
  `|(${ci("www.")}|${ci("m.")})?${ci("youtube.com/shorts/")}${VIDEO_ID}\\/?([?#].*)?` +
  `|${ci("youtu.be/")}${VIDEO_ID}\\/?([?#].*)?` +
  `)\\s*`;

export function parseYoutubeUrl(url: string | null | undefined): { id: string; short: boolean } | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url.includes("://") ? url : `https://${url}`);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  const parts = parsed.pathname.split("/").filter(Boolean);
  let id = "";
  let short = false;
  if (host === "youtu.be" && parts.length === 1) id = parts[0];
  else if (HOSTS.has(host)) {
    if (parsed.pathname.replace(/\/$/, "") === "/watch") id = parsed.searchParams.get("v") ?? "";
    else if (parts.length === 2 && parts[0] === "shorts") [id, short] = [parts[1], true];
  }
  return ID.test(id) ? { id, short } : null;
}
