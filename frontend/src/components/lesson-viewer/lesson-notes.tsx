"use client";

import { useEffect, useId, useRef, useState } from "react";

import { saveLessonNoteAction } from "@/app/courses/[slug]/lessons/[lessonId]/actions";
import { LESSON_NOTE_MAX_CHARS } from "@/lib/types";

type Status = "idle" | "dirty" | "saving" | "saved" | "error";

const SAVE_DELAY_MS = 800;

/** Personal, private notes for one lesson (the Notes tab), saved
 * automatically a moment after typing stops (and when the field loses focus
 * or the page is left). Mount with key={lessonId}. */
export function LessonNotes({
  lessonId,
  courseId,
  initialBody,
}: {
  lessonId: string;
  courseId: string;
  initialBody: string;
}) {
  const fieldId = useId();
  const [body, setBody] = useState(initialBody);
  const [status, setStatus] = useState<Status>("idle");
  const savedBody = useRef(initialBody);
  const latest = useRef(initialBody);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function save() {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const text = latest.current;
    if (text === savedBody.current) return;
    setStatus("saving");
    try {
      await saveLessonNoteAction(lessonId, courseId, text);
      savedBody.current = text;
      setStatus(latest.current === text ? "saved" : "dirty");
    } catch {
      setStatus("error");
    }
  }

  // Flush a pending edit when leaving the lesson.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => () => void saveRef.current(), []);

  function onChange(next: string) {
    setBody(next);
    latest.current = next;
    setStatus("dirty");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), SAVE_DELAY_MS);
  }

  const statusText =
    status === "saving"
      ? "Saving…"
      : status === "saved"
        ? "Saved"
        : status === "error"
          ? "Couldn't save. Check your connection and keep typing to retry."
          : status === "dirty"
            ? "Unsaved changes"
            : "";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-[13px] font-semibold text-foreground">
        My notes for this lesson{" "}
        <span className="font-normal text-muted">· saved automatically, private to you</span>
      </label>
      <textarea
        id={fieldId}
        value={body}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => void save()}
        maxLength={LESSON_NOTE_MAX_CHARS}
        rows={6}
        placeholder="Key points, commands to remember, questions to ask…"
        className="min-h-36 w-full resize-y rounded-[10px] border border-border bg-surface p-3 text-sm leading-relaxed text-foreground placeholder:text-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      />
      <div className="flex items-center justify-between gap-2 text-xs">
        <p aria-live="polite" className={status === "error" ? "text-danger" : status === "saved" ? "text-success" : "text-muted"}>
          {statusText}
        </p>
        <span className="shrink-0 text-muted">
          {body.length.toLocaleString("en-US")} / {LESSON_NOTE_MAX_CHARS.toLocaleString("en-US")}
        </span>
      </div>
    </div>
  );
}
