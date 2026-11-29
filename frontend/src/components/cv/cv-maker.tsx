"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";

import { CvDocument } from "@/components/cv/cv-document";
import {
  applyCvAction,
  improveTextAction,
  parseCvAction,
  saveCvAction,
  tailorCvAction,
} from "@/app/student/cv/actions";
import { THEMES, type CvData, type CvResponse, type CvTheme } from "@/lib/cv";
import { CheckCircleIcon, DownloadIcon, PlusIcon, SparkleIcon, TrashIcon, UploadIcon } from "@/components/ui/icons";

const input =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none";
const label = "flex flex-col gap-1 text-xs font-medium text-muted";
const card = "rounded-2xl border border-border bg-surface p-4 sm:p-5";
const btn =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground hover:border-accent disabled:opacity-50";
const primary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-50";

const blank = {
  links: { label: "", url: "" },
  experience: { title: "", company: "", location: "", start: "", end: "", bullets: [] as string[] },
  education: { degree: "", school: "", start: "", end: "", details: "" },
  certifications: { name: "", issuer: "", date: "", url: "" },
  projects: { name: "", description: "", url: "" },
};
type ListKey = keyof typeof blank;

function ImproveButton({ text, kind, onDone }: { text: string; kind: string; onDone: (t: string) => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={pending || text.trim().length < 3}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await improveTextAction(text, kind);
            if (r.ok) onDone(r.data);
            else setError(r.error);
          })
        }
        className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover disabled:opacity-50"
      >
        <SparkleIcon className="h-3.5 w-3.5" />
        {pending ? "Improving…" : "Improve with AI"}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}

function Preview({ cv, theme }: { cv: CvData; theme: CvTheme }) {
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.5);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setZoom(Math.min(1, entry.contentRect.width / 794)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="w-full overflow-hidden rounded-lg border border-border bg-white shadow-sm">
      <div style={{ zoom }}>
        <CvDocument cv={cv} theme={theme} />
      </div>
    </div>
  );
}

