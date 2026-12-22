"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

import type { PlayerNext } from "@/lib/curriculum";

import {
  Back10Icon,
  CaptionsIcon,
  ChaptersIcon,
  CloseIcon,
  Forward10Icon,
  FullscreenIcon,
  LockSmallIcon,
  NextIcon,
  PauseIcon,
  PipIcon,
  PlayIcon,
  ReplayIcon,
  VolumeIcon,
} from "./icons";
import { PlayerMenu } from "./menu";
import { SeekBar } from "./seek-bar";
import { type Chapter, chapterAt, cueText, formatTime, parseChapters } from "./vtt";

/** Fired on window when the video finishes playing (see video-embed.tsx). */
export const VIDEO_ENDED_EVENT = "wm:video-ended";

export const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;
const HIDE_AFTER_MS = 2500;
const SAVE_EVERY_S = 5;
const RESUME_MIN_S = 5;
const RESUME_END_GAP_S = 10;
const DOUBLE_TAP_MS = 300;
/** The "Up next" card shows in a video's last seconds (only past half way, so a short video isn't covered at once). */
const UP_NEXT_LEAD_S = 15;
/** Going next from the player: the next page's player resumes full screen and starts playing (VP-01). */
const NEXT_HANDOFF_KEY = "wm-player-next";
const NEXT_HANDOFF_MAX_MS = 10_000;
const FS_PROMPT_MS = 8000;

const PREF = {
  rate: "wm-player-rate",
  volume: "wm-player-volume",
  muted: "wm-player-muted",
  captions: "wm-player-captions",
  // Narration language ("en", "hi"), for lessons that have more than one (Phase 9c).
  lang: "wm-player-lang",
};
export const resumeKey = (id: string) => `wm-video-resume:${id}`;

function readStore(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function takeSession(key: string): string | null {
  try {
    const value = window.sessionStorage.getItem(key);
    window.sessionStorage.removeItem(key);
    return value;
  } catch {
    return null;
  }
}
function writeSession(key: string, value: string) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    /* storage blocked: the next video just doesn't resume full screen */
  }
}

const KIND_WORD: Record<PlayerNext["kind"], string> = { lesson: "lesson", lab: "lab", quiz: "quiz" };
const KIND_ACTION: Record<PlayerNext["kind"], string> = { lesson: "Play next", lab: "Open lab", quiz: "Start quiz" };

function writeStore(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* private mode / storage full: preferences just aren't kept */
  }
}

const noop = () => () => {};
const NO_CHAPTERS: Chapter[] = [];
function usePipSupported() {
  return useSyncExternalStore(
    noop,
    () => typeof document !== "undefined" && document.pictureInPictureEnabled === true,
    () => false,
  );
}

/** The URL without its query (a new read SAS only changes the query). */
function bare(url: string | null | undefined): string {
  return (url ?? "").split(/[?#]/)[0];
}

/** True when a signed (SAS) link's expiry (`se=`) has passed. */
function linkExpired(url: string): boolean {
  try {
    const se = new URL(url, window.location.href).searchParams.get("se");
    return se !== null && Date.parse(se) <= Date.now();
  } catch {
    return false;
  }
}

type WebkitVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
  webkitDisplayingFullscreen?: boolean;
};
type WebkitElement = HTMLElement & { webkitRequestFullscreen?: () => void };
type WebkitDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };

/** Another language's version of the same video (Hindi): same scenes, other narration and captions. */
export type VideoLanguage = {
  lang: string;
  label: string;
  src: string;
  captionsUrl?: string | null;
  chaptersUrl?: string | null;
};

type Sources = { src: string; captionsUrl: string | null; chaptersUrl: string | null };

/**
 * Where the same moment is in another language's video: the same chapter, the same share of it (the videos have
 * the same chapters but different lengths). Without matching chapters, the same share of the whole video.
 */
