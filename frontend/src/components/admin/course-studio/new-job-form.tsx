"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { createJobAction } from "@/app/admin/course-studio/actions";
import { SparkleIcon } from "@/components/ui/icons";
import { LEVELS, type JobLevel } from "@/lib/course-studio";

import { BTN_PRIMARY, INPUT } from "./ui";

export type CourseOption = { id: string; title: string; status: string };

/** New course → Start with AI: the topic and a few knobs; the AI drafts an outline next. */
export function NewJobForm({ enabled, courses }: { enabled: boolean; courses: CourseOption[] | null }) {
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState("");
  const [level, setLevel] = useState<JobLevel>("beginner");
  const [lessons, setLessons] = useState(12);
  const [minutes, setMinutes] = useState(8);
  const [notes, setNotes] = useState("");
  const [courseId, setCourseId] = useState("");
  // Lessons are added empty and filled one by one, so only drafts can take them.
  const drafts = (courses ?? []).filter((c) => c.status === "DRAFT");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await createJobAction({
      topic: topic.trim(),
      ...(audience.trim() ? { audience: audience.trim() } : {}),
      level,
      target_lessons: lessons,
      target_minutes: minutes,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(courseId ? { course_id: courseId } : {}),
    });
    if (!r.ok) {
      setBusy(false);
      setError(r.error);
      return;
    }
    router.push(`/instructor/courses/new/ai/${r.data.id}`);
  }

  return (
    <form
      id="new"
      onSubmit={submit}
      className="flex scroll-mt-20 flex-col gap-4 rounded-xl border border-accent/40 bg-surface p-4 shadow-sm sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/15">
          <SparkleIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Describe the course</h2>
          <p className="text-sm text-muted">
            The AI drafts an outline of sections, lessons and labs in about a minute (a few rupees). You edit and approve it before
            anything else is written.
          </p>
        </div>
      </div>

      {!enabled && (
        <p role="status" className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">
          The studio is switched off.{" "}
          <Link href="/admin/course-studio/settings" className="font-medium underline">
            Turn it on in Studio settings
          </Link>{" "}
          to start a course.
        </p>
      )}

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Topic</span>
        <input
          className={INPUT}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          required
          minLength={3}
          maxLength={200}
          placeholder="e.g. Kubernetes for developers who already know Docker"
        />
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Who it&apos;s for</span>
          <input
            className={INPUT}
            value={audience}
            onChange={(e) => setAudience(e.target.value)}
            maxLength={500}
            placeholder="e.g. Freshers aiming for DevOps roles"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Level</span>
          <select className={INPUT} value={level} onChange={(e) => setLevel(e.target.value as JobLevel)}>
            {LEVELS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Number of lessons</span>
          <input
            className={INPUT}
            type="number"
            inputMode="numeric"
            min={3}
            max={60}
            value={lessons}
            onChange={(e) => setLessons(Number(e.target.value))}
            required
          />
          <span className="text-xs text-muted">3 to 60, labs included.</span>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Minutes per lesson</span>
          <input
            className={INPUT}
            type="number"
            inputMode="numeric"
            min={3}
            max={20}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            required
          />
          <span className="text-xs text-muted">Video length, 3 to 20. About 145 spoken words a minute.</span>
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Notes for the AI (optional)</span>
        <textarea
          className={`${INPUT} min-h-24`}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={2000}
          placeholder="Tools to use, topics to include or skip, a certification to line up with…"
        />
      </label>

      {drafts.length > 0 && (
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Add to an existing course (optional)</span>
          <select className={INPUT} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
            <option value="">No, create a new draft course</option>
            {drafts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <span className="text-xs text-muted">
            Draft courses only. The approved outline&apos;s lessons go into that course instead of a new draft course.
          </span>
        </label>
      )}

      {error && (
        <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <button type="submit" disabled={busy || !enabled || topic.trim().length < 3} className={`${BTN_PRIMARY} sm:w-fit`}>
          <SparkleIcon className="h-4 w-4" />
          {busy ? "Starting…" : "Draft the outline"}
        </button>
        <span className="text-xs text-muted">Nothing is published. The course stays a draft until you publish it.</span>
      </div>
    </form>
  );
}
