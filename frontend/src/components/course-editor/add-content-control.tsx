"use client";

import { useState } from "react";

import {
  attachLabAction,
  attachLessonAction,
  attachQuizAction,
  createLabAction,
  createLessonAction,
  createQuizAction,
} from "@/app/instructor/courses/actions";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { SubmitButton } from "@/components/ui/submit-button";
import { CurrentUrlInput } from "@/components/course-editor/current-url-input";
import { PlusIcon } from "@/components/ui/icons";
import { LibraryLab, LibraryLesson, LibraryQuiz } from "@/lib/types";

const primaryBtn = "self-start rounded-md bg-accent px-3 py-1.5 text-accent-foreground hover:bg-accent-hover";

type ContentKind = "LESSON" | "LAB" | "QUIZ";
type Mode = "new" | "existing";

const KIND_LABELS: Record<ContentKind, string> = {
  LESSON: "Lesson",
  LAB: "Lab",
  QUIZ: "Quiz",
};

const fieldClass = "rounded-md border border-border bg-surface px-3 py-2";

/**
 * Single "Add content" entry point per section: asks what kind of content
 * this is (lesson / lab / quiz), then whether to create it fresh here or
 * attach something already in the instructor's content library (reused
 * across other courses/sections) -- instead of separate disconnected
 * add-forms scattered across the editor. Reference docs and external links
 * aren't their own top-level kind here -- they're added as Resources from
 * within each Lesson/Lab/Quiz's own content-library edit page.
 */
