"use client";

import { useSyncExternalStore } from "react";

/** Course content collapsed to the slim numbered rail (desktop). */
export const COLLAPSED_KEY = "lesson-sidebar-collapsed";
/** Theatre mode: course content shown as the rail and the video allowed to grow. */
export const THEATRE_KEY = "lesson-theatre-mode";
/** The study bar's "course content" button: toggles the sidebar on desktop
 * and the course content panel on phones. */
export const CURRICULUM_TOGGLE_EVENT = "lesson-curriculum-toggle";

const CHANGE_EVENT = "lesson-layout-pref-change";

// Viewer preferences live in localStorage (per viewer, remembered across
// lessons, labs and quizzes); the server and first paint assume "off".
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readFlag(key: string) {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function writeFlag(key: string, value: boolean) {
  try {
    window.localStorage.setItem(key, value ? "1" : "0");
  } catch {
    /* storage unavailable: the choice just won't stick */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useFlag(key: string) {
  return useSyncExternalStore(subscribe, () => readFlag(key), () => false);
}

/** Expand the course content again (also leaves theatre mode). */
export function expandCurriculum() {
  if (readFlag(THEATRE_KEY)) writeFlag(THEATRE_KEY, false);
  writeFlag(COLLAPSED_KEY, false);
}

export function collapseCurriculum() {
  writeFlag(COLLAPSED_KEY, true);
}