function mapPosition(t: number, from: Chapter[], fromDur: number, to: Chapter[], toDur: number): number {
  if (from.length && from.length === to.length) {
    const i = Math.max(0, from.findIndex((c, k) => t >= c.start && (k === from.length - 1 || t < from[k + 1].start)));
    const a = from[i];
    const aEnd = i < from.length - 1 ? from[i + 1].start : fromDur;
    const b = to[i];
    const bEnd = i < to.length - 1 ? to[i + 1].start : toDur;
    const frac = aEnd > a.start ? (t - a.start) / (aEnd - a.start) : 0;
    return b.start + Math.min(1, Math.max(0, frac)) * Math.max(0, bEnd - b.start);
  }
  return fromDur > 0 && toDur > 0 ? (t / fromDur) * toDur : t;
}

export type VideoPlayerProps = {
  src: string;
  captionsUrl?: string | null;
  chaptersUrl?: string | null;
  /** English is src; these are the other languages (a picker shows when there are any). */
  languages?: VideoLanguage[];
  /** Used to remember where the learner stopped (resume). */
  lessonId?: string | null;
  title?: string | null;
  courseTitle?: string | null;
  /** The next curriculum item ("Next" button, Shift+N, "Up next" card); null on the course's last item. */
  next?: PlayerNext | null;
  className: string;
};

/**
 * The site's own video player for lesson videos in our Blob storage:
 * custom controls, chapters, captions overlay, resume, keyboard shortcuts,
 * phone gestures, picture-in-picture, and Media Session.
 */
