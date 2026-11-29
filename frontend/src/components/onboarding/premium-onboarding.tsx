"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { applyCvAction, parseCvAction } from "@/app/student/cv/actions";
import { dismissExtrasAction, finishOnboardingAction, saveAnswersAction, saveProfileAction } from "@/app/student/onboarding/actions";
import { AlertFields, Chip, EducationFields, PayFields, SkillFields, TagInput, input, label } from "@/components/onboarding/career-fields";
import { CheckCircleIcon, UploadIcon } from "@/components/ui/icons";
import type { CvData } from "@/lib/cv";
import { ROLE_SUGGESTIONS, type JobAlertChoice, type OnboardingAnswers, type OnboardingState } from "@/lib/onboarding";

const primary =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-50";
const secondary =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:border-accent disabled:opacity-50";

type StepKey = "about" | "goal" | "pay" | "skills" | "education" | "cv" | "profile" | "alerts";

/** One topic per step. Optional steps get a "Skip this step" button. */
const STEPS: { key: StepKey; label: string; optional?: boolean }[] = [
  { key: "about", label: "About you" },
  { key: "goal", label: "Your goal" },
  { key: "pay", label: "Pay", optional: true },
  { key: "skills", label: "Skills", optional: true },
  { key: "education", label: "Education", optional: true },
  { key: "cv", label: "Your CV" },
  { key: "profile", label: "Profile" },
  { key: "alerts", label: "Job alerts", optional: true },
];
/** "Complete your profile" (members who finished onboarding before these fields existed). */
const EXTRA_STEPS: StepKey[] = ["pay", "skills", "education", "alerts"];
/** "Edit" from Career home (completed members): just the situation and goal. */
const EDIT_STEPS: StepKey[] = ["about", "goal"];

/** Answers each optional step owns. "Skip this step" puts them back to what was
 * saved, so values typed and then skipped are never stored. */
const STEP_FIELDS: Partial<Record<StepKey, (keyof OnboardingAnswers)[]>> = {
  pay: ["current_ctc_lpa", "expected_ctc_lpa", "notice_period"],
  skills: ["skill_ratings", "weak_areas"],
  education: ["education_degree", "education_field", "education_institution", "graduation_year"],
  alerts: ["whatsapp"],
};

const HEADINGS: Partial<Record<StepKey, [string, string]>> = {
  pay: ["Your pay", "So we can put jobs that pay what you want first. Skip if you'd rather not say."],
  skills: ["Rate your skills", "Skills for your target roles. Be honest: it only changes what we suggest you practise."],
  education: ["Your education", "For your CV and to match jobs to your experience."],
  alerts: ["How should we tell you about new jobs?", "New jobs from companies' official job boards, matched to your skills and target roles."],
};

/**
 * Premium onboarding wizard. `mode="extras"` shows only the P4-01 steps (pay,
 * skills, education, alerts) for members who finished onboarding before they
 * existed. The full wizard resumes at the step they left (answers.last_step).
 */
