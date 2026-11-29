"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";

import { saveCvAction, tailorCvAction } from "@/app/student/cv/actions";
import { CvDocument, PRINT_MARGINS } from "@/components/cv/cv-document";
import { AccentPicker, TemplateDialog } from "@/components/cv/cv-design";
import { CvEditor, SECTIONS, sectionCount, sectionDomId } from "@/components/cv/cv-editor";
import { CvPreview } from "@/components/cv/cv-preview";
import { CvStrength } from "@/components/cv/cv-strength";
import { ReviewUpload, UploadHero, useCvUpload } from "@/components/cv/cv-upload";
import {
  CheckCircleIcon,
  ChevronRightIcon,
  DownloadIcon,
  EyeIcon,
  LayersIcon,
  PencilIcon,
  SparkleIcon,
  UploadIcon,
} from "@/components/ui/icons";
import {
  accentFor,
  cvChecks,
  looksEmpty,
  themeInfo,
  type CvData,
  type CvResponse,
  type CvSectionId,
  type CvTheme,
} from "@/lib/cv";

const btn =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition hover:border-accent disabled:opacity-50";
const primary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground shadow-sm transition hover:bg-accent-hover disabled:opacity-50";

const AUTOSAVE_MS = 1200;

const PRINT_CSS = `@page { size: A4; margin: ${PRINT_MARGINS.top}mm 0 ${PRINT_MARGINS.bottom}mm }
@page :first { margin-top: 0 }
@media print {
  body > *:not(#cv-print-root) { display: none !important }
  #cv-print-root { display: block !important }
  html, body { background: #fff !important; margin: 0 !important }
}
@media screen { #cv-print-root { display: none } }`;

function initialOpen(cv: CvData): Record<CvSectionId, boolean> {
  const empty = looksEmpty(cv);
  return {
    personal: true,
    summary: true,
    skills: true,
    experience: true,
    projects: empty,
    education: empty,
    certifications: false,
    links: false,
  };
}

function SaveStatus({ state, onRetry }: { state: "saved" | "saving" | "dirty" | "new" | "error"; onRetry: () => void }) {
  const text = { saved: "All changes saved", saving: "Saving…", dirty: "Unsaved changes", new: "Not saved yet", error: "Couldn't save" }[state];
  return (
    <span role="status" className="inline-flex items-center gap-1.5 text-xs text-muted">
      {state === "saved" ? (
        <CheckCircleIcon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <span
          aria-hidden
          className={`h-2 w-2 rounded-full ${
            state === "saving" ? "animate-pulse bg-accent" : state === "error" ? "bg-danger" : "bg-amber-500"
          }`}
        />
      )}
      {text}
      {state === "error" && (
        <button type="button" onClick={onRetry} className="font-semibold text-accent hover:text-accent-hover">
          Retry
        </button>
      )}
    </span>
  );
}

