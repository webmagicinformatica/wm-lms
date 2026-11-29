"use client";

import { useRef, useState, useTransition } from "react";

import { applyCvAction, parseCvAction } from "@/app/student/cv/actions";
import { FileTextIcon, UploadIcon } from "@/components/ui/icons";
import type { CvData, CvResponse } from "@/lib/cv";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-50";
const secondary =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground hover:border-accent disabled:opacity-50";

const ACCEPT = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** Hidden file input + parse call (POST /api/cv/parse). */
export function useCvUpload(onParsed: (parsed: CvData, fileName: string) => void) {
  const ref = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const input = (
    <input
      ref={ref}
      type="file"
      accept={ACCEPT}
      className="hidden"
      aria-hidden
      tabIndex={-1}
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        const fd = new FormData();
        fd.append("file", file);
        setError(null);
        start(async () => {
          const r = await parseCvAction(fd);
          if (r.ok) onParsed(r.data.parsed, r.data.file_name || file.name);
          else setError(r.error);
        });
      }}
    />
  );
  return { input, pick: () => ref.current?.click(), pending, error };
}

/** The big first-run invitation shown while the CV is still empty. */
export function UploadHero({ onPick, pending, error }: { onPick: () => void; pending: boolean; error: string | null }) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-accent/40 bg-gradient-to-br from-accent/15 via-surface to-surface p-5 sm:p-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm">
            <FileTextIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold leading-snug">Start from your current CV</h2>
            <p className="mt-1 text-sm text-muted">
              Upload a PDF or Word file (up to 5 MB). AI fills in every section for you to review, then you polish it here. Or just start typing below.
            </p>
          </div>
        </div>
        <button type="button" className={`${primary} w-full py-3 sm:w-auto sm:self-start`} disabled={pending} onClick={onPick}>
          <UploadIcon className="h-4 w-4" />
          {pending ? "Reading your CV… (about 20 seconds)" : "Upload my CV"}
        </button>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      </div>
    </section>
  );
}

/** What the AI found in an uploaded CV, before it replaces the editor content. */
export function ReviewUpload({
  parsed,
  fileName,
  currentSkills,
  onApplied,
  onCancel,
}: {
  parsed: CvData;
  fileName: string;
  currentSkills: string[];
  onApplied: (r: CvResponse) => void;
  onCancel: () => void;
}) {
  const known = new Set(currentSkills.map((s) => s.toLowerCase()));
  const newSkills = parsed.skills.filter((s) => !known.has(s.toLowerCase()));
  const [picked, setPicked] = useState<string[]>(newSkills);
  const [headline, setHeadline] = useState(Boolean(parsed.headline));
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const stats = [
    [parsed.experience.length, "roles"],
    [parsed.education.length, "education"],
    [parsed.skills.length, "skills"],
    [parsed.certifications.length, "certifications"],
  ] as const;

  return (
    <section aria-labelledby="cv-review-h" className="flex flex-col gap-4 rounded-2xl border border-accent/50 bg-surface p-4 shadow-sm sm:p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Review your upload</p>
        <h2 id="cv-review-h" className="mt-1 text-lg font-semibold">We read {fileName}</h2>
        <dl className="mt-3 grid grid-cols-4 gap-2">
          {stats.map(([n, l]) => (
            <div key={l} className="flex flex-col rounded-xl bg-background px-2 py-2 text-center ring-1 ring-border">
              <dt className="order-2 text-[11px] text-muted">{l}</dt>
              <dd className="text-lg font-bold tabular-nums">{n}</dd>
            </div>
          ))}
        </dl>
      </div>
      {parsed.headline && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={headline} onChange={(e) => setHeadline(e.target.checked)} className="mt-1 accent-[var(--accent)]" />
          <span>
            Update my profile headline to <strong>{parsed.headline}</strong>
          </span>
        </label>
      )}
      {newSkills.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm">Add these skills to my profile (they count half in job matches until a course verifies them):</p>
          <div className="flex flex-wrap gap-1.5">
            {newSkills.map((s) => {
              const on = picked.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked(on ? picked.filter((x) => x !== s) : [...picked, s])}
                  className={`rounded-full border px-3 py-1 text-sm ${on ? "border-accent bg-accent/10 text-accent" : "border-border text-muted line-through"}`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <p className="text-xs text-muted">Using this CV replaces what is in the editor. Your WebMagic certificates, verified skills, template and colour stay.</p>
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          className={primary}
          onClick={() =>
            start(async () => {
              const r = await applyCvAction({ data: parsed, source_file_name: fileName, update_headline: headline, add_skills: picked });
              if (r.ok) onApplied(r.data);
              else setError(r.error);
            })
          }
        >
          {pending ? "Saving…" : "Use this CV"}
        </button>
        <button type="button" className={secondary} onClick={onCancel} disabled={pending}>
          Discard
        </button>
      </div>
    </section>
  );
}
