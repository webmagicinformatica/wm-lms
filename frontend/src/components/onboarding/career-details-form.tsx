"use client";

import { useState, useTransition } from "react";

import { saveAnswersAction } from "@/app/student/onboarding/actions";
import { AlertFields, EducationFields, PayFields, SkillFields } from "@/components/onboarding/career-fields";
import { CheckCircleIcon } from "@/components/ui/icons";
import type { JobAlertChoice, OnboardingAnswers, OnboardingState } from "@/lib/onboarding";

const KEYS = [
  "current_ctc_lpa",
  "expected_ctc_lpa",
  "notice_period",
  "skill_ratings",
  "weak_areas",
  "education_degree",
  "education_field",
  "education_institution",
  "graduation_year",
  "whatsapp",
] as const;

function Section({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-border pt-5 first:border-t-0 first:pt-0">
      <div>
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="text-sm text-muted">{text}</p>
      </div>
      {children}
    </section>
  );
}

/** Profile → Career profile: the Premium onboarding answers added in P4-01,
 * editable any time (same API as the wizard). */
export function CareerDetailsForm({ initial }: { initial: OnboardingState }) {
  const [a, setA] = useState<OnboardingAnswers>(initial.answers);
  const [alerts, setAlerts] = useState<JobAlertChoice>(initial.job_alerts);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: OnboardingAnswers) => {
    setStatus(null);
    setA((x) => ({ ...x, ...patch }));
  };

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const patch = Object.fromEntries(KEYS.map((k) => [k, a[k] ?? null])) as OnboardingAnswers;
      const r = await saveAnswersAction(patch, alerts, true);
      if (r.ok) {
        setA(r.data.answers);
        setStatus({ ok: true, text: "Saved. Your job matches and interview suggestions now use these." });
      } else setStatus({ ok: false, text: r.error });
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6" aria-labelledby="career-details-heading">
      <div>
        <h2 id="career-details-heading" className="text-lg font-semibold">
          Job search details
        </h2>
        <p className="mt-1 text-sm text-muted">
          From your Premium setup. Used to rank your jobs, pick mock-interview topics and fill your CV. Only you, our support team and our AI tools see it; never shown to employers.
        </p>
      </div>
      <Section title="Pay" text="Current and expected CTC, and your notice period.">
        <PayFields a={a} set={set} idPrefix="prof" />
      </Section>
      <Section title="Skills and weak areas" text="Rate yourself 1 to 5; weak areas are practised first.">
        <SkillFields a={a} set={set} options={initial.skill_options} verified={initial.verified_skills} />
      </Section>
      <Section title="Education" text="Degree, college and graduation year.">
        <EducationFields a={a} set={set} />
      </Section>
      <Section title="Job alerts and WhatsApp" text="How we tell you about new matching jobs.">
        <AlertFields alerts={alerts} onAlerts={(c) => { setStatus(null); setAlerts(c); }} choices={initial.choices.job_alerts} a={a} set={set} idPrefix="prof" />
      </Section>
      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p role="status" aria-live="polite" className={`text-sm ${status?.ok ? "text-foreground" : "text-danger"}`}>
          {status && (
            <span className="inline-flex items-start gap-1.5">
              {status.ok && <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-success" />}
              {status.text}
            </span>
          )}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save job search details"}
        </button>
      </div>
    </form>
  );
}
