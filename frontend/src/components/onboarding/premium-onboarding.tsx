"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { applyCvAction, parseCvAction } from "@/app/student/cv/actions";
import { finishOnboardingAction, saveAnswersAction, saveProfileAction } from "@/app/student/onboarding/actions";
import { CheckCircleIcon, UploadIcon } from "@/components/ui/icons";
import type { CvData } from "@/lib/cv";
import { ROLE_SUGGESTIONS, type OnboardingAnswers, type OnboardingState } from "@/lib/onboarding";

const input =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none";
const label = "flex flex-col gap-1 text-sm font-medium text-foreground";
const primary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-50";
const secondary = "inline-flex items-center justify-center rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:border-accent";

const STEPS = ["About you", "Your goal", "Your CV", "Profile"];

function Chip({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-accent bg-accent/10 font-medium text-accent" : "border-border text-foreground hover:border-accent"}`}
    >
      {children}
    </button>
  );
}

/** Free-text tags with suggestions (target roles, locations, skills). */
function TagInput({
  values,
  onChange,
  suggestions = [],
  placeholder,
  max,
  ariaLabel,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  suggestions?: string[];
  placeholder: string;
  max: number;
  ariaLabel: string;
}) {
  const [draft, setDraft] = useState("");
  const add = (v: string) => {
    const t = v.trim();
    if (t && !values.some((x) => x.toLowerCase() === t.toLowerCase()) && values.length < max) onChange([...values, t]);
    setDraft("");
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-3 py-1 text-sm font-medium text-accent">
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))} className="text-accent/70 hover:text-accent">
              ×
            </button>
          </span>
        ))}
      </div>
      {values.length < max && (
        <input
          className={input}
          value={draft}
          aria-label={ariaLabel}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(draft);
            }
          }}
          onBlur={() => draft && add(draft)}
        />
      )}
      {suggestions.length > 0 && values.length < max && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions
            .filter((s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()))
            .map((s) => (
              <button key={s} type="button" onClick={() => add(s)} className="rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted hover:border-accent hover:text-foreground">
                + {s}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

export function PremiumOnboarding({ initial }: { initial: OnboardingState }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [a, setA] = useState<OnboardingAnswers>({ work_modes: [], target_roles: [], locations: [], ...initial.answers });
  const [profile, setProfile] = useState({
    headline: initial.headline,
    linkedin_url: initial.linkedin_url,
    portfolio_url: initial.portfolio_url,
    skills: initial.profile_skills,
  });
  const [cvFile, setCvFile] = useState<string | null>(initial.has_cv ? initial.cv_file_name ?? "your CV" : null);
  const [parsed, setParsed] = useState<{ data: CvData; file: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const c = initial.choices;
  const set = (patch: OnboardingAnswers) => setA((x) => ({ ...x, ...patch }));

  function next(save: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    start(async () => {
      const r = await save();
      if (!r.ok) {
        setError(r.error ?? "Couldn't save.");
        return;
      }
      if (step < STEPS.length - 1) {
        setStep(step + 1);
        window.scrollTo({ top: 0 });
      } else {
        const done = await finishOnboardingAction(false);
        if (done.ok) router.push("/student/career?welcome=1");
        else setError(done.error);
      }
    });
  }

  const saveAnswers = async () => {
    const r = await saveAnswersAction(a);
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  };

  const canContinue =
    step === 0 ? Boolean(a.status && a.experience_years) : step === 1 ? Boolean(a.target_roles?.length && a.timeline) : true;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <ol className="grid grid-cols-4 gap-2" aria-label="Onboarding steps">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-col gap-1.5" aria-current={i === step ? "step" : undefined}>
            <span className={`h-1.5 rounded-full ${i <= step ? "bg-accent" : "bg-border"}`} />
            <span className={`text-xs ${i === step ? "font-semibold text-foreground" : "text-muted"}`}>{s}</span>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        {step === 0 && (
          <>
            <div>
              <h2 className="text-lg font-semibold">Where are you today?</h2>
              <p className="text-sm text-muted">So job matches, your CV and the AI coach fit your situation.</p>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Object.entries(c.status).map(([k, v]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={a.status === k}
                  onClick={() => set({ status: k })}
                  className={`rounded-xl border p-3 text-left text-sm ${a.status === k ? "border-accent bg-accent/10 font-semibold" : "border-border hover:border-accent"}`}
                >
                  {v}
                </button>
              ))}
            </div>
            {(a.status === "working" || a.status === "switching") && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className={label}>
                  Current job title
                  <input className={input} value={a.current_title ?? ""} onChange={(e) => set({ current_title: e.target.value })} placeholder="e.g. Support Engineer" />
                </label>
                <label className={label}>
                  Company (optional)
                  <input className={input} value={a.current_company ?? ""} onChange={(e) => set({ current_company: e.target.value })} />
                </label>
              </div>
            )}
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Years of work experience</span>
              <div className="flex flex-wrap gap-2">
                {c.experience_years.map((e) => (
                  <Chip key={e} on={a.experience_years === e} onClick={() => set({ experience_years: e })}>
                    {e === "0" ? "None yet" : `${e} years`}
                  </Chip>
                ))}
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <h2 className="text-lg font-semibold">What job do you want?</h2>
              <p className="text-sm text-muted">Pick up to 5 roles. Jobs like these are shown to you first.</p>
            </div>
            <TagInput
              values={a.target_roles ?? []}
              onChange={(v) => set({ target_roles: v })}
              suggestions={ROLE_SUGGESTIONS}
              placeholder="Type a role and press Enter"
              max={5}
              ariaLabel="Target roles"
            />
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">When do you want to start the new job?</span>
              <div className="flex flex-wrap gap-2">
                {Object.entries(c.timeline).map(([k, v]) => (
                  <Chip key={k} on={a.timeline === k} onClick={() => set({ timeline: k })}>
                    {v}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Work mode</span>
              <div className="flex flex-wrap gap-2">
                {Object.entries(c.work_modes).map(([k, v]) => {
                  const on = (a.work_modes ?? []).includes(k);
                  return (
                    <Chip key={k} on={on} onClick={() => set({ work_modes: on ? a.work_modes!.filter((m) => m !== k) : [...(a.work_modes ?? []), k] })}>
                      {v}
                    </Chip>
                  );
                })}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Preferred cities</span>
              <TagInput
                values={a.locations ?? []}
                onChange={(v) => set({ locations: v })}
                suggestions={["Bengaluru", "Hyderabad", "Pune", "Chennai", "Mumbai", "Delhi NCR"]}
                placeholder="Type a city and press Enter"
                max={6}
                ariaLabel="Preferred cities"
              />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={Boolean(a.open_to_relocate)} onChange={(e) => set({ open_to_relocate: e.target.checked })} />
                I&apos;m open to relocating
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className={label}>
                Expected salary (LPA, optional)
                <input className={input} value={a.expected_salary_lpa ?? ""} onChange={(e) => set({ expected_salary_lpa: e.target.value })} placeholder="e.g. 8-10" />
              </label>
              <label className={label}>
                Notice period (optional)
                <input className={input} value={a.notice_period ?? ""} onChange={(e) => set({ notice_period: e.target.value })} placeholder="e.g. 30 days, immediate" />
              </label>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <h2 className="text-lg font-semibold">Add your CV</h2>
              <p className="text-sm text-muted">
                AI reads your experience and skills so it can match jobs, tailor your CV to each one and coach you for interviews. You can edit
                everything later in the CV Builder.
              </p>
            </div>
            {parsed ? (
              <div className="flex flex-col gap-3 rounded-xl border border-accent/50 p-4">
                <p className="text-sm">
                  Found in <strong>{parsed.file}</strong>: {parsed.data.full_name || "your details"}, {parsed.data.experience.length} job
                  {parsed.data.experience.length === 1 ? "" : "s"}, {parsed.data.skills.length} skills
                  {parsed.data.headline && <> and the headline <strong>{parsed.data.headline}</strong></>}.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={primary}
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        const known = new Set(profile.skills.map((s) => s.toLowerCase()));
                        const add = parsed.data.skills.filter((s) => !known.has(s.toLowerCase()));
                        const r = await applyCvAction({ data: parsed.data, source_file_name: parsed.file, update_headline: true, add_skills: add });
                        if (!r.ok) {
                          setError(r.error);
                          return;
                        }
                        setProfile((p) => ({
                          ...p,
                          headline: parsed.data.headline || p.headline,
                          skills: [...p.skills, ...add].slice(0, 40),
                        }));
                        if (!a.current_title && parsed.data.experience[0]?.title) set({ current_title: parsed.data.experience[0].title });
                        setCvFile(parsed.file);
                        setParsed(null);
                      })
                    }
                  >
                    {pending ? "Saving…" : "Looks right, use it"}
                  </button>
                  <button type="button" className={secondary} onClick={() => setParsed(null)}>
                    Choose another file
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-border p-5">
                {cvFile && (
                  <p className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
                    <CheckCircleIcon className="h-4 w-4" /> We have {cvFile}. Upload a newer one if it has changed.
                  </p>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const fd = new FormData();
                    fd.append("file", file);
                    setError(null);
                    start(async () => {
                      const r = await parseCvAction(fd);
                      if (r.ok) setParsed({ data: r.data.parsed, file: r.data.file_name || file.name });
                      else setError(r.error);
                    });
                  }}
                />
                <button type="button" className={primary} disabled={pending} onClick={() => fileRef.current?.click()}>
                  <UploadIcon className="h-4 w-4" /> {pending ? "Reading your CV…" : cvFile ? "Upload a newer CV" : "Upload CV (PDF or Word)"}
                </button>
                <p className="text-xs text-muted">Up to 5 MB. No CV yet? Continue, and build one in the CV Builder from your verified skills.</p>
              </div>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <h2 className="text-lg font-semibold">Your profile</h2>
              <p className="text-sm text-muted">Recruiters and the AI see this. Skills from courses you complete are added and verified automatically.</p>
            </div>
            <label className={label}>
              Headline
              <input className={input} value={profile.headline} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} placeholder="e.g. Aspiring DevOps Engineer | AWS | Kubernetes" />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className={label}>
                LinkedIn URL
                <input className={input} type="url" value={profile.linkedin_url} onChange={(e) => setProfile({ ...profile, linkedin_url: e.target.value })} placeholder="https://linkedin.com/in/you" />
              </label>
              <label className={label}>
                GitHub or portfolio URL
                <input className={input} type="url" value={profile.portfolio_url} onChange={(e) => setProfile({ ...profile, portfolio_url: e.target.value })} placeholder="https://github.com/you" />
              </label>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">Skills you have</span>
              {initial.verified_skills.length > 0 && (
                <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  <CheckCircleIcon className="h-3.5 w-3.5 text-emerald-600" /> Already verified: {initial.verified_skills.join(", ")}
                </p>
              )}
              <TagInput
                values={profile.skills}
                onChange={(v) => setProfile({ ...profile, skills: v })}
                suggestions={["Linux", "Git", "Docker", "Kubernetes", "AWS", "Azure", "Terraform", "Python", "SQL", "CI/CD"]}
                placeholder="Type a skill and press Enter"
                max={40}
                ariaLabel="Skills"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[12rem_1fr]">
              <label className={label}>
                Study hours per week
                <input className={input} type="number" min={1} max={80} value={a.weekly_hours ?? ""} onChange={(e) => set({ weekly_hours: e.target.value ? Number(e.target.value) : null })} placeholder="e.g. 6" />
              </label>
              <label className={label}>
                Anything else the AI coach should know? (optional)
                <input className={input} value={a.goals ?? ""} onChange={(e) => set({ goals: e.target.value })} placeholder="e.g. Want a remote DevOps job by March, weak at interviews" />
              </label>
            </div>
          </>
        )}

        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

        <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          {step > 0 ? (
            <button type="button" className={secondary} onClick={() => setStep(step - 1)} disabled={pending}>
              Back
            </button>
          ) : (
            <button
              type="button"
              className="text-sm text-muted hover:text-foreground"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await finishOnboardingAction(true);
                  router.push("/student");
                })
              }
            >
              Skip for now
            </button>
          )}
          <button
            type="button"
            className={primary}
            disabled={pending || !canContinue || Boolean(parsed)}
            onClick={() =>
              next(
                step === 3
                  ? async () => {
                      const p = await saveProfileAction({ ...profile, skill_names: profile.skills });
                      if (!p.ok) return { ok: false, error: p.error };
                      return saveAnswers();
                    }
                  : step === 2
                    ? async () => ({ ok: true })
                    : saveAnswers,
              )
            }
          >
            {pending ? "Saving…" : step === 3 ? "Finish" : step === 2 && !cvFile ? "Continue without a CV" : "Continue"}
          </button>
        </div>
      </div>
    </div>
  );
}