export function CvMaker({ initial, jobSlug }: { initial: CvResponse; jobSlug: string | null }) {
  const [cv, setCv] = useState<CvData>(initial.data);
  const [theme, setTheme] = useState<CvTheme>(initial.theme);
  const [auto, setAuto] = useState(initial.auto);
  const [sourceFile, setSourceFile] = useState(initial.source_file_name);

  // Autosave: every edit bumps `version`; a debounced save marks it saved.
  const [version, setVersion] = useState(0);
  const [savedVersion, setSavedVersion] = useState(initial.saved ? 0 : -1);
  const [saving, setSaving] = useState(0);
  const [saveError, setSaveError] = useState(false);

  const [open, setOpen] = useState(() => initialOpen(initial.data));
  const [active, setActive] = useState<CvSectionId>("personal");
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [review, setReview] = useState<{ parsed: CvData; fileName: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tailoring, startTailor] = useTransition();
  const [tailored, setTailored] = useState<{ cv: CvData; notes: string[]; job: string } | null>(null);
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  const upload = useCvUpload((parsed, fileName) => {
    setReview({ parsed, fileName });
    setView("edit");
    setOpen(initialOpen(parsed));
    scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
  });

  const accent = accentFor(cv, theme);
  const shown = useMemo(() => (tailored ? { ...tailored.cv, style: cv.style } : cv), [tailored, cv]);
  const checks = useMemo(() => cvChecks(cv), [cv]);
  const empty = looksEmpty(cv);

  const edit = useCallback((patch: Partial<CvData>) => {
    setCv((c) => ({ ...c, ...patch }));
    setVersion((v) => v + 1);
    setNotice(null);
  }, []);

  const save = useCallback(
    async (data: CvData, t: CvTheme, v: number) => {
      setSaving((n) => n + 1);
      let r: Awaited<ReturnType<typeof saveCvAction>> | null = null;
      try {
        r = await saveCvAction(data, t);
      } catch {
        // Offline or the request failed: shown as "Couldn't save" with Retry.
      } finally {
        setSaving((n) => n - 1);
      }
      if (r?.ok) {
        // Keep the editor's own text (normalise() trims while you type); take the platform extras.
        setAuto(r.data.auto);
        setSavedVersion((s) => Math.max(s, v));
        setSaveError(false);
      } else setSaveError(true);
    },
    [],
  );

  useEffect(() => {
    if (version === 0 || version <= savedVersion) return;
    const id = window.setTimeout(() => void save(cv, theme, version), AUTOSAVE_MS);
    return () => window.clearTimeout(id);
  }, [version, savedVersion, cv, theme, save]);

  // Flush unsaved edits when the tab is hidden or the builder unmounts (in-app navigation
  // skips beforeunload). The server action still completes after unmount.
  const latest = useRef({ cv, theme, version, savedVersion });
  useEffect(() => {
    latest.current = { cv, theme, version, savedVersion };
  });
  useEffect(() => {
    const flush = () => {
      const l = latest.current;
      if (document.visibilityState === "hidden" && l.version > 0 && l.version > l.savedVersion) void save(l.cv, l.theme, l.version);
    };
    document.addEventListener("visibilitychange", flush);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      const l = latest.current;
      if (l.version > 0 && l.version > l.savedVersion) void saveCvAction(l.cv, l.theme).catch(() => {});
    };
  }, [save]);

  const dirty = version > savedVersion;
  useEffect(() => {
    if (!dirty || version === 0) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, version]);

  const status = saveError ? "error" : saving ? "saving" : savedVersion === -1 && version === 0 ? "new" : dirty ? "dirty" : "saved";

  // Print-to-PDF with the chosen template.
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

  // Section navigator highlight: the first section near the top of the editor.
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    const els = SECTIONS.map((s) => document.getElementById(sectionDomId(s.id))).filter((e): e is HTMLElement => Boolean(e));
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id.replace("cv-section-", "") as CvSectionId);
      },
      { root: wide ? root : null, rootMargin: wide ? "0px 0px -70% 0px" : "-130px 0px -60% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [view, review]);

  const jump = (id: CvSectionId) => {
    setOpen((o) => ({ ...o, [id]: true }));
    setView("edit");
    setActive(id);
    // Scroll only the editor column on desktop (scrollIntoView would also move the page); the page on phones.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = document.getElementById(sectionDomId(id));
        const sc = scroller.current;
        if (!el || !sc) return;
        const top = el.getBoundingClientRect().top;
        if (getComputedStyle(sc).overflowY === "auto") {
          sc.scrollTo({ top: sc.scrollTop + top - sc.getBoundingClientRect().top - 4, behavior: "smooth" });
        } else {
          window.scrollTo({ top: window.scrollY + top - 132, behavior: "smooth" });
        }
      }),
    );
  };

  const allOpen = SECTIONS.every((s) => open[s.id]);
  const setAll = (value: boolean) =>
    setOpen(Object.fromEntries(SECTIONS.map((s) => [s.id, value])) as Record<CvSectionId, boolean>);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {printing &&
        createPortal(
          <div id="cv-print-root">
            <style>{PRINT_CSS}</style>
            <CvDocument cv={shown} theme={theme} />
          </div>,
          document.body,
        )}
      {upload.input}
      <TemplateDialog
        open={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        cv={cv}
        theme={theme}
        accent={accent}
        onTheme={(t) => {
          setTheme(t);
          setVersion((v) => v + 1);
        }}
        onAccent={(hex) => edit({ style: { accent: hex } })}
      />

      {/* Title + actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">CV Builder</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <SaveStatus state={status} onRetry={() => void save(cv, theme, version)} />
            {sourceFile && <span className="truncate text-xs text-muted">Imported from {sourceFile}</span>}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button type="button" className={btn} disabled={upload.pending} onClick={upload.pick}>
            <UploadIcon className="h-4 w-4" />
            <span>{upload.pending ? "Reading…" : <><span className="sm:hidden">Upload</span><span className="hidden sm:inline">{sourceFile ? "Re-upload CV" : "Upload CV"}</span></>}</span>
          </button>
          {(dirty || status === "new") && (
            <button type="button" className={`${btn} hidden sm:inline-flex`} disabled={saving > 0} onClick={() => void save(cv, theme, version)}>
              Save now
            </button>
          )}
          <button type="button" className={`${btn} lg:hidden`} onClick={() => setTemplatesOpen(true)}>
            <LayersIcon className="h-4 w-4" /> Template
          </button>
          <button type="button" className={primary} onClick={() => setPrinting(true)}>
            <DownloadIcon className="h-4 w-4" />
            <span className="sm:hidden">PDF</span>
            <span className="hidden sm:inline">Download PDF</span>
          </button>
        </div>
      </div>
      {upload.error && !empty && <p className="-mt-2 text-sm text-danger" role="alert">{upload.error}</p>}
      {notice && <p className="-mt-2 text-sm text-emerald-700 dark:text-emerald-400" role="status">{notice}</p>}

      {/* Tailor to a job */}
      {jobSlug && (
        <section className="flex flex-col gap-3 rounded-2xl border border-accent/40 bg-gradient-to-r from-accent/10 via-surface to-surface p-4">
          {tailored ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold">Previewing your CV tailored for {tailored.job}</h2>
                  <p className="text-sm text-muted">Download PDF downloads this version. Your saved CV is unchanged.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={primary}
                    onClick={() => {
                      edit({ ...tailored.cv, style: cv.style });
                      setTailored(null);
                      setNotice("The tailored version is now in the editor and saves automatically.");
                    }}
                  >
                    Use this version
                  </button>
                  <button type="button" className={btn} onClick={() => setTailored(null)}>
                    Back to my CV
                  </button>
                </div>
              </div>
              {tailored.notes.length > 0 && (
                <ul className="list-disc pl-5 text-sm">
                  {tailored.notes.map((n) => <li key={n}>{n}</li>)}
                </ul>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold">Tailor your CV to this job</h2>
                <p className="text-sm text-muted">AI rewrites your headline, summary and bullets for the role and puts the skills it asks for first. Nothing is invented.</p>
                {tailorError && <p className="mt-1 text-sm text-danger" role="alert">{tailorError}</p>}
                <Link href={`/jobs/${jobSlug}/readiness`} className="mt-1 inline-block text-sm font-semibold text-accent hover:text-accent-hover">
                  ← Back to job readiness
                </Link>
              </div>
              <button
                type="button"
                className={`${primary} shrink-0`}
                disabled={tailoring}
                onClick={() =>
                  startTailor(async () => {
                    setTailorError(null);
                    const r = await tailorCvAction(jobSlug);
                    if (r.ok) {
                      setTailored({ cv: r.data.cv, notes: r.data.notes, job: `${r.data.job_title} at ${r.data.company_name}` });
                      setView("preview");
                    } else setTailorError(r.error);
                  })
                }
              >
                <SparkleIcon className="h-4 w-4" />
                {tailoring ? "Tailoring…" : "Tailor my CV"}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Phone: Edit / Preview */}
      <div className="sticky top-[calc(4rem+1px)] z-20 -mx-4 bg-background/90 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:hidden">
        <div role="group" aria-label="View" className="grid grid-cols-2 rounded-xl bg-surface p-1 ring-1 ring-border">
          {(
            [
              ["edit", "Edit", PencilIcon],
              ["preview", "Preview", EyeIcon],
            ] as const
          ).map(([v, label, Icon]) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => {
                setView(v);
                window.scrollTo({ top: 0 });
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
                view === v ? "bg-foreground text-background shadow-sm" : "text-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Editor column */}
        <div className={`min-h-0 min-w-0 flex-col gap-3 ${view === "edit" ? "flex" : "hidden"} lg:flex`}>
          <nav aria-label="CV sections" className="flex items-center gap-2">
            <ul className="-mx-4 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-4 pb-1 [mask-image:linear-gradient(to_right,black_88%,transparent)] [scrollbar-width:none] sm:mx-0 sm:px-0">
              {SECTIONS.map((s) => {
                const on = active === s.id;
                const n = sectionCount(cv, s.id);
                return (
                  <li key={s.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => jump(s.id)}
                      aria-current={on ? "true" : undefined}
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition ${
                        on ? "bg-accent text-accent-foreground" : "bg-surface text-muted ring-1 ring-border hover:text-foreground"
                      }`}
                    >
                      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${n ? (on ? "bg-accent-foreground" : "bg-emerald-500") : on ? "bg-accent-foreground/50" : "bg-border"}`} />
                      {s.id === "personal" ? "Personal" : s.label}
                    </button>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={() => setAll(!allOpen)}
              className="hidden shrink-0 rounded-full px-2 py-1.5 text-xs font-semibold text-muted hover:text-foreground xl:inline"
            >
              {allOpen ? "Collapse all" : "Expand all"}
            </button>
          </nav>

          <div ref={scroller} className="relative flex min-h-0 flex-1 flex-col gap-3 lg:-mr-2 lg:overflow-y-auto lg:overscroll-contain lg:pb-8 lg:pr-2">
            {review ? (
              <ReviewUpload
                parsed={review.parsed}
                fileName={review.fileName}
                currentSkills={cv.skills}
                onCancel={() => setReview(null)}
                onApplied={(r) => {
                  setCv(r.data);
                  setAuto(r.auto);
                  setSourceFile(r.source_file_name);
                  setSavedVersion(version);
                  setSaveError(false);
                  setReview(null);
                  setTailored(null);
                  setNotice("CV imported and your profile updated. Check each section, then download.");
                }}
              />
            ) : (
              empty && <UploadHero onPick={upload.pick} pending={upload.pending} error={upload.error} />
            )}
            <CvStrength checks={checks} onJump={jump} />
            <CvEditor cv={cv} onChange={edit} open={open} onToggle={(id) => setOpen((o) => ({ ...o, [id]: !o[id] }))} checks={checks} verifiedSkills={auto.verified_skills} />
            {!jobSlug && (
              <Link
                href="/student/career"
                className="group flex items-center gap-3 rounded-2xl border border-dashed border-border px-4 py-3 text-sm text-muted hover:border-accent hover:text-foreground"
              >
                <SparkleIcon className="h-4 w-4 shrink-0 text-accent" />
                <span className="flex-1">Applying for a specific job? Open it from Jobs for you and choose “Tailor my CV”.</span>
                <ChevronRightIcon className="h-4 w-4 shrink-0 transition group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Preview column */}
        <div
          className={`min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-[color-mix(in_oklab,var(--background)_70%,#94a3b8_30%)] ${
            view === "preview" ? "flex" : "hidden"
          } lg:flex`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-3 py-2">
            <button
              type="button"
              onClick={() => setTemplatesOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold hover:bg-background"
              aria-haspopup="dialog"
            >
              <LayersIcon className="h-4 w-4 text-accent" />
              <span>
                <span className="font-normal text-muted">Template: </span>
                {themeInfo(theme).name}
              </span>
              <ChevronRightIcon className="h-4 w-4 text-muted" />
            </button>
            <AccentPicker size="sm" value={accent} onChange={(hex) => edit({ style: { accent: hex } })} />
          </div>
          <div className="relative min-h-0 flex-1 p-3 sm:p-5 lg:overflow-y-auto lg:overscroll-contain">
            <CvPreview cv={shown} theme={theme} />
          </div>
        </div>
      </div>
    </div>
  );
}