export function VideoPlayer(props: VideoPlayerProps) {
  const { lessonId, title, courseTitle, className } = props;
  const nextItem = props.next ?? null;
  const router = useRouter();
  // Each server render signs fresh links, so a router.refresh() (e.g. marking the lesson done) passes new URLs
  // for the same files. Keep the first ones so playback isn't restarted; take new ones only when the file itself
  // changed or while recovering from a failed (e.g. expired) link.
  const fromProps = (): { en: Sources; others: (VideoLanguage & Sources)[] } => ({
    en: { src: props.src, captionsUrl: props.captionsUrl ?? null, chaptersUrl: props.chaptersUrl ?? null },
    others: (props.languages ?? []).map((l) => ({ ...l, captionsUrl: l.captionsUrl ?? null, chaptersUrl: l.chaptersUrl ?? null })),
  });
  const [media, setMedia] = useState(fromProps);
  const [recovering, setRecovering] = useState(false);
  const filesKey = (m: { en: Sources; others: { src: string }[] }) => [m.en.src, ...m.others.map((o) => o.src)].map(bare).join("|");
  const next = fromProps();
  if (filesKey(next) !== filesKey(media) || (recovering && next.en.src !== media.en.src)) {
    setMedia(next);
    setRecovering(false);
  }
  // Narration language: the learner's pick in this player, else their remembered one (read after hydration,
  // localStorage isn't there on the server), else English.
  const [picked, setLang] = useState<string | null>(null);
  const savedLang = useSyncExternalStore(
    noop,
    () => readStore(PREF.lang),
    () => null,
  );
  const lang = picked ?? (savedLang && media.others.some((o) => o.lang === savedLang) ? savedLang : "en");
  const active: Sources & { lang: string; label: string } =
    media.others.find((o) => o.lang === lang) ?? { ...media.en, lang: "en", label: "English" };
  const { src, captionsUrl, chaptersUrl } = active;
  const hasLanguages = media.others.length > 0;
  // With other languages, the file is only set after hydration, once the remembered language is known: otherwise
  // the English file starts loading (and resuming) and is then thrown away.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const posKey = lessonId ? (active.lang === "en" ? resumeKey(lessonId) : `${resumeKey(lessonId)}:${active.lang}`) : null;

  const video = useRef<HTMLVideoElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const trackEl = useRef<HTMLTrackElement>(null);
  const restoreAt = useRef<{ t: number; play: boolean } | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const lastSaved = useRef(0);
  // The resume key (language) the saved place was applied for: each language resumes once.
  const resumedFor = useRef<string | null>(null);
  const pointerType = useRef<string>("mouse");
  const lastTap = useRef<{ time: number; zone: "left" | "mid" | "right"; idleBefore: boolean } | null>(null);
  const flashSeq = useRef(0);
  const menuId = useId();

  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [failure, setFailure] = useState<null | "expired" | "other">(null);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState<[number, number][]>([]);
  const [volume, setVolumeState] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRateState] = useState(1);
  // Off until the learner turns them on (owner, 13 Dec); their choice is remembered.
  const [captionsOn, setCaptionsOn] = useState(false);
  // The captions file that failed to load, if any (captions then hide for that file only).
  const [failedCaptions, setFailedCaptions] = useState<string | null>(null);
  const captionsOk = Boolean(captionsUrl) && failedCaptions !== captionsUrl;
  const [cue, setCue] = useState("");
  // Chapters with the file they came from, so another language's video never shows the old ones.
  const [chaptersOf, setChaptersOf] = useState<{ url: string; list: Chapter[] } | null>(null);
  const chapters: Chapter[] = chaptersOf && chaptersOf.url === chaptersUrl ? chaptersOf.list : NO_CHAPTERS;
  const [fullscreen, setFullscreen] = useState(false);
  const [pip, setPip] = useState(false);
  const [idle, setIdle] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [menu, setMenu] = useState<null | "speed" | "chapters" | "language">(null);
  const [resumeChip, setResumeChip] = useState<number | null>(null);
  const [flash, setFlash] = useState<{ id: number; label: React.ReactNode } | null>(null);
  const [ripple, setRipple] = useState<{ id: number; side: "left" | "right" } | null>(null);
  // "Up next" closed by the learner: near the end, or on the end screen (each closes it for that moment only).
  const [upNextClosed, setUpNextClosed] = useState<null | "near" | "end">(null);
  // Arrived from the previous video's Next in full screen, but the browser wouldn't re-enter it on its own.
  const [fsPrompt, setFsPrompt] = useState(false);
  // Arrived from the previous video's Next: start playing once the file is ready.
  const autoplayPending = useRef(false);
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
  const savePosition = useCallback((el?: HTMLVideoElement | null) => {
    const v = el ?? video.current;
    if (!v || !posKey || !Number.isFinite(v.duration) || v.duration <= 0) return;
    const t = v.currentTime;
    lastSaved.current = t;
    if (t < RESUME_MIN_S || t > v.duration - RESUME_END_GAP_S) writeStore(posKey, null);
    else writeStore(posKey, String(Math.floor(t)));
  }, [posKey]);

  useEffect(() => {
    // Held here: on unmount video.current is already null.
    const el = video.current;
    const onHide = () => savePosition(el);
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
      .then((text) => setChaptersOf({ url: chaptersUrl, list: parseChapters(text) }))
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
  }, [captionsOn, captionsUrl]);

  // ---- fullscreen + picture-in-picture state -------------------------------
  useEffect(() => {
    const d = document as WebkitDocument;
    const v = video.current;
    const onFs = () => setFullscreen((d.fullscreenElement ?? d.webkitFullscreenElement ?? null) === wrap.current);
    const onIosEnter = () => {
      setFullscreen(true);
      const track = trackEl.current?.track;
      if (track && readStore(PREF.captions) === "on") track.mode = "showing"; // native captions in iOS fullscreen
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

  // ---- narration language -------------------------------------------------------
  // Switch narration and captions, keeping the place: same chapter, same share of it. The menu only records the
  // request; the work (reading the video, fetching the other chapters) happens in this effect.
  const [switchReq, setSwitchReq] = useState<{ to: string; n: number } | null>(null);
  useEffect(() => {
    if (!switchReq) return;
    const to = switchReq.to;
    const target = to === "en" ? { ...media.en, label: "English" } : media.others.find((o) => o.lang === to);
    if (!target) return;
    let cancelled = false;
    writeStore(PREF.lang, to);
    const v = video.current;
    if (!v || !started || !Number.isFinite(v.duration) || v.duration <= 0) {
      restoreAt.current = null; // not started yet: that language's own saved place, if any
      queueMicrotask(() => !cancelled && setLang(to));
      return () => {
        cancelled = true;
      };
    }
    const t = v.currentTime;
    const fromDur = v.duration;
    const play = !v.paused && !v.ended;
    savePosition(v);
    const from = chapters;
    (async () => {
      let toChapters: Chapter[] = [];
      if (target.chaptersUrl) {
        try {
          const r = await fetch(target.chaptersUrl, { credentials: "omit" });
          if (r.ok) toChapters = parseChapters(await r.text());
        } catch {
          /* no chapters: the same share of the video instead */
        }
      }
      if (cancelled) return;
      const toDur = toChapters.length ? toChapters[toChapters.length - 1].end : 0;
      // Without the other video's length, a negative share: mapped once its metadata is in (onLoadedMetadata).
      restoreAt.current = { t: toDur > 0 ? mapPosition(t, from, fromDur, toChapters, toDur) : -t / fromDur, play };
      setLang(to);
      showFlash(target.label);
    })();
    return () => {
      cancelled = true;
    };
    // Only a new request starts a switch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [switchReq]);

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

  // ---- next item (VP-01) ---------------------------------------------------------
  const hasNext = nextItem !== null;
  const nextHref = nextItem?.href ?? null;
  const nextLocked = nextItem?.locked ?? false;
  function goNext() {
    if (!nextItem) return;
    const d = document as WebkitDocument;
    const inFullscreen = wrap.current !== null && (d.fullscreenElement ?? d.webkitFullscreenElement ?? null) === wrap.current;
    // A locked item opens the "Enrollment required" page, which has no video to put back in full screen.
    writeSession(NEXT_HANDOFF_KEY, JSON.stringify({ href: nextItem.href, at: Date.now(), fullscreen: inFullscreen && !nextItem.locked }));
    savePosition();
    router.push(nextItem.href);
  }
  const goNextRef = useRef(goNext);
  useEffect(() => {
    goNextRef.current = goNext;
  });

  const nearEnd = duration > 0 && current >= duration / 2 && duration - current <= UP_NEXT_LEAD_S;
  const upNext =
    hasNext && !failure && menu === null && (ended ? upNextClosed !== "end" : nearEnd && started && upNextClosed === null);
  // For screen readers: not tied to menus, so opening one doesn't announce it again.
  const announceUpNext = hasNext && !failure && (ended || (nearEnd && started));
  // Prefetched once the learner is likely to go next, so the page change is quick (and full screen comes back in time,
  // while the click still counts as a user action).
  const wantNext = hasNext && !nextLocked && (fullscreen || upNext);
  useEffect(() => {
    // A full prefetch (as <Link prefetch>): the default stops at the nearest loading.tsx for these dynamic pages.
    if (wantNext && nextHref) router.prefetch(nextHref, { kind: "full" } as unknown as Parameters<typeof router.prefetch>[1]);
  }, [wantNext, nextHref, router]);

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

  // ---- keyboard shortcuts (player focused, or fullscreen) ---------------------
  const keyActions = useRef<(e: KeyboardEvent) => boolean>(() => false);
  useEffect(() => {
    keyActions.current = (e: KeyboardEvent) => {
      const v = video.current;
      if (!v) return false;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      // Seeking needs a known duration (not before metadata, not after an error).
      if (["j", "l", "ArrowLeft", "ArrowRight"].includes(key) && !(Number.isFinite(v.duration) && v.duration > 0)) return false;
      const onButton = (e.target as Element | null)?.closest?.("button");
      if (e.key === "<") stepRate(-1);
      else if (e.key === ">") stepRate(1);
      else if (e.shiftKey && key === "n") {
        if (!nextItem) return false;
        if (!e.repeat) goNext();
      } else if (e.shiftKey) return false;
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
      // Only while the player has focus: hovering must not take ← → (lesson navigation), Space or M from the page.
      const focusedIn = el.contains(document.activeElement);
      const isFs = document.fullscreenElement === el;
      if (!focusedIn && !isFs) return;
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
      // Lock screen, Control Center, headset: "next track" opens the next item. Only once the video has ended: on
      // iPhone a next-track button replaces the lock screen's ±10 s buttons, which matter while it plays.
      ...(hasNext && ended ? [["nexttrack", () => goNextRef.current()] as [MediaSessionAction, MediaSessionActionHandler]] : []),
    ];
    for (const [action, handler] of handlers) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        /* action not supported by this browser */
      }
    }
    return () => {
      ms.metadata = null;
      for (const [action] of handlers) {
        try {
          ms.setActionHandler(action, null);
        } catch {
          /* ignore */
        }
      }
    };
  }, [seekBy, seekTo, hasNext, ended]);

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
    if (readStore(PREF.captions) === "on") setCaptionsOn(true);
    setVolumeState(v.volume);
    setMuted(v.muted);
    setRateState(v.playbackRate);
    // Back where the learner was after a link was renewed (see reload()).
    if (restoreAt.current) {
      const { play } = restoreAt.current;
      // A negative value is a share of the video (a language switch without chapters to map by).
      const t = restoreAt.current.t < 0 ? -restoreAt.current.t * v.duration : restoreAt.current.t;
      restoreAt.current = null;
      resumedFor.current = posKey;
      if (t > 0 && t < v.duration) {
        v.currentTime = t;
        setCurrent(t);
      }
      if (play || autoplayPending.current) void v.play().catch(() => {});
      autoplayPending.current = false;
      return;
    }
    // Resume where the learner stopped.
    if (posKey && resumedFor.current !== posKey) {
      resumedFor.current = posKey;
      const saved = Number(readStore(posKey));
      if (Number.isFinite(saved) && saved >= RESUME_MIN_S && saved < v.duration - RESUME_END_GAP_S) {
        v.currentTime = saved;
        setCurrent(saved);
        setResumeChip(saved);
      }
    }
    if (autoplayPending.current) {
      autoplayPending.current = false;
      // Allowed after the click or key press that brought the learner here; otherwise the big Play button stays.
      void v.play().catch(() => {});
    }
  }

  function onTimeUpdate() {
    const v = video.current;
    if (!v) return;
    if (!scrubbing) setCurrent(v.currentTime);
    if (Math.abs(v.currentTime - lastSaved.current) >= SAVE_EVERY_S) savePosition();
  }

  function onVideoError() {
    const v = video.current;
    if (!v?.error) return;
    setWaiting(false);
    setPlaying(false);
    setFailure(linkExpired(v.currentSrc || src) ? "expired" : "other");
  }

  // The video can load its metadata before React hydrates and attaches the
  // handlers above (preload="metadata", cached file): catch up once on mount.
  // The same for a load error (an expired link fails fast).
  const onMetadataRef = useRef(onLoadedMetadata);
  const onErrorRef = useRef(onVideoError);
  useEffect(() => {
    onMetadataRef.current = onLoadedMetadata;
    onErrorRef.current = onVideoError;
  });
  // Arrived here from the previous video's Next (VP-01): play, and go back to full screen if the learner was in it.
  // Browsers allow full screen only shortly after a click or key press (Chrome, Edge, Firefox: 5 s), and the page
  // change replaced the old player, which ended its full screen. If the browser refuses, offer a button.
  useEffect(() => {
    const raw = takeSession(NEXT_HANDOFF_KEY);
    if (!raw) return;
    let handoff: { href?: string; at?: number; fullscreen?: boolean } | null = null;
    try {
      handoff = JSON.parse(raw);
    } catch {
      return;
    }
    const samePath = (a: string, b: string) => {
      try {
        return decodeURI(a) === decodeURI(b);
      } catch {
        return a === b;
      }
    };
    if (!handoff?.href || !samePath(handoff.href, window.location.pathname) || Date.now() - (handoff.at ?? 0) > NEXT_HANDOFF_MAX_MS) return;
    autoplayPending.current = true;
    // Keyboard learners carry on (Space, K, Shift+N) without clicking the new player first.
    wrap.current?.focus({ preventScroll: true });
    if (!handoff.fullscreen) return;
    const el = wrap.current as WebkitElement | null;
    if (el?.requestFullscreen) el.requestFullscreen().catch(() => setFsPrompt(true));
    else setFsPrompt(true); // Safari's prefixed call gives no answer; iPhone can't (Apple's player needs a tap)
  }, []);
  useEffect(() => {
    if (!fsPrompt) return;
    if (fullscreen) {
      queueMicrotask(() => setFsPrompt(false));
      return;
    }
    const id = window.setTimeout(() => setFsPrompt(false), FS_PROMPT_MS);
    return () => window.clearTimeout(id);
  }, [fsPrompt, fullscreen]);

  useEffect(() => {
    const v = video.current;
    if (v?.error) onErrorRef.current();
    else if (v && v.readyState >= 1) onMetadataRef.current();
  }, []);

  /** Gets fresh signed links (router.refresh()) and picks up where the learner was. */
  function reload() {
    const v = video.current;
    const saved = posKey ? Number(readStore(posKey)) : NaN;
    const at = v && v.currentTime > 0 ? v.currentTime : Number.isFinite(saved) ? saved : 0;
    // A language switch in progress keeps its mapped place.
    restoreAt.current ??= { t: at, play: started };
    setFailure(null);
    setRecovering(true);
    router.refresh();
    // A file that failed for another reason (not an expired link) keeps its URL: just try it again.
    if (failure === "other") v?.load();
  }

  function onEnded() {
    setPlaying(false);
    setEnded(true);
    if (posKey) writeStore(posKey, null);
    window.dispatchEvent(new Event(VIDEO_ENDED_EVENT));
    // iPhone full screen is Apple's own player, where no site button can show: leave it at the end so the
    // "Up next" card and the Next button are right there.
    const v = video.current as WebkitVideo | null;
    if (nextItem && v?.webkitDisplayingFullscreen) v.webkitExitFullscreen?.();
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
  const nextLabel = nextItem
    ? `Next ${KIND_WORD[nextItem.kind]}: ${nextItem.title}${nextItem.locked ? " (locked: enroll to unlock)" : ""}`
    : "";
  const nextTip = nextItem ? `Next ${KIND_WORD[nextItem.kind]}${nextItem.locked ? " (locked)" : ""}` : "";
  const nextGlyph = (size: string) => (
    <span className="relative inline-flex">
      <NextIcon className={size} />
      {nextLocked && <LockSmallIcon className="absolute -right-1.5 -bottom-1 h-3.5 w-3.5 rounded-sm bg-black/70 p-px" />}
    </span>
  );
  const closeMenu = useCallback((refocus: boolean) => {
    setMenu((m) => {
      if (refocus && m) document.getElementById(`${menuId}-${m}-btn`)?.focus();
      return null;
    });
  }, [menuId, setMenu]);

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
      onPointerLeave={(e) => {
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
        src={hasLanguages && !hydrated ? undefined : src}
        playsInline
        preload="metadata"
        controlsList="nodownload noremoteplayback"
        disablePictureInPicture={false}
        crossOrigin={captionsUrl ? "anonymous" : undefined}
        className="absolute inset-0 h-full w-full object-contain"
        onPlay={() => {
          if (ended) setUpNextClosed(null); // replaying: the card may show again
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
        onError={onVideoError}
      >
        {captionsUrl && (
          <track
            key={captionsUrl}
            ref={trackEl}
            kind="captions"
            src={captionsUrl}
            srcLang={active.lang}
            label={active.label}
            onError={() => setFailedCaptions(captionsUrl)}
          />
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
        {failure ? null : !started || ended ? (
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

      {/* Playback error: an expired link (pages left open > 6 h) or a file that won't load */}
      {failure && (
        <div
          role="alert"
          data-video-error={failure}
          className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-black/80 px-6 text-center text-white backdrop-blur-sm"
        >
          <p className="max-w-sm text-[15px] font-semibold @lg:text-base">
            {failure === "expired" ? "This video link has expired." : "This video couldn't be loaded."}
          </p>
          <p className="max-w-sm text-[13px] text-white/75">
            {failure === "expired"
              ? "Links to lesson videos last a few hours. Reload to keep watching from where you were."
              : "Check your connection and try again."}
          </p>
          <button
            type="button"
            onClick={reload}
            className="mt-1 inline-flex min-h-10 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-accent-foreground outline-none hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-white"
          >
            <ReplayIcon className="h-4 w-4" />
            {failure === "expired" ? "Reload" : "Try again"}
          </button>
        </div>
      )}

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

      {/* Top left: back to full screen after Next (when the browser wouldn't do it on its own), resume chip */}
      {(fsPrompt || resumeChip !== null) && (
      <div className="absolute top-2 left-2 z-20 flex flex-col items-start gap-2">
      {fsPrompt && (
        <button
          type="button"
          data-fs-prompt=""
          onClick={() => {
            setFsPrompt(false);
            toggleFullscreen();
            // Safari also refused to start the video without a tap: this tap does both.
            void video.current?.play().catch(() => {});
          }}
          className="inline-flex min-h-10 items-center gap-2 rounded-full bg-accent px-3.5 text-[13px] font-semibold text-accent-foreground shadow-lg outline-none hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-white"
        >
          <FullscreenIcon exit={false} className="h-4 w-4" />
          Continue in full screen
        </button>
      )}
      {resumeChip !== null && (
        <div className="flex items-center rounded-full bg-black/70 pl-3.5 text-[13px] text-white shadow-lg ring-1 ring-white/10 backdrop-blur-sm">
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
      </div>
      )}

      {/* Up next: the last seconds and the end screen (VP-01) */}
      {upNext && nextItem && (
        <div
          role="group"
          aria-label="Up next"
          data-up-next=""
          className="absolute top-1 right-1 z-[21] flex max-w-[min(24rem,calc(100%-0.5rem))] items-center gap-2 rounded-xl bg-black/75 py-1 pr-1 pl-3 @lg:top-2 @lg:right-2 @lg:max-w-[min(24rem,calc(100%-1rem))] @lg:py-1.5 @lg:pr-1.5 text-white shadow-lg ring-1 ring-white/10 backdrop-blur-sm @2xl:top-3 @2xl:right-3 @2xl:gap-3 @2xl:py-2 @2xl:pl-4"
        >
          <div className="min-w-0 flex-1">
            <p className="text-[11px] leading-4 font-semibold tracking-wide text-white/65 uppercase">
              Up next{nextItem.kind !== "lesson" ? ` · ${KIND_WORD[nextItem.kind]}` : ""}
            </p>
            <p className="truncate text-[13px] leading-5 font-semibold @2xl:text-sm">{nextItem.title}</p>
          </div>
          <button
            type="button"
            onClick={goNext}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-accent px-3.5 text-[13px] @lg:min-h-10 font-semibold text-accent-foreground outline-none hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-white"
          >
            {nextItem.locked ? <LockSmallIcon className="h-4 w-4" /> : <NextIcon className="h-4 w-4" />}
            {nextItem.locked ? "Enroll to unlock" : KIND_ACTION[nextItem.kind]}
          </button>
          <button
            type="button"
            aria-label="Close Up next"
            onClick={() => {
              setUpNextClosed(ended ? "end" : "near");
              // The button disappears: keep focus in the player so ← → and Space keep working on the video.
              wrap.current?.focus({ preventScroll: true });
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/70 @lg:h-10 @lg:w-10 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-accent"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      )}
      <span role="status" className="sr-only">
        {announceUpNext && nextItem ? `Up next: ${nextItem.title}` : ""}
      </span>

      {/* Phone-sized player: Next sits top right while the controls show (the bar has no room) */}
      {nextItem && !upNext && !failure && (
        <button
          type="button"
          aria-label={nextLabel}
          data-next-pill=""
          data-shown={shown ? "" : undefined}
          onClick={goNext}
          className={`absolute top-2 right-2 z-20 inline-flex transition-opacity duration-200 motion-reduce:transition-none ${
            shown ? "opacity-100" : "pointer-events-none opacity-0"
          }  min-h-10 items-center gap-1.5 rounded-full bg-black/55 pr-3 pl-3.5 text-[13px] font-semibold text-white ring-1 ring-white/15 backdrop-blur-sm outline-none hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-accent @2xl:hidden`}
        >
          Next
          {nextGlyph("h-4 w-4")}
        </button>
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
            {nextItem && (
              <CtrlButton label={nextLabel} tipText={nextTip} shortcut="⇧ N" onClick={goNext} dataAttr="next">
                {nextGlyph("h-6 w-6")}
              </CtrlButton>
            )}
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
          {hasLanguages && (
            <CtrlButton
              id={`${menuId}-language-btn`}
              label={`Language, ${active.label}`}
              onClick={() => setMenu((m) => (m === "language" ? null : "language"))}
              expanded={menu === "language"}
              controls={`${menuId}-menu`}
            >
              <span lang={active.lang} className="min-w-[2.25rem] text-center text-[13px] font-bold">{active.lang === "en" ? "EN" : active.lang === "hi" ? "हि" : active.lang.toUpperCase()}</span>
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
          {menu === "language" && (
            <PlayerMenu
              id={`${menuId}-menu`}
              label="Language"
              onClose={closeMenu}
              items={[{ lang: "en", label: "English" }, ...media.others].map((o) => ({
                key: o.lang,
                label: o.label,
                lang: o.lang,
                hint: o.lang === "en" ? undefined : "Voice and captions",
                checked: active.lang === o.lang,
                onSelect: () => {
                  if (o.lang !== active.lang) setSwitchReq((r) => ({ to: o.lang, n: (r?.n ?? 0) + 1 }));
                },
              }))}
            />
          )}
          {menu === "chapters" && (
            <PlayerMenu
              id={`${menuId}-menu`}
              label="Chapters"
              onClose={closeMenu}
              items={chapters.map((c, i) => ({
                key: `${i}-${c.start}`,
                label: c.title,
                hint: formatTime(c.start),
                checked: currentChapter === c,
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
  tipText,
  dataAttr,
}: {
  label: string;
  /** Shorter tooltip than the accessible label (e.g. without a long lesson title). */
  tipText?: string;
  dataAttr?: string;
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
      data-ctrl={dataAttr}
      onClick={onClick}
      className="group/btn relative flex h-10 min-w-10 shrink-0 items-center justify-center rounded-lg text-white/90 outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-accent aria-expanded:bg-white/15 @2xl:h-11 @2xl:min-w-11"
    >
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-full mb-2 hidden rounded-md bg-black/85 px-2 py-1 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity duration-150 group-hover/btn:opacity-100 group-focus-visible/btn:opacity-100 group-aria-expanded/btn:!opacity-0 motion-reduce:transition-none [@media(hover:hover)]:block ${tipPos}`}
      >
        {tipText ?? label}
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
