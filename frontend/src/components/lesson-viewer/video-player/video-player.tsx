"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

import {
  Back10Icon,
  CaptionsIcon,
  ChaptersIcon,
  Forward10Icon,
  FullscreenIcon,
  PauseIcon,
  PipIcon,
  PlayIcon,
  ReplayIcon,
  VolumeIcon,
} from "./icons";
import { PlayerMenu } from "./menu";
import { SeekBar } from "./seek-bar";
import { type Chapter, chapterAt, cueText, formatTime, parseChapters } from "./vtt";
import { Watermark } from "./watermark";

/** Fired on window when the video finishes playing (see video-embed.tsx). */
export const VIDEO_ENDED_EVENT = "wm:video-ended";

export const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;
const HIDE_AFTER_MS = 2500;
const SAVE_EVERY_S = 5;
const RESUME_MIN_S = 5;
const RESUME_END_GAP_S = 10;
const DOUBLE_TAP_MS = 300;

const PREF = {
  rate: "wm-player-rate",
  volume: "wm-player-volume",
  muted: "wm-player-muted",
  captions: "wm-player-captions",
};
export const resumeKey = (id: string) => `wm-video-resume:${id}`;

function readStore(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeStore(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* private mode / storage full: preferences just aren't kept */
  }
}

const noop = () => () => {};
function usePipSupported() {
  return useSyncExternalStore(
    noop,
    () => typeof document !== "undefined" && document.pictureInPictureEnabled === true,
    () => false,
  );
}

type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void; webkitDisplayingFullscreen?: boolean };
type WebkitElement = HTMLElement & { webkitRequestFullscreen?: () => void };
type WebkitDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };

export type VideoPlayerProps = {
  src: string;
  captionsUrl?: string | null;
  chaptersUrl?: string | null;
  /** Used to remember where the learner stopped (resume). */
  lessonId?: string | null;
  title?: string | null;
  courseTitle?: string | null;
  /** The signed-in learner's email, drawn faintly over the video. */
  watermark?: string | null;
  className: string;
};

/**
 * The site's own video player for lesson videos in our Blob storage:
 * custom controls, chapters, captions overlay, resume, keyboard shortcuts,
 * phone gestures, picture-in-picture, Media Session and a moving watermark.
 */
