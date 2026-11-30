"use client";

import { useState } from "react";

import { parseYoutubeUrl } from "@/lib/youtube";

/**
 * A light YouTube embed (P6-06): the video's thumbnail and a play button.
 * Nothing from YouTube runs until the viewer clicks; then the player loads
 * from youtube-nocookie.com (privacy-enhanced mode) and starts playing.
 * Shorts are shown portrait, everything else 16:9.
 */
export function YoutubeLite({ url, title, className = "" }: { url: string; title: string; className?: string }) {
  const [playing, setPlaying] = useState(false);
  const video = parseYoutubeUrl(url);
  if (!video) return null;
  const frame = video.short ? "mx-auto aspect-[9/16] w-full max-w-[320px]" : "aspect-video w-full";

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-border bg-black ${frame} ${className}`}>
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&modestbranding=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play video: ${title}`}
          className="group absolute inset-0 flex h-full w-full items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-accent"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a remote thumbnail, loaded lazily */}
          <img
            src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
          />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          <span
            aria-hidden
            className="relative flex h-14 w-20 items-center justify-center rounded-2xl bg-red-600 shadow-lg transition-transform group-hover:scale-105"
          >
            <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7 fill-white">
              <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
            </svg>
          </span>
          <span className="absolute bottom-3 left-3 right-3 truncate text-left text-sm font-semibold text-white drop-shadow">
            {title}
          </span>
        </button>
      )}
    </div>
  );
}
