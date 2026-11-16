"use client";

import { useEffect, useRef } from "react";

/** Fired on window when the embedded video finishes playing. The lesson's
 * "Complete & continue" control listens for it to mark the lesson done. */
export const VIDEO_ENDED_EVENT = "wm:video-ended";

function toEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    let videoId: string | null = null;

    if (parsed.hostname.includes("youtu.be")) {
      videoId = parsed.pathname.slice(1);
    } else if (parsed.hostname.includes("youtube.com")) {
      videoId = parsed.searchParams.get("v") ?? parsed.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/)?.[1] ?? null;
    }

    // enablejsapi lets the page hear the player's state changes (ended).
    return videoId ? `https://www.youtube.com/embed/${videoId}?enablejsapi=1&rel=0&modestbranding=1` : null;
  } catch {
    return null;
  }
}

export function VideoEmbed({ url }: { url: string }) {
  const embedUrl = toEmbedUrl(url);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    let fired = false;
    function onMessage(e: MessageEvent) {
      if (fired || !/^https:\/\/(www\.)?youtube(-nocookie)?\.com$/.test(e.origin)) return;
      if (e.source !== frame.current?.contentWindow) return;
      let data: { event?: string; info?: unknown } | null = null;
      try {
        data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      const ended =
        (data?.event === "onStateChange" && data.info === 0) ||
        (data?.event === "infoDelivery" &&
          typeof data.info === "object" &&
          data.info !== null &&
          (data.info as { playerState?: number }).playerState === 0);
      if (ended) {
        fired = true;
        window.dispatchEvent(new Event(VIDEO_ENDED_EVENT));
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Ask the player to start posting its state to this page.
  function subscribe() {
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
  }

  if (!embedUrl) {
    return <p className="text-sm text-danger">Could not load video: invalid URL</p>;
  }

  // Sized to the viewport height, not just the column width, so the player's
  // controls and the lesson title below it stay above the fold:
  // width = min(column, (100dvh - study bar - title/nav allowance) * 16/9),
  // never narrower than 20rem (short landscape screens), centered.
  return (
    <div className="mx-auto aspect-video w-full max-w-[max(20rem,calc((100dvh-13rem)*16/9))] overflow-hidden rounded-xl border border-border bg-black shadow-lg">
      <iframe
        ref={frame}
        src={embedUrl}
        title="Lesson video"
        className="h-full w-full"
        onLoad={subscribe}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}