export function VideoPlayer({ src, captionsUrl, chaptersUrl, lessonId, title, courseTitle, watermark, className }: VideoPlayerProps) {
  const video = useRef<HTMLVideoElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const trackEl = useRef<HTMLTrackElement>(null);
  const hovered = useRef(false);
  const hideTimer = useRef<number | undefined>(undefined);
  const lastSaved = useRef(0);
  const resumed = useRef(false);
  const pointerType = useRef<string>("mouse");
  const lastTap = useRef<{ time: number; zone: "left" | "mid" | "right"; idleBefore: boolean } | null>(null);
  const flashSeq = useRef(0);
  const menuId = useId();

  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState<[number, number][]>([]);
  const [volume, setVolumeState] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRateState] = useState(1);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [captionsOk, setCaptionsOk] = useState(Boolean(captionsUrl));
  const [cue, setCue] = useState("");
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [fullscreen, setFullscreen] = useState(false);
  const [pip, setPip] = useState(false);
  const [idle, setIdle] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [menu, setMenu] = useState<null | "speed" | "chapters">(null);
  const [resumeChip, setResumeChip] = useState<number | null>(null);
  const [flash, setFlash] = useState<{ id: number; label: React.ReactNode } | null>(null);
  const [ripple, setRipple] = useState<{ id: number; side: "left" | "right" } | null>(null);
  const pipSupported = usePipSupported();

  const shown = !playing || !idle || menu !== null || scrubbing;

  // ---- controls auto-hide -------------------------------------------------
  const poke = useCallback(() => {
    setIdle(false);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setIdle(true), HIDE_AFTER_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);

  const showFlash = useCallback((label: React.ReactNode) => {
    flashSeq.current += 1;
    setFlash({ id: flashSeq.current, label });
  }, []);

  // ---- resume position ----------------------------------------------------
  const savePosition = useCallback(() => {
    const v = video.current;
    if (!v || !lessonId || !Number.isFinite(v.duration) || v.duration <= 0) return;
    const t = v.currentTime;
    lastSaved.current = t;
    if (t < RESUME_MIN_S || t > v.duration - RESUME_END_GAP_S) writeStore(resumeKey(lessonId), null);
    else writeStore(resumeKey(lessonId), String(Math.floor(t)));
  }, [lessonId]);

  useEffect(() => {
    const onHide = () => savePosition();
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onHide);
      onHide();
    };
  }, [savePosition]);

  useEffect(() => {
    if (resumeChip === null) return;
    const id = window.setTimeout(() => setResumeChip(null), 8000);
    return () => window.clearTimeout(id);
  }, [resumeChip]);

  // ---- chapters -------------------------------------------------------------
  useEffect(() => {
    if (!chaptersUrl) return;
    const ctrl = new AbortController();
    fetch(chaptersUrl, { signal: ctrl.signal, credentials: "omit" })
      .then((r) => (r.ok ? r.text() : ""))
      .then((text) => setChapters(parseChapters(text)))
      .catch(() => {
        /* no chapters file (404) or blocked: the player just shows no chapters */
      });
    return () => ctrl.abort();
  }, [chaptersUrl]);

  // ---- captions: rendered by us (so they style well and show in fullscreen) -
  useEffect(() => {
    const track = trackEl.current?.track;
    if (!track) return;
    const v = video.current as WebkitVideo | null;
    track.mode = v?.webkitDisplayingFullscreen && captionsOn ? "showing" : "hidden";
    function onCue() {
      const active = track?.activeCues;
      const lines: string[] = [];
      for (let i = 0; active && i < active.length; i++) lines.push(cueText((active[i] as VTTCue).text ?? ""));
      setCue(lines.filter(Boolean).join("\n"));
    }
    track.addEventListener("cuechange", onCue);
    return () => track.removeEventListener("cuechange", onCue);
  }, [captionsOn]);

  // ---- fullscreen + picture-in-picture state -------------------------------
  useEffect(() => {
    const d = document as WebkitDocument;
    const v = video.current;
    const onFs = () => setFullscreen((d.fullscreenElement ?? d.webkitFullscreenElement ?? null) === wrap.current);
    const onIosEnter = () => {
      setFullscreen(true);
      const track = trackEl.current?.track;
      if (track && readStore(PREF.captions) !== "off") track.mode = "showing"; // native captions in iOS fullscreen
    };
    const onIosExit = () => {
      setFullscreen(false);
      const track = trackEl.current?.track;
      if (track) track.mode = "hidden";
    };
    const onPipIn = () => setPip(true);
    const onPipOut = () => setPip(false);
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    v?.addEventListener("webkitbeginfullscreen", onIosEnter);
    v?.addEventListener("webkitendfullscreen", onIosExit);
    v?.addEventListener("enterpictureinpicture", onPipIn);
    v?.addEventListener("leavepictureinpicture", onPipOut);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
      v?.removeEventListener("webkitbeginfullscreen", onIosEnter);
      v?.removeEventListener("webkitendfullscreen", onIosExit);
      v?.removeEventListener("enterpictureinpicture", onPipIn);
      v?.removeEventListener("leavepictureinpicture", onPipOut);
    };
  }, []);

  // ---- smooth progress while playing ----------------------------------------
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const v = video.current;
      if (v && !scrubbing) setCurrent(v.currentTime);
    }, 200);
    return () => window.clearInterval(id);
  }, [playing, scrubbing]);

  // ---- actions ----------------------------------------------------------------
  const togglePlay = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.paused || v.ended) void v.play().catch(() => {});
    else v.pause();
  }, []);

  const seekTo = useCallback((t: number) => {
    const v = video.current;
    if (!v || !Number.isFinite(v.duration)) return;
    const next = Math.min(Math.max(0, t), v.duration);
    v.currentTime = next;
    setCurrent(next);
    setResumeChip(null);
    if (next < v.duration) setEnded(false);
  }, []);

  const seekBy = useCallback(
    (d: number) => {
      const v = video.current;
      if (v) seekTo(v.currentTime + d);
    },
    [seekTo],
  );

  const setRate = useCallback((r: number) => {
    const v = video.current;
    if (v) v.playbackRate = r;
  }, []);

  const setVolume = useCallback((vol: number) => {
    const v = video.current;
    if (!v) return;
    v.volume = Math.min(1, Math.max(0, vol));
    v.muted = v.volume === 0;
  }, []);

  const toggleMute = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.muted || v.volume === 0) {
      v.muted = false;
      if (v.volume === 0) v.volume = 0.5;
    } else v.muted = true;
  }, []);

  const toggleCaptions = useCallback(() => {
    setCaptionsOn((on) => {
      writeStore(PREF.captions, on ? "off" : "on");
      return !on;
    });
  }, []);

  const toggleFullscreen = useCallback(() => {
    const d = document as WebkitDocument;
    const el = wrap.current as WebkitElement | null;
    const v = video.current as WebkitVideo | null;
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      void (d.exitFullscreen ? d.exitFullscreen().catch(() => {}) : d.webkitExitFullscreen?.());
    } else if (el?.requestFullscreen) {
      void el.requestFullscreen().catch(() => {});
    } else if (el?.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
    } else if (v?.webkitEnterFullscreen) {
      v.webkitEnterFullscreen(); // iPhone: only the video itself can go fullscreen
    }
  }, []);

  const togglePip = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (document.pictureInPictureElement) void document.exitPictureInPicture().catch(() => {});
    else void v.requestPictureInPicture?.().catch(() => {});
  }, []);

  const stepRate = useCallback(
    (dir: 1 | -1) => {
      const v = video.current;
      if (!v) return;
      const i = SPEEDS.findIndex((s) => Math.abs(s - v.playbackRate) < 0.01);
      const next = SPEEDS[Math.min(SPEEDS.length - 1, Math.max(0, (i < 0 ? 1 : i) + dir))];
      setRate(next);
      showFlash(`${next}×`);
    },
    [setRate, showFlash],
  );

  // ---- keyboard shortcuts (player focused or hovered) ------------------------
  const keyActions = useRef<(e: KeyboardEvent) => boolean>(() => false);
  useEffect(() => {
    keyActions.current = (e: KeyboardEvent) => {
      const v = video.current;
      if (!v) return false;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const onButton = (e.target as Element | null)?.closest?.("button");
      if (e.key === "<") stepRate(-1);
      else if (e.key === ">") stepRate(1);
      else if (e.shiftKey) return false;
      else if ((key === " " && !onButton) || key === "k") {
        showFlash(v.paused ? <PlayIcon className="h-7 w-7" /> : <PauseIcon className="h-7 w-7" />);
        togglePlay();
      } else if (key === "j") {
        seekBy(-10);
        showFlash("−10 s");
      } else if (key === "l") {
        seekBy(10);
        showFlash("+10 s");
      } else if (key === "ArrowLeft") {
        seekBy(-5);
        showFlash("−5 s");
      } else if (key === "ArrowRight") {
        seekBy(5);
        showFlash("+5 s");
      } else if (key === "ArrowUp" || key === "ArrowDown") {
        const next = Math.min(1, Math.max(0, (v.muted ? 0 : v.volume) + (key === "ArrowUp" ? 0.1 : -0.1)));
        setVolume(Math.round(next * 100) / 100);
        if (next > 0) v.muted = false;
        showFlash(`Volume ${Math.round(next * 100)}%`);
      } else if (key === "f") toggleFullscreen();
      else if (key === "c") {
        if (!captionsOk) return false;
        toggleCaptions();
        showFlash(captionsOn ? "Captions off" : "Captions on");
      } else if (key === "m") {
        showFlash(v.muted || v.volume === 0 ? "Sound on" : "Muted");
        toggleMute();
      } else return false;
      return true;
    };
  });

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = wrap.current;
      if (!el) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (t?.closest?.('[role="menu"]')) return; // menus handle their own keys
      const focusedIn = el.contains(document.activeElement);
      const idleFocus = !document.activeElement || document.activeElement === document.body;
      const isFs = document.fullscreenElement === el;
      if (!focusedIn && !isFs && !(hovered.current && idleFocus)) return;
      if (keyActions.current(e)) {
        e.preventDefault();
        e.stopPropagation();
        poke();
      }
    }
    // Capture phase, so the lesson's ← → (previous / next lesson) never fires
    // while the learner is using the player.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [poke]);

  // ---- Media Session (lock screen / headset / notification controls) --------
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", () => void video.current?.play().catch(() => {})],
      ["pause", () => video.current?.pause()],
      ["seekbackward", (d) => seekBy(-(d.seekOffset ?? 10))],
      ["seekforward", (d) => seekBy(d.seekOffset ?? 10)],
      ["seekto", (d) => d.seekTime !== undefined && seekTo(d.seekTime)],
    ];
    for (const [action, handler] of handlers) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        /* action not supported by this browser */
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          ms.setActionHandler(action, null);
        } catch {
          /* ignore */
        }
      }
    };
  }, [seekBy, seekTo]);

  function setMediaMetadata() {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: title ?? "Lesson video",
      artist: courseTitle ?? "WebMagic Informatica",
      album: courseTitle ?? undefined,
    });
  }

  // ---- video element events --------------------------------------------------
  function readBuffered() {
    const v = video.current;
    if (!v) return;
    const out: [number, number][] = [];
    for (let i = 0; i < v.buffered.length; i++) out.push([v.buffered.start(i), v.buffered.end(i)]);
    setBuffered(out);
  }

  function onLoadedMetadata() {
    const v = video.current;
    if (!v) return;
    setDuration(v.duration);
    // Remembered preferences.
    const r = Number(readStore(PREF.rate));
    if (SPEEDS.some((s) => s === r)) v.playbackRate = r;
    const vol = Number(readStore(PREF.volume) ?? "1");
    if (Number.isFinite(vol) && vol >= 0 && vol <= 1) v.volume = vol;
    v.muted = readStore(PREF.muted) === "1";
    if (readStore(PREF.captions) === "off") setCaptionsOn(false);
    setVolumeState(v.volume);
    setMuted(v.muted);
    setRateState(v.playbackRate);
    // Resume where the learner stopped.
    if (!resumed.current && lessonId) {
      resumed.current = true;
      const saved = Number(readStore(resumeKey(lessonId)));
      if (Number.isFinite(saved) && saved >= RESUME_MIN_S && saved < v.duration - RESUME_END_GAP_S) {
        v.currentTime = saved;
        setCurrent(saved);
        setResumeChip(saved);
      }
    }
  }

  // The video can load its metadata before React hydrates and attaches the
  // handlers above (preload="metadata", cached file): catch up once on mount.
  const onMetadataRef = useRef(onLoadedMetadata);
  useEffect(() => {
    onMetadataRef.current = onLoadedMetadata;
  });
  useEffect(() => {
    const v = video.current;
    if (v && v.readyState >= 1) onMetadataRef.current();
  }, []);

  function onTimeUpdate() {
    const v = video.current;
    if (!v) return;
    if (!scrubbing) setCurrent(v.currentTime);
    if (Math.abs(v.currentTime - lastSaved.current) >= SAVE_EVERY_S) savePosition();
  }

  function onEnded() {
    setPlaying(false);
    setEnded(true);
    if (lessonId) writeStore(resumeKey(lessonId), null);
    window.dispatchEvent(new Event(VIDEO_ENDED_EVENT));
  }

  // ---- surface: click/tap/double-tap ----------------------------------------
  function zoneOf(clientX: number): "left" | "mid" | "right" {
    const r = wrap.current?.getBoundingClientRect();
    if (!r) return "mid";
    const x = (clientX - r.left) / r.width;
    return x < 1 / 3 ? "left" : x > 2 / 3 ? "right" : "mid";
  }

  function onSurfacePointerUp(e: React.PointerEvent) {
    if (e.pointerType === "mouse") return; // mouse uses click / double-click
    const now = performance.now();
    const zone = zoneOf(e.clientX);
    const prev = lastTap.current;
    if (started && prev && now - prev.time < DOUBLE_TAP_MS && zone !== "mid" && zone === prev.zone) {
      seekBy(zone === "left" ? -10 : 10);
      flashSeq.current += 1;
      setRipple({ id: flashSeq.current, side: zone });
      setIdle(prev.idleBefore); // undo the first tap's show/hide
      lastTap.current = { ...prev, time: now }; // keep chaining taps
      return;
    }
    lastTap.current = { time: now, zone, idleBefore: idle };
    if (!started) {
      togglePlay();
      return;
    }
    if (shown && playing) {
      window.clearTimeout(hideTimer.current);
      setIdle(true);
    } else poke();
  }

  function onSurfaceClick() {
    if (pointerType.current !== "mouse") return;
    togglePlay();
    poke();
  }

  const currentChapter = chapterAt(chapters, current);
  const volLevel: "mute" | "low" | "high" = muted || volume === 0 ? "mute" : volume < 0.5 ? "low" : "high";
  const timeText = `${formatTime(current)} / ${formatTime(duration)}`;
  const closeMenu = useCallback((refocus: boolean) => {
    setMenu((m) => {
      if (refocus && m) document.getElementById(`${menuId}-${m}-btn`)?.focus();
      return null;
    });
  }, [menuId]);

  return (
    <div
      ref={wrap}
      role="region"
      aria-label={title ? `Video player: ${title}` : "Video player"}
      tabIndex={0}
      data-video-player=""
      className={`${className} group/player relative isolate outline-none [container-type:size] select-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
        fullscreen ? "rounded-none border-0" : ""
      } ${shown ? "" : "cursor-none"}`}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse") poke();
      }}
      onPointerDown={(e) => {
        pointerType.current = e.pointerType;
      }}
      onPointerEnter={() => {
        hovered.current = true;
      }}
      onPointerLeave={(e) => {
        hovered.current = false;
        if (e.pointerType === "mouse" && playing && menu === null) {
          window.clearTimeout(hideTimer.current);
          hideTimer.current = window.setTimeout(() => setIdle(true), 600);
        }
      }}
      onFocusCapture={poke}
      onContextMenu={(e) => e.preventDefault()}
    >
      <video
        ref={video}
        src={src}
        playsInline
        preload="metadata"
        controlsList="nodownload noremoteplayback"
        disablePictureInPicture={false}
        crossOrigin={captionsUrl ? "anonymous" : undefined}
        className="absolute inset-0 h-full w-full object-contain"
        onPlay={() => {
          setPlaying(true);
          setStarted(true);
          setEnded(false);
          setMediaMetadata();
          poke();
        }}
        onPause={() => {
          setPlaying(false);
          setIdle(false);
          savePosition();
        }}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onSeeked={() => setWaiting(false)}
        onLoadedMetadata={onLoadedMetadata}
        onDurationChange={() => video.current && setDuration(video.current.duration)}
        onTimeUpdate={onTimeUpdate}
        onProgress={readBuffered}
        onVolumeChange={() => {
          const v = video.current;
          if (!v) return;
          setVolumeState(v.volume);
          setMuted(v.muted);
          writeStore(PREF.volume, String(v.volume));
          writeStore(PREF.muted, v.muted ? "1" : "0");
        }}
        onRateChange={() => {
          const v = video.current;
          if (!v) return;
          setRateState(v.playbackRate);
          writeStore(PREF.rate, String(v.playbackRate));
        }}
        onEnded={onEnded}
      >
        {captionsUrl && (
          <track ref={trackEl} kind="captions" src={captionsUrl} srcLang="en" label="English" onError={() => setCaptionsOk(false)} />
        )}
      </video>

      {/* Captions overlay */}
      {captionsOk && captionsOn && cue && (
        <div
          data-captions=""
          className={`pointer-events-none absolute inset-x-0 z-[6] flex justify-center px-[6%] transition-[bottom] duration-200 motion-reduce:transition-none ${
            // Phone-sized player: the big centre buttons take the middle while controls show.
            shown ? "bottom-[5.25rem] @max-2xl:hidden" : "bottom-[6%]"
          }`}
        >
          <p className="max-w-full rounded-md bg-black/75 px-[0.6em] py-[0.2em] text-center text-[clamp(13px,2.6cqw,28px)] leading-snug font-medium whitespace-pre-line text-white [box-decoration-break:clone]">
            {cue}
          </p>
        </div>
      )}

      {watermark && <Watermark text={watermark} />}

      {/* Click / tap surface */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-10"
        onPointerUp={onSurfacePointerUp}
        onClick={onSurfaceClick}
        onDoubleClick={() => pointerType.current === "mouse" && toggleFullscreen()}
      />

      {/* Double-tap ripple */}
      {ripple && (
        <div
          key={ripple.id}
          aria-hidden="true"
          className={`wm-player-ripple pointer-events-none absolute inset-y-0 z-[11] flex w-[38%] items-center justify-center bg-white/10 text-white ${
            ripple.side === "left" ? "left-0 rounded-r-[50%]" : "right-0 rounded-l-[50%]"
          }`}
          onAnimationEnd={() => setRipple(null)}
        >
          <span className="flex flex-col items-center gap-1 text-sm font-semibold">
            {ripple.side === "left" ? <Back10Icon className="h-8 w-8" /> : <Forward10Icon className="h-8 w-8" />}
            {ripple.side === "left" ? "−10 s" : "+10 s"}
          </span>
        </div>
      )}

      {/* Centre: big play before the first play, replay at the end, spinner while loading */}
      <div className="pointer-events-none absolute inset-0 z-[12] flex items-center justify-center">
        {!started || ended ? (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={ended ? "Replay" : "Play video"}
            className="pointer-events-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-[0_8px_30px_rgba(0,0,0,0.45)] ring-4 ring-black/20 transition-transform duration-150 outline-none hover:scale-105 focus-visible:ring-white/90 motion-reduce:transition-none @lg:h-20 @lg:w-20"
          >
            {ended ? <ReplayIcon className="h-8 w-8" /> : <PlayIcon className="ml-1 h-8 w-8 @lg:h-9 @lg:w-9" />}
          </button>
        ) : waiting ? (
          <span role="status" aria-label="Loading" className="h-12 w-12 animate-spin rounded-full border-4 border-white/25 border-t-accent motion-reduce:animate-[spin_1.6s_linear_infinite]" />
        ) : (
          shown && (
            // Phone-sized player: big ±10 and play/pause in the middle.
            <div className="pointer-events-auto flex items-center gap-6 @2xl:hidden">
              <CentreButton label="Back 10 seconds" onClick={() => seekBy(-10)}>
                <Back10Icon className="h-7 w-7" />
              </CentreButton>
              <CentreButton label={playing ? "Pause" : "Play"} onClick={togglePlay} big>
                {playing ? <PauseIcon className="h-8 w-8" /> : <PlayIcon className="ml-0.5 h-8 w-8" />}
              </CentreButton>
              <CentreButton label="Forward 10 seconds" onClick={() => seekBy(10)}>
                <Forward10Icon className="h-7 w-7" />
              </CentreButton>
            </div>
          )
        )}
      </div>

      {/* Keyboard action feedback */}
      {flash && (
        <div
          key={flash.id}
          role="status"
          className="wm-player-flash pointer-events-none absolute top-[18%] left-1/2 z-[13] -translate-x-1/2 rounded-full bg-black/70 px-4 py-2 text-sm font-semibold text-white tabular-nums backdrop-blur-sm"
          onAnimationEnd={() => setFlash(null)}
        >
          {flash.label}
        </div>
      )}

      {/* Resume chip */}
      {resumeChip !== null && (
        <div className="absolute top-2 left-2 z-20 flex items-center rounded-full bg-black/70 pl-3.5 text-[13px] text-white shadow-lg ring-1 ring-white/10 backdrop-blur-sm">
          <span>Resumed at {formatTime(resumeChip)}</span>
          <span aria-hidden="true" className="px-1.5 text-white/50">
            ·
          </span>
          <button
            type="button"
            onClick={() => {
              seekTo(0);
              if (lessonId) writeStore(resumeKey(lessonId), null);
            }}
            className="min-h-10 rounded-full pr-3.5 pl-1 font-semibold text-accent outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent"
          >
            Start over
          </button>
        </div>
      )}

      {/* Control bar */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-1.5 pt-12 pb-1 transition-opacity duration-200 motion-reduce:transition-none @2xl:px-3 @2xl:pb-1.5 ${
          shown ? "opacity-100 [&>*]:pointer-events-auto" : "opacity-0"
        }`}
      >
        <div className="px-2">
          <SeekBar
            current={current}
            duration={duration}
            buffered={buffered}
            chapters={chapters}
            onSeek={seekTo}
            onScrubbing={setScrubbing}
          />
        </div>
        <div className="relative flex items-center gap-0.5 text-white @2xl:gap-1">
          <div className="hidden items-center gap-0.5 @2xl:flex @2xl:gap-1">
            <CtrlButton label={playing ? "Pause" : "Play"} shortcut="k" onClick={togglePlay} tip="left">
              {playing ? <PauseIcon className="h-6 w-6" /> : <PlayIcon className="h-6 w-6" />}
            </CtrlButton>
            <CtrlButton label="Back 10 seconds" shortcut="j" onClick={() => seekBy(-10)}>
              <Back10Icon className="h-6 w-6" />
            </CtrlButton>
            <CtrlButton label="Forward 10 seconds" shortcut="l" onClick={() => seekBy(10)}>
              <Forward10Icon className="h-6 w-6" />
            </CtrlButton>
            <div className="group/vol flex items-center">
              <CtrlButton label={volLevel === "mute" ? "Unmute" : "Mute"} shortcut="m" onClick={toggleMute}>
                <VolumeIcon level={volLevel} className="h-6 w-6" />
              </CtrlButton>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                aria-label="Volume"
                aria-valuetext={`${Math.round((muted ? 0 : volume) * 100)}%`}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="h-10 w-0 cursor-pointer opacity-0 accent-accent transition-[width,opacity] duration-200 outline-none group-focus-within/vol:w-20 group-focus-within/vol:opacity-100 group-hover/vol:w-20 group-hover/vol:opacity-100 focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none"
              />
            </div>
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-2 px-2 text-[12.5px] whitespace-nowrap text-white/90 @2xl:text-[13px]">
            <span className="shrink-0 tabular-nums" aria-hidden="true">
              {timeText}
            </span>
            {currentChapter && (
              <>
                <span aria-hidden="true" className="hidden text-white/40 @sm:inline">
                  ·
                </span>
                <span data-current-chapter="" className="hidden min-w-0 truncate font-medium text-white @sm:inline">
                  {currentChapter.title}
                </span>
              </>
            )}
          </div>

          {chapters.length > 0 && (
            <CtrlButton
              id={`${menuId}-chapters-btn`}
              label="Chapters"
              onClick={() => setMenu((m) => (m === "chapters" ? null : "chapters"))}
              expanded={menu === "chapters"}
              controls={`${menuId}-menu`}
            >
              <ChaptersIcon className="h-6 w-6" />
            </CtrlButton>
          )}
          {captionsOk && (
            <CtrlButton
              label={captionsOn ? "Turn captions off" : "Turn captions on"}
              shortcut="c"
              onClick={toggleCaptions}
              pressed={captionsOn}
            >
              <CaptionsIcon on={captionsOn} className="h-6 w-6" />
            </CtrlButton>
          )}
          <CtrlButton
            id={`${menuId}-speed-btn`}
            label={`Playback speed, ${rate}×`}
            shortcut="⇧ < / >"
            onClick={() => setMenu((m) => (m === "speed" ? null : "speed"))}
            expanded={menu === "speed"}
            controls={`${menuId}-menu`}
          >
            <span className="min-w-[2.25rem] text-center text-[13px] font-bold tabular-nums">{rate}×</span>
          </CtrlButton>
          {pipSupported && (
            <CtrlButton label={pip ? "Exit picture-in-picture" : "Picture-in-picture"} onClick={togglePip} pressed={pip}>
              <PipIcon className="h-6 w-6" />
            </CtrlButton>
          )}
          <CtrlButton
            label={fullscreen ? "Exit full screen" : "Full screen"}
            shortcut="f"
            onClick={toggleFullscreen}
            tip="right"
          >
            <FullscreenIcon exit={fullscreen} className="h-6 w-6" />
          </CtrlButton>

          {menu === "speed" && (
            <PlayerMenu
              id={`${menuId}-menu`}
              label="Speed"
              onClose={closeMenu}
              items={SPEEDS.map((s) => ({
                key: String(s),
                label: s === 1 ? "Normal" : `${s}×`,
                hint: s === 1 ? "1×" : undefined,
                checked: Math.abs(rate - s) < 0.01,
                onSelect: () => setRate(s),
              }))}
            />
          )}
          {menu === "chapters" && (
            <PlayerMenu
              id={`${menuId}-menu`}
              label="Chapters"
              onClose={closeMenu}
              items={chapters.map((c) => ({
                key: String(c.start),
                label: c.title,
                hint: formatTime(c.start),
                checked: currentChapter?.start === c.start,
                onSelect: () => seekTo(c.start),
              }))}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function CtrlButton({
  label,
  shortcut,
  onClick,
  children,
  tip = "center",
  id,
  pressed,
  expanded,
  controls,
}: {
  label: string;
  shortcut?: string;
  onClick: () => void;
  children: React.ReactNode;
  tip?: "left" | "center" | "right";
  id?: string;
  pressed?: boolean;
  expanded?: boolean;
  controls?: string;
}) {
  const tipPos = tip === "left" ? "left-0" : tip === "right" ? "right-0" : "left-1/2 -translate-x-1/2";
  return (
    <button
      id={id}
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      aria-haspopup={expanded !== undefined ? "menu" : undefined}
      aria-controls={expanded ? controls : undefined}
      onClick={onClick}
      className="group/btn relative flex h-10 min-w-10 shrink-0 items-center justify-center rounded-lg text-white/90 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-accent aria-expanded:bg-white/15 @2xl:h-11 @2xl:min-w-11"
    >
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-full mb-2 hidden rounded-md bg-black/85 px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity duration-150 group-hover/btn:opacity-100 group-focus-visible/btn:opacity-100 group-aria-expanded/btn:!opacity-0 motion-reduce:transition-none [@media(hover:hover)]:block ${tipPos}`}
      >
        {label}
        {shortcut && <kbd className="ml-1.5 rounded bg-white/15 px-1 font-sans text-[11px] text-white/80">{shortcut}</kbd>}
      </span>
    </button>
  );
}

function CentreButton({ label, onClick, children, big }: { label: string; onClick: () => void; children: React.ReactNode; big?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`flex items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/15 backdrop-blur-sm outline-none hover:bg-black/60 focus-visible:ring-2 focus-visible:ring-accent ${
        big ? "h-16 w-16" : "h-12 w-12"
      }`}
    >
      {children}
    </button>
  );
}