function ReviewUpload({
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

  return (
    <div className={`${card} flex flex-col gap-4 border-accent/50`}>
      <div>
        <h2 className="text-lg font-semibold">Review what we found in {fileName}</h2>
        <p className="mt-1 text-sm text-muted">
          {parsed.full_name || "Your CV"}: {parsed.experience.length} job{parsed.experience.length === 1 ? "" : "s"},{" "}
          {parsed.education.length} education entr{parsed.education.length === 1 ? "y" : "ies"}, {parsed.skills.length} skills,{" "}
          {parsed.certifications.length} certification{parsed.certifications.length === 1 ? "" : "s"}. You can edit everything afterwards.
        </p>
      </div>
      {parsed.headline && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={headline} onChange={(e) => setHeadline(e.target.checked)} className="mt-1" />
          <span>
            Update my profile headline to <strong>{parsed.headline}</strong>
          </span>
        </label>
      )}
      {newSkills.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-sm">Add these skills to my profile (they count half in job matches until a course verifies them):</p>
          <div className="flex flex-wrap gap-2">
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
      <p className="text-xs text-muted">Using this CV replaces the one in the editor. Your WebMagic certificates and verified skills stay on it.</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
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
          {pending ? "Saving…" : "Use this CV and update my profile"}
        </button>
        <button type="button" className={btn} onClick={onCancel} disabled={pending}>
          Discard
        </button>
      </div>
    </div>
  );
}

export function CvMaker({ initial, jobSlug }: { initial: CvResponse; jobSlug: string | null }) {
  const [cv, setCv] = useState<CvData>(initial.data);
  const [theme, setTheme] = useState<CvTheme>(initial.theme);
  const [auto, setAuto] = useState(initial.auto);
  const [dirty, setDirty] = useState(!initial.saved);
  const [status, setStatus] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [uploading, startUpload] = useTransition();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [review, setReview] = useState<{ parsed: CvData; fileName: string } | null>(null);
  const [tailoring, startTailor] = useTransition();
  const [tailored, setTailored] = useState<{ cv: CvData; notes: string[]; job: string } | null>(null);
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const shown = tailored?.cv ?? cv;

  function update(patch: Partial<CvData>) {
    setCv((c) => ({ ...c, ...patch }));
    setDirty(true);
    setStatus(null);
  }
  function updateRow<K extends ListKey>(key: K, i: number, patch: Partial<CvData[K][number]>) {
    setCv((c) => ({ ...c, [key]: (c[key] as object[]).map((row, j) => (j === i ? { ...row, ...patch } : row)) }));
    setDirty(true);
  }
  function addRow(key: ListKey) {
    setCv((c) => ({ ...c, [key]: [...(c[key] as object[]), { ...blank[key] }] }));
    setDirty(true);
  }
  function removeRow(key: ListKey, i: number) {
    setCv((c) => ({ ...c, [key]: (c[key] as object[]).filter((_, j) => j !== i) }));
    setDirty(true);
  }

  function save(data = cv, t = theme) {
    startSave(async () => {
      const r = await saveCvAction(data, t);
      if (r.ok) {
        setCv(r.data.data);
        setAuto(r.data.auto);
        setDirty(false);
        setStatus("Saved");
      } else setStatus(r.error);
    });
  }

  useEffect(() => {
    if (!printing) return;
    const prevTitle = document.title;
    document.title = `${(shown.full_name || "My").trim()} CV`;
    const done = () => {
      document.title = prevTitle;
      setPrinting(false);
    };
    window.addEventListener("afterprint", done, { once: true });
    const id = requestAnimationFrame(() => window.print());
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("afterprint", done);
      document.title = prevTitle;
    };
  }, [printing, shown.full_name]);

  return (
    <div className="flex flex-col gap-5">
      {printing &&
        createPortal(
          <div id="cv-print-root">
            <style>{`@page { size: A4; margin: 0 } @media print { body > *:not(#cv-print-root) { display: none !important } #cv-print-root { display: block !important } html, body { background: #fff !important } } @media screen { #cv-print-root { display: none } }`}</style>
            <CvDocument cv={shown} theme={theme} />
          </div>,
          document.body,
        )}

      {/* Upload */}
      {review ? (
        <ReviewUpload
          parsed={review.parsed}
          fileName={review.fileName}
          currentSkills={cv.skills}
          onCancel={() => setReview(null)}
          onApplied={(r) => {
            setCv(r.data);
            setAuto(r.auto);
            setDirty(false);
            setReview(null);
            setTailored(null);
            setStatus("CV imported and profile updated");
          }}
        />
      ) : (
        <div className={`${card} flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`}>
          <div>
            <h2 className="font-semibold">Upload your current CV</h2>
            <p className="text-sm text-muted">
              PDF or Word (.docx), up to 5 MB. AI reads it, you review it, then it fills the editor and updates your profile.
              {initial.source_file_name && <> Last upload: {initial.source_file_name}.</>}
            </p>
            {uploadError && <p className="mt-1 text-sm text-red-600">{uploadError}</p>}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const fd = new FormData();
              fd.append("file", file);
              setUploadError(null);
              startUpload(async () => {
                const r = await parseCvAction(fd);
                if (r.ok) setReview({ parsed: r.data.parsed, fileName: r.data.file_name || file.name });
                else setUploadError(r.error);
              });
            }}
          />
          <button type="button" className={`${primary} shrink-0`} disabled={uploading} onClick={() => fileRef.current?.click()}>
            <UploadIcon className="h-4 w-4" />
            {uploading ? "Reading your CV…" : "Upload CV"}
          </button>
        </div>
      )}

      {/* Tailor to a job */}
      {jobSlug && (
        <div className={`${card} flex flex-col gap-3`}>
          {tailored ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Tailored for {tailored.job}</h2>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={primary}
                    onClick={() => {
                      setCv(tailored.cv);
                      setTailored(null);
                      setDirty(true);
                      setStatus("Tailored version moved into the editor. Save to keep it.");
                    }}
                  >
                    Edit this version
                  </button>
                  <button type="button" className={btn} onClick={() => setTailored(null)}>
                    Back to my CV
                  </button>
                </div>
              </div>
              <p className="text-sm text-muted">The preview shows the tailored version; Download PDF downloads it. Your saved CV is unchanged.</p>
              {tailored.notes.length > 0 && (
                <ul className="list-disc pl-5 text-sm">
                  {tailored.notes.map((n) => <li key={n}>{n}</li>)}
                </ul>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold">Tailor your CV to this job</h2>
                <p className="text-sm text-muted">AI rewrites your headline, summary and bullets for the role and orders skills by what it asks for. Nothing is invented.</p>
                {tailorError && <p className="mt-1 text-sm text-red-600">{tailorError}</p>}
              </div>
              <button
                type="button"
                className={`${primary} shrink-0`}
                disabled={tailoring}
                onClick={() =>
                  startTailor(async () => {
                    setTailorError(null);
                    const r = await tailorCvAction(jobSlug);
                    if (r.ok) setTailored({ cv: r.data.cv, notes: r.data.notes, job: `${r.data.job_title} at ${r.data.company_name}` });
                    else setTailorError(r.error);
                  })
                }
              >
                <SparkleIcon className="h-4 w-4" />
                {tailoring ? "Tailoring…" : "Tailor my CV"}
              </button>
            </div>
          )}
          <Link href={`/jobs/${jobSlug}/readiness`} className="text-sm text-accent underline">
            Back to job readiness
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Editor */}
        <div className="flex min-w-0 flex-col gap-4">
          <section className={`${card} grid grid-cols-1 gap-3 sm:grid-cols-2`}>
            <h2 className="font-semibold sm:col-span-2">Basics</h2>
            {(
              [
                ["full_name", "Full name"],
                ["headline", "Headline (e.g. DevOps Engineer)"],
                ["email", "Email"],
                ["phone", "Phone"],
                ["location", "Location"],
              ] as const
            ).map(([k, l]) => (
              <label key={k} className={label}>
                {l}
                <input className={input} value={cv[k]} onChange={(e) => update({ [k]: e.target.value })} />
              </label>
            ))}
          </section>

          <section className={`${card} flex flex-col gap-3`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">Summary</h2>
              <ImproveButton text={cv.summary} kind="summary" onDone={(t) => update({ summary: t })} />
            </div>
            <textarea className={`${input} min-h-24`} value={cv.summary} onChange={(e) => update({ summary: e.target.value })} placeholder="2-3 lines on who you are and what you do best." />
          </section>

          <section className={`${card} flex flex-col gap-3`}>
            <h2 className="font-semibold">Skills</h2>
            <textarea
              className={`${input} min-h-16`}
              value={cv.skills.join(", ")}
              onChange={(e) => update({ skills: e.target.value.split(",").map((s) => s.trimStart()) })}
              onBlur={() => update({ skills: cv.skills.map((s) => s.trim()).filter(Boolean) })}
              placeholder="Comma separated, e.g. Docker, Kubernetes, AWS"
            />
            {auto.verified_skills.length > 0 && (
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <CheckCircleIcon className="h-3.5 w-3.5 text-emerald-600" /> Verified on WebMagic:
                {auto.verified_skills.map((s) => {
                  const has = cv.skills.some((x) => x.toLowerCase() === s.toLowerCase());
                  return has ? (
                    <span key={s} className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-400">{s}</span>
                  ) : (
                    <button key={s} type="button" onClick={() => update({ skills: [...cv.skills, s] })} className="rounded-full border border-dashed border-border px-2 py-0.5 hover:border-accent">
                      + {s}
                    </button>
                  );
                })}
              </p>
            )}
          </section>

          <section className={`${card} flex flex-col gap-4`}>
            <h2 className="font-semibold">Experience</h2>
            {cv.experience.map((e, i) => (
              <div key={i} className="flex flex-col gap-2 rounded-xl border border-border p-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className={label}>Job title<input className={input} value={e.title} onChange={(ev) => updateRow("experience", i, { title: ev.target.value })} /></label>
                  <label className={label}>Company<input className={input} value={e.company} onChange={(ev) => updateRow("experience", i, { company: ev.target.value })} /></label>
                  <label className={label}>Start<input className={input} value={e.start} placeholder="Jan 2022" onChange={(ev) => updateRow("experience", i, { start: ev.target.value })} /></label>
                  <label className={label}>End<input className={input} value={e.end} placeholder="Present" onChange={(ev) => updateRow("experience", i, { end: ev.target.value })} /></label>
                  <label className={`${label} sm:col-span-2`}>Location<input className={input} value={e.location} onChange={(ev) => updateRow("experience", i, { location: ev.target.value })} /></label>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted">What you did (one point per line)</span>
                  <ImproveButton
                    text={e.bullets.join("\n")}
                    kind="experience bullets"
                    onDone={(t) => updateRow("experience", i, { bullets: t.split("\n").map((b) => b.replace(/^[-•*]\s*/, "").trim()).filter(Boolean) })}
                  />
                </div>
                <textarea
                  className={`${input} min-h-28`}
                  value={e.bullets.join("\n")}
                  onChange={(ev) => updateRow("experience", i, { bullets: ev.target.value.split("\n") })}
                />
                <button type="button" onClick={() => removeRow("experience", i)} className="inline-flex items-center gap-1 self-start text-xs text-red-600">
                  <TrashIcon className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            ))}
            <button type="button" className={`${btn} self-start`} onClick={() => addRow("experience")}>
              <PlusIcon className="h-4 w-4" /> Add experience
            </button>
          </section>

          <section className={`${card} flex flex-col gap-4`}>
            <h2 className="font-semibold">Projects</h2>
            {cv.projects.map((p, i) => (
              <div key={i} className="flex flex-col gap-2 rounded-xl border border-border p-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className={label}>Name<input className={input} value={p.name} onChange={(ev) => updateRow("projects", i, { name: ev.target.value })} /></label>
                  <label className={label}>Link<input className={input} value={p.url} placeholder="github.com/you/project" onChange={(ev) => updateRow("projects", i, { url: ev.target.value })} /></label>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted">Description</span>
                  <ImproveButton text={p.description} kind="project description" onDone={(t) => updateRow("projects", i, { description: t })} />
                </div>
                <textarea className={`${input} min-h-16`} value={p.description} onChange={(ev) => updateRow("projects", i, { description: ev.target.value })} />
                <button type="button" onClick={() => removeRow("projects", i)} className="inline-flex items-center gap-1 self-start text-xs text-red-600">
                  <TrashIcon className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            ))}
            <button type="button" className={`${btn} self-start`} onClick={() => addRow("projects")}>
              <PlusIcon className="h-4 w-4" /> Add project
            </button>
          </section>

          <section className={`${card} flex flex-col gap-4`}>
            <h2 className="font-semibold">Education</h2>
            {cv.education.map((e, i) => (
              <div key={i} className="grid grid-cols-1 gap-2 rounded-xl border border-border p-3 sm:grid-cols-2">
                <label className={label}>Degree<input className={input} value={e.degree} onChange={(ev) => updateRow("education", i, { degree: ev.target.value })} /></label>
                <label className={label}>School<input className={input} value={e.school} onChange={(ev) => updateRow("education", i, { school: ev.target.value })} /></label>
                <label className={label}>Start<input className={input} value={e.start} onChange={(ev) => updateRow("education", i, { start: ev.target.value })} /></label>
                <label className={label}>End<input className={input} value={e.end} onChange={(ev) => updateRow("education", i, { end: ev.target.value })} /></label>
                <label className={`${label} sm:col-span-2`}>Details<input className={input} value={e.details} placeholder="Grade, focus, honours" onChange={(ev) => updateRow("education", i, { details: ev.target.value })} /></label>
                <button type="button" onClick={() => removeRow("education", i)} className="inline-flex items-center gap-1 self-start text-xs text-red-600">
                  <TrashIcon className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            ))}
            <button type="button" className={`${btn} self-start`} onClick={() => addRow("education")}>
              <PlusIcon className="h-4 w-4" /> Add education
            </button>
          </section>

          <section className={`${card} flex flex-col gap-4`}>
            <h2 className="font-semibold">Certifications</h2>
            {cv.certifications.map((c, i) => (
              <div key={i} className="grid grid-cols-1 gap-2 rounded-xl border border-border p-3 sm:grid-cols-2">
                <label className={label}>Name<input className={input} value={c.name} onChange={(ev) => updateRow("certifications", i, { name: ev.target.value })} /></label>
                <label className={label}>Issuer<input className={input} value={c.issuer} onChange={(ev) => updateRow("certifications", i, { issuer: ev.target.value })} /></label>
                <label className={label}>Date<input className={input} value={c.date} onChange={(ev) => updateRow("certifications", i, { date: ev.target.value })} /></label>
                <label className={label}>Verify link<input className={input} value={c.url} onChange={(ev) => updateRow("certifications", i, { url: ev.target.value })} /></label>
                <button type="button" onClick={() => removeRow("certifications", i)} className="inline-flex items-center gap-1 self-start text-xs text-red-600">
                  <TrashIcon className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            ))}
            <button type="button" className={`${btn} self-start`} onClick={() => addRow("certifications")}>
              <PlusIcon className="h-4 w-4" /> Add certification
            </button>
          </section>

          <section className={`${card} flex flex-col gap-4`}>
            <h2 className="font-semibold">Links</h2>
            {cv.links.map((l, i) => (
              <div key={i} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <label className={`${label} sm:w-36`}>Label<input className={input} value={l.label} placeholder="GitHub" onChange={(ev) => updateRow("links", i, { label: ev.target.value })} /></label>
                <label className={`${label} flex-1`}>URL<input className={input} value={l.url} onChange={(ev) => updateRow("links", i, { url: ev.target.value })} /></label>
                <button type="button" aria-label="Remove link" onClick={() => removeRow("links", i)} className="self-start p-2 text-red-600 sm:self-auto">
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button type="button" className={`${btn} self-start`} onClick={() => addRow("links")}>
              <PlusIcon className="h-4 w-4" /> Add link
            </button>
          </section>
        </div>

        {/* Preview */}
        <div className="flex min-w-0 flex-col gap-3 xl:sticky xl:top-4 xl:self-start">
          <div className={`${card} flex flex-col gap-3`}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  title={t.note}
                  aria-pressed={theme === t.id}
                  onClick={() => {
                    setTheme(t.id);
                    setDirty(true);
                  }}
                  className={`rounded-lg border px-2 py-2 text-left text-sm ${theme === t.id ? "border-accent bg-accent/10 font-semibold text-accent" : "border-border hover:border-accent"}`}
                >
                  {t.name}
                  <span className="block text-[11px] font-normal text-muted">{t.note}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={primary} disabled={saving || !dirty} onClick={() => save()}>
                {saving ? "Saving…" : "Save CV"}
              </button>
              <button type="button" className={btn} onClick={() => setPrinting(true)}>
                <DownloadIcon className="h-4 w-4" /> Download PDF
              </button>
              <span className="text-xs text-muted" role="status">
                {status ?? (dirty ? "Unsaved changes" : "All changes saved")}
              </span>
            </div>
            <p className="text-xs text-muted">Download opens your browser&apos;s print dialog: choose &quot;Save as PDF&quot;.</p>
          </div>
          <Preview cv={shown} theme={theme} />
        </div>
      </div>
    </div>
  );
}