export function AddContentControl({
  courseId,
  sectionId,
  libraryLessons,
  libraryLabs,
  libraryQuizzes,
}: {
  courseId: string;
  sectionId: string;
  libraryLessons: LibraryLesson[];
  libraryLabs: LibraryLab[];
  libraryQuizzes: LibraryQuiz[];
}) {
  const [kind, setKind] = useState<ContentKind | null>(null);
  const [mode, setMode] = useState<Mode>("new");
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 self-start rounded-md border border-dashed border-border px-3 py-1.5 text-sm text-muted transition-colors hover:border-accent hover:text-accent"
      >
        <PlusIcon className="h-3.5 w-3.5" /> Add content
      </button>
    );
  }

  if (!kind) {
    return (
      <div className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm">
        <p className="text-muted">What are you adding?</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(KIND_LABELS) as ContentKind[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className="rounded-md border border-border px-3 py-1 hover:bg-background"
            >
              {KIND_LABELS[k]}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="self-start text-xs text-muted underline"
        >
          Cancel
        </button>
      </div>
    );
  }

  const backToPicker = (
    <button
      type="button"
      onClick={() => {
        setKind(null);
        setMode("new");
      }}
      className="text-xs text-muted underline"
    >
      ← Back
    </button>
  );

  const libraryCount =
    kind === "LESSON" ? libraryLessons.length : kind === "QUIZ" ? libraryQuizzes.length : libraryLabs.length;

  const modeToggle = libraryCount > 0 && (
    <div className="flex gap-1 rounded-md border border-border p-0.5 text-xs">
      <button
        type="button"
        onClick={() => setMode("new")}
        className={`rounded px-2 py-1 ${mode === "new" ? "bg-accent text-accent-foreground" : "text-muted hover:bg-background"}`}
      >
        Create new
      </button>
      <button
        type="button"
        onClick={() => setMode("existing")}
        className={`rounded px-2 py-1 ${mode === "existing" ? "bg-accent text-accent-foreground" : "text-muted hover:bg-background"}`}
      >
        Attach existing ({libraryCount})
      </button>
    </div>
  );

  if (mode === "existing") {
    if (kind === "LESSON") {
      return (
        <form
          action={attachLessonAction.bind(null, courseId, sectionId)}
          className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm"
        >
          <CurrentUrlInput />
          <p className="text-muted">Attach an existing lesson from your library</p>
          {modeToggle}
          <select name="lesson_id" required className={fieldClass}>
            {libraryLessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title} ({[l.video_url && "Video", l.body_content && "Text"].filter(Boolean).join(" + ") || "empty"})
              </option>
            ))}
          </select>
          <div className="flex items-center gap-3">
            <SubmitButton className={primaryBtn}>
              Attach
            </SubmitButton>
            {backToPicker}
          </div>
        </form>
      );
    }

    if (kind === "QUIZ") {
      return (
        <form
          action={attachQuizAction.bind(null, courseId, sectionId)}
          className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm"
        >
          <CurrentUrlInput />
          <p className="text-muted">Attach an existing quiz from your library</p>
          {modeToggle}
          <select name="quiz_id" required className={fieldClass}>
            {libraryQuizzes.map((q) => (
              <option key={q.id} value={q.id}>
                {q.title}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-3">
            <SubmitButton className={primaryBtn}>
              Attach
            </SubmitButton>
            {backToPicker}
          </div>
        </form>
      );
    }

    // LAB
    return (
      <form
        action={attachLabAction.bind(null, courseId)}
        className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm"
      >
        <CurrentUrlInput />
        <p className="text-muted">Attach an existing lab/link from your library</p>
        {modeToggle}
        <input type="hidden" name="section_id" value={sectionId} />
        <select name="lab_id" required className={fieldClass}>
          {libraryLabs.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-3">
          <SubmitButton className={primaryBtn}>
            Attach
          </SubmitButton>
          {backToPicker}
        </div>
      </form>
    );
  }

  if (kind === "LESSON") {
    return (
      <LessonForm courseId={courseId} sectionId={sectionId} backToPicker={backToPicker} modeToggle={modeToggle} />
    );
  }

  if (kind === "QUIZ") {
    return (
      <form
        action={createQuizAction.bind(null, courseId, sectionId)}
        className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm"
      >
        <CurrentUrlInput />
        <p className="text-muted">Adding: Quiz</p>
        {modeToggle}
        <input name="title" placeholder="Quiz title" required className={fieldClass} />
        <p className="text-xs text-muted">
          You&apos;ll add MCQ / True-False / Match / Fill-in-the-blank questions on the next page.
        </p>
        <div className="flex items-center gap-3">
          <SubmitButton className={primaryBtn}>
            Create quiz
          </SubmitButton>
          {backToPicker}
        </div>
      </form>
    );
  }

  // kind === "LAB"
  return (
    <form
      action={createLabAction.bind(null, courseId)}
      className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm"
    >
      <CurrentUrlInput />
      <p className="text-muted">Adding: Lab</p>
      {modeToggle}
      <input type="hidden" name="section_id" value={sectionId} />
      <input name="title" placeholder="Lab title" required className={fieldClass} />

      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">Video (optional)</span>
        <input name="video_url" placeholder="YouTube URL" className={fieldClass} />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">Instructions (optional)</span>
        <RichTextEditor name="description" />
      </label>

      <p className="text-xs text-muted">Fill in either or both — a lab can have a video and written instructions together.</p>

      <div className="flex items-center gap-3">
        <SubmitButton className={primaryBtn}>
          Add lab
        </SubmitButton>
        {backToPicker}
      </div>
    </form>
  );
}

function LessonForm({
  courseId,
  sectionId,
  backToPicker,
  modeToggle,
}: {
  courseId: string;
  sectionId: string;
  backToPicker: React.ReactNode;
  modeToggle: React.ReactNode;
}) {
  return (
    <form
      action={createLessonAction.bind(null, courseId, sectionId)}
      className="flex flex-col gap-2 rounded-md border border-border p-3 text-sm"
    >
      <CurrentUrlInput />
      <p className="text-muted">Adding: Lesson</p>
      {modeToggle}
      <input name="title" placeholder="Lesson title" required className={fieldClass} />

      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">Video (optional)</span>
        <input name="video_url" placeholder="YouTube URL" className={fieldClass} />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">Text / notes (optional)</span>
        <RichTextEditor name="body_content" />
      </label>

      <p className="text-xs text-muted">Fill in either or both — a lesson can have a video and written notes together.</p>

      <label className="flex items-center gap-2">
        <input type="checkbox" name="is_preview" /> Free preview
      </label>
      <div className="flex items-center gap-3">
        <SubmitButton className={primaryBtn}>
          Add lesson
        </SubmitButton>
        {backToPicker}
      </div>
    </form>
  );
}
