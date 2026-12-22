"use client";

import { useEffect, useRef } from "react";

import type { PlayerNext } from "@/lib/curriculum";

import { VIDEO_ENDED_EVENT, type VideoLanguage, VideoPlayer } from "./video-player/video-player";

/** Fired on window when the embedded video finishes playing. The lesson's
 * "Complete & continue" control listens for it to mark the lesson done. */
export { VIDEO_ENDED_EVENT };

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

/** A video file we host ourselves (course studio renders in Blob storage). */
function isVideoFile(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && /\.(mp4|webm)$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

export type VideoEmbedProps = {
  url: string;
  captionsUrl?: string | null;
  /** WebVTT chapters next to our own Blob videos (optional; a 404 shows no chapters). */
  chaptersUrl?: string | null;
  /** Other languages of the same video (our own player only). */
  languages?: VideoLanguage[];
  /** Remembers the position per lesson (resume). */
  lessonId?: string | null;
  title?: string | null;
  courseTitle?: string | null;
  /** The next curriculum item: the player's "Next" button and "Up next" card (VP-01). Null on the last item. */
  next?: PlayerNext | null;
};

/** Sized to the viewport height, not just the column width, so the title row
 * and its buttons under the player stay above the fold:
 * width = min(column, (100dvh - study bar - padding - title row) * 16/9),
 * never narrower than 20rem (short landscape screens), centered. */
export const VIDEO_FRAME_CLASS =
  "mx-auto aspect-video w-full max-w-[max(20rem,calc((100dvh-14rem)*16/9))] overflow-hidden rounded-[14px] border border-border bg-black";

export function VideoEmbed({ url, captionsUrl, chaptersUrl, languages, lessonId, title, courseTitle, next }: VideoEmbedProps) {
  const embedUrl = toEmbedUrl(url);
  const frameClass = VIDEO_FRAME_CLASS;
  const fileVideo = !embedUrl && isVideoFile(url);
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


  if (fileVideo) {
    // Our own player (Blob-hosted files); keyed so a new lesson starts fresh.
    return (
      <VideoPlayer
        key={lessonId ?? url}
        src={url}
        captionsUrl={captionsUrl}
        chaptersUrl={chaptersUrl}
        languages={languages}
        lessonId={lessonId}
        title={title}
        courseTitle={courseTitle}
        next={next ?? null}
        className={frameClass}
      />
    );
  }

  if (!embedUrl) {
    return <p className="text-sm text-danger">Could not load video: invalid URL</p>;
  }

  return (
    <div className={frameClass}>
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
