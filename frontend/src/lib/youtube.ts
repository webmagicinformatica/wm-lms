/** The YouTube channel, opened with the Subscribe confirmation showing. */
export const YOUTUBE_SUBSCRIBE_URL = "https://www.youtube.com/@dabeerai?sub_confirmation=1";

/** Every prompt links here so clicks are counted per placement (see app/yt/route.ts). */
export function youtubeHref(from: string) {
  return `/yt?from=${encodeURIComponent(from)}`;
}