export function PremiumOnboarding({ initial, mode = "full" }: { initial: OnboardingState; mode?: "full" | "extras" | "edit" }) {
  const router = useRouter();
  const steps =
    mode === "extras" ? STEPS.filter((x) => EXTRA_STEPS.includes(x.key)) : mode === "edit" ? STEPS.filter((x) => EDIT_STEPS.includes(x.key)) : STEPS;
  const [step, setStep] = useState(() =>
    mode === "full" && !initial.completed ? Math.min(Math.max(initial.answers.last_step ?? 0, 0), steps.length - 1) : 0,
  );
  const key = steps[step].key;
  // The skills step lists verified course skills first (initial.skill_options).
  const [a, setA] = useState<OnboardingAnswers>({ work_modes: [], target_roles: [], locations: [], ...initial.answers });
  const [alerts, setAlerts] = useState<JobAlertChoice>(initial.job_alerts);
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

  const last = step === steps.length - 1;

  function next(save: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    start(async () => {
      const r = await save();
      if (!r.ok) {
        setError(r.error ?? "Couldn't save.");
        return;
      }
      if (!last) {
        setStep(step + 1);
        window.scrollTo({ top: 0 });
      } else if (mode === "extras") {
        // Done with the one-time card, even if every step was skipped.
        await dismissExtrasAction();
        router.push("/student/career/home?updated=1");
      } else if (mode === "edit" || initial.completed) {
        // Already set up: no second "You're all set".
        router.push("/student/career/home?updated=1");
      } else {
        const done = await finishOnboardingAction(false);
        if (done.ok) router.push("/student/career/home?welcome=1");
        else setError(done.error);
      }
    });
  }

  // The full wizard remembers the next step so a learner who leaves resumes there.
  const resume = (): OnboardingAnswers => (mode === "full" && !last ? { last_step: step + 1 } : {});

  const saveAnswers = async (patch?: OnboardingAnswers) => {
    const r = await saveAnswersAction(patch ?? { ...a, ...resume() }, key === "alerts" && !patch ? alerts : undefined, mode !== "full" && last);
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  };

  const canContinue =
    key === "about" ? Boolean(a.status && a.experience_years) : key === "goal" ? Boolean(a.target_roles?.length && a.timeline) : true;
  const heading = HEADINGS[key];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="flex items-baseline justify-between gap-3 text-xs text-muted">
          <span>
            Step {step + 1} of {steps.length} · <span className="font-semibold text-foreground">{steps[step].label}</span>
            {steps[step].optional && " (optional)"}
          </span>
          <span className="tabular-nums">{Math.round(((step + 1) / steps.length) * 100)}%</span>
        </p>
        <ol className="flex gap-1.5" aria-label="Onboarding steps">
          {steps.map((x, i) => (
            <li key={x.key} className="flex-1" aria-current={i === step ? "step" : undefined}>
              <span className="sr-only">
                {x.label}
                {i < step ? " (done)" : ""}
              </span>
              <span aria-hidden="true" className={`block h-1.5 rounded-full transition-colors ${i <= step ? "bg-accent" : "bg-border"}`} />
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        {heading && (
          <div>
            <h2 className="text-lg font-semibold">{heading[0]}</h2>
            <p className="text-sm text-muted">{heading[1]}</p>
          </div>
        )}
        {key === "pay" && <PayFields a={a} set={set} idPrefix="onb" />}
        {key === "skills" && <SkillFields a={a} set={set} options={initial.skill_options} verified={initial.verified_skills} />}
        {key === "education" && <EducationFields a={a} set={set} />}
        {key === "alerts" && <AlertFields alerts={alerts} onAlerts={setAlerts} choices={initial.choices.job_alerts} a={a} set={set} idPrefix="onb" />}

        {key === "about" && (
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

        {key === "goal" && (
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
          </>
        )}

        {key === "cv" && (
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

        {key === "profile" && (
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
          ) : mode === "full" ? (
            <button
              type="button"
              className="min-h-11 text-sm text-muted hover:text-foreground"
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
          ) : mode === "edit" ? (
            <Link href="/student/career/home" className="inline-flex min-h-11 items-center justify-center text-sm text-muted hover:text-foreground">
              Cancel
            </Link>
          ) : (
            <span />
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            {steps[step].optional && (
              <button
                type="button"
                className="min-h-11 px-3 text-sm font-medium text-muted hover:text-foreground disabled:opacity-50"
                disabled={pending}
                onClick={() => {
                  // Throw away what was typed on this step: back to the saved values.
                  const fields = STEP_FIELDS[key] ?? [];
                  set(Object.fromEntries(fields.map((f) => [f, initial.answers[f] ?? null])) as OnboardingAnswers);
                  if (key === "alerts") setAlerts(initial.job_alerts);
                  next(() => (mode === "full" || last ? saveAnswers({ ...resume() }) : Promise.resolve({ ok: true })));
                }}
              >
                Skip this step
              </button>
            )}
            <button
              type="button"
              className={primary}
              disabled={pending || !canContinue || Boolean(parsed)}
              onClick={() =>
                next(
                  key === "profile"
                    ? async () => {
                        const p = await saveProfileAction({ ...profile, skill_names: profile.skills });
                        if (!p.ok) return { ok: false, error: p.error };
                        return saveAnswers();
                      }
                    : key === "cv"
                      ? () => saveAnswers({ ...resume() })
                      : () => saveAnswers(),
                )
              }
            >
              {pending ? "Saving…" : last ? "Finish" : key === "cv" && !cvFile ? "Continue without a CV" : "Continue"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
