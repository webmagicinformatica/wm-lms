"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  atsCheckAction,
  coverLetterAction,
  saveCoverLetterAction,
  setApplicationAction,
  startInterviewAction,
} from "@/app/student/applications/actions";
import { APP_STATUS, TONE_LABELS, type ApplyKit as Kit, type AppStatus, type AtsResult } from "@/lib/career-tools";

function scoreTone(n: number) {
  if (n >= 75) return "text-emerald-700 dark:text-emerald-400";
  if (n >= 50) return "text-amber-700 dark:text-amber-300";
  return "text-red-700 dark:text-red-400";
}

function Chips({ items, tone }: { items: string[]; tone: string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((k) => (
        <span key={k} className={`rounded-full px-2 py-0.5 text-xs font-medium ${tone}`}>{k}</span>
      ))}
    </div>
  );
}

export function AtsPanel({ slug, hasCv, initial }: { slug: string; hasCv: boolean; initial: AtsResult | null }) {
  const router = useRouter();
  const [ats, setAts] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setBusy(true);
    setError("");
    const r = await atsCheckAction(slug);
    setBusy(false);
    if (r.ok) {
      setAts(r.data.ats);
      // Re-render server components (e.g. the readiness sidebar's ATS summary) with the new result.
      router.refresh();
    } else setError(r.error);
  }

  if (!hasCv) {
    return (
      <p className="text-sm text-muted">
        Create your CV first and we&apos;ll check it against this job the way an applicant tracking system does.{" "}
        <Link href="/student/cv" className="font-semibold text-accent hover:text-accent-hover">Open the CV Builder →</Link>
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {!ats ? (
        <p className="text-sm text-muted">
          See how your CV scores for this job: matching and missing keywords, formatting problems recruiters&apos; systems trip over,
          and the exact edits to make.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-baseline gap-1">
              <span className={`text-4xl font-bold tabular-nums ${scoreTone(ats.score)}`}>{ats.score}</span>
              <span className="text-sm text-muted">/100 ATS score</span>
            </div>
            {ats.verdict && <p className="text-sm text-foreground sm:ml-4">{ats.verdict}</p>}
          </div>
          {ats.matched_keywords.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className="text-sm font-medium">Keywords your CV already shows</p>
              <Chips items={ats.matched_keywords} tone="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" />
            </div>
          )}
          {ats.missing_keywords.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className="text-sm font-medium">Missing keywords (add them if you have the skill)</p>
              <Chips items={ats.missing_keywords} tone="bg-red-500/10 text-red-700 dark:text-red-400" />
            </div>
          )}
          {ats.suggestions.length > 0 && (
            <div>
              <p className="text-sm font-medium">What to change</p>
              <ul className="mt-1 list-disc pl-5 text-sm">{ats.suggestions.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          )}
          {ats.formatting_issues.length > 0 && (
            <div>
              <p className="text-sm font-medium">Formatting and content checks</p>
              <ul className="mt-1 list-disc pl-5 text-sm text-muted">{ats.formatting_issues.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          )}
        </>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={run}
          disabled={busy}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-60"
        >
          {busy ? "Checking…" : ats ? "Check again" : "Check my CV for this job"}
        </button>
        {ats && (
          <Link href={`/student/cv?job=${slug}`} className="text-sm font-semibold text-accent hover:text-accent-hover">
            Fix it: tailor my CV to this job →
          </Link>
        )}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}

export function CoverLetterPanel({ slug, hasCv, kit }: { slug: string; hasCv: boolean; kit: Kit }) {
  const [text, setText] = useState(kit.cover_letter ?? "");
  const [saved, setSaved] = useState(kit.cover_letter ?? "");
  const [tone, setTone] = useState(kit.cover_tone ?? "professional");
  const [busy, setBusy] = useState<"" | "write" | "save">("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function write() {
    setBusy("write");
    setNote(null);
    const r = await coverLetterAction(slug, tone);
    setBusy("");
    if (!r.ok) return setNote({ ok: false, text: r.error });
    setText(r.data.cover_letter);
    setSaved(r.data.cover_letter);
  }

  async function save() {
    setBusy("save");
    const r = await saveCoverLetterAction(slug, text);
    setBusy("");
    if (r.ok) setSaved(text);
    setNote(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.error });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setNote({ ok: true, text: "Copied to clipboard." });
    } catch {
      setNote({ ok: false, text: "Couldn't copy: select the text and copy it instead." });
    }
  }

  if (!hasCv) {
    return <p className="text-sm text-muted">Your cover letter is written from your CV, so create your CV first.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div>
          <label htmlFor="cover-tone" className="text-sm font-medium">Tone</label>
          <select
            id="cover-tone"
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            className="mt-1 block min-h-10 rounded-lg border border-border bg-background px-3 text-sm"
          >
            {kit.tones.map((t) => <option key={t} value={t}>{TONE_LABELS[t] ?? t}</option>)}
          </select>
        </div>
        <button
          type="button"
          onClick={write}
          disabled={busy !== ""}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-60"
        >
          {busy === "write" ? "Writing…" : text ? "Write a new version" : "Write my cover letter"}
        </button>
      </div>
      {text && (
        <>
          <label htmlFor="cover-text" className="sr-only">Cover letter</label>
          <textarea
            id="cover-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={14}
            className="w-full rounded-lg border border-border bg-background p-3 text-base leading-relaxed sm:text-sm"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={copy} className="rounded-lg border border-border px-3 py-2 text-sm hover:border-accent/60">
              Copy
            </button>
            <button
              type="button"
              onClick={save}
              disabled={busy !== "" || text === saved}
              className="rounded-lg border border-border px-3 py-2 text-sm hover:border-accent/60 disabled:opacity-50"
            >
              {busy === "save" ? "Saving…" : "Save my edits"}
            </button>
            <p className="text-xs text-muted">Check every fact before you send it.</p>
          </div>
        </>
      )}
      {note && <p role={note.ok ? "status" : "alert"} className={`text-sm ${note.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600"}`}>{note.text}</p>}
    </div>
  );
}

export function TrackApplication({
  jobId,
  initial,
  layout = "inline",
}: {
  jobId: string;
  initial: AppStatus | null;
  /** stacked: label above a full-width select, for narrow sidebars. */
  layout?: "inline" | "stacked";
}) {
  const [status, setStatus] = useState<AppStatus | "">(initial ?? "");
  const [msg, setMsg] = useState("");
  const stacked = layout === "stacked";
  return (
    <div className={stacked ? "flex flex-col gap-2" : "flex flex-wrap items-center gap-2"}>
      <div className={stacked ? "flex items-center justify-between gap-2" : "contents"}>
        <label htmlFor="track-status" className="text-sm font-semibold">Track this application</label>
        {stacked && (
          <Link href="/student/applications" className="text-xs font-medium text-accent hover:text-accent-hover">
            My applications →
          </Link>
        )}
      </div>
      <select
        id="track-status"
        value={status}
        onChange={async (e) => {
          const next = e.target.value as AppStatus;
          setStatus(next);
          const r = await setApplicationAction(jobId, next);
          setMsg(r.ok ? "Saved to your tracker." : r.error);
        }}
        className={`min-h-10 rounded-lg border border-border bg-background px-3 text-sm ${stacked ? "w-full" : ""}`}
      >
        <option value="" disabled>Not tracked</option>
        {APP_STATUS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>
      {!stacked && <Link href="/student/applications" className="text-sm text-accent hover:text-accent-hover">My applications →</Link>}
      {msg && <span role="status" className="text-xs text-muted">{msg}</span>}
    </div>
  );
}

const START_BUTTON =
  "rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-60";

export function StartInterviewButton({
  slug,
  label = "Start a mock interview for this job",
  className = START_BUTTON,
  icon,
  block = false,
}: {
  slug?: string;
  label?: string;
  /** Replaces the default accent button classes. */
  className?: string;
  icon?: React.ReactNode;
  /** Stretch the button to the container's width. */
  block?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className={`flex flex-col gap-1 ${block ? "items-stretch" : "items-start"}`}>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          const r = await startInterviewAction({ job_slug: slug });
          if (r.ok) router.push(`/student/interviews/${r.data.id}`);
          else {
            setBusy(false);
            setError(r.error);
          }
        }}
        className={className}
      >
        {icon}
        {busy ? "Preparing questions…" : label}
      </button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
