"use client";

import { useState } from "react";

import { CheckCircleIcon } from "@/components/ui/icons";
import { DEGREE_SUGGESTIONS, type JobAlertChoice, type OnboardingAnswers } from "@/lib/onboarding";

/**
 * Inputs shared by the Premium onboarding wizard and Profile → Career
 * profile (P4-01): pay, skill self-ratings and weak areas, education, job
 * alerts and WhatsApp. Each group is controlled: it reads the answers and
 * calls `set` with a patch.
 */

export const input =
  "min-h-11 w-full rounded-lg border border-border bg-background px-3 py-2 text-base text-foreground placeholder:text-muted focus:border-accent focus:outline-none sm:text-sm";
export const label = "flex flex-col gap-1 text-sm font-medium text-foreground";
export const hint = "text-xs font-normal text-muted";

type Set = (patch: OnboardingAnswers) => void;

export function Chip({ on, children, onClick, disabled }: { on: boolean; children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      disabled={disabled}
      className={`min-h-9 rounded-full border px-3 py-1.5 text-sm transition-colors disabled:opacity-40 ${on ? "border-accent bg-accent/10 font-medium text-accent" : "border-border text-foreground hover:border-accent"}`}
    >
      {children}
    </button>
  );
}

/** Free-text tags with suggestions (target roles, locations, skills). */
export function TagInput({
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

function numberOrNull(value: string): number | null {
  if (value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Current and expected CTC (lakhs per year) and notice period. */
export function PayFields({ a, set, idPrefix }: { a: OnboardingAnswers; set: Set; idPrefix: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className={label} htmlFor={`${idPrefix}-ctc-now`}>
          Current CTC (optional)
          <span className="relative">
            <input
              id={`${idPrefix}-ctc-now`}
              className={`${input} pr-14`}
              type="number"
              inputMode="decimal"
              min={0}
              max={500}
              step={0.1}
              value={a.current_ctc_lpa ?? ""}
              onChange={(e) => set({ current_ctc_lpa: numberOrNull(e.target.value) })}
              placeholder="e.g. 4.5"
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">LPA</span>
          </span>
          <span className={hint}>Leave empty if you&apos;re a student or fresher.</span>
        </label>
        <label className={label} htmlFor={`${idPrefix}-ctc-want`}>
          Expected CTC (optional)
          <span className="relative">
            <input
              id={`${idPrefix}-ctc-want`}
              className={`${input} pr-14`}
              type="number"
              inputMode="decimal"
              min={0}
              max={500}
              step={0.1}
              value={a.expected_ctc_lpa ?? ""}
              onChange={(e) => set({ expected_ctc_lpa: numberOrNull(e.target.value) })}
              placeholder="e.g. 8"
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">LPA</span>
          </span>
          <span className={hint}>Jobs that list lower pay move down your matches.</span>
        </label>
      </div>
      <label className={label}>
        Notice period (optional)
        <input className={input} value={a.notice_period ?? ""} onChange={(e) => set({ notice_period: e.target.value })} placeholder="e.g. 30 days, immediate" />
      </label>
      <p className="text-xs text-muted">Lakhs per year (LPA). Only you, our support team and our AI tools see this; it&apos;s never shown to employers.</p>
    </div>
  );
}

const MAX_RATED = 12;
const LEVELS = ["Just starting", "Basics", "Comfortable", "Strong", "Could teach it"];

/** A 1-5 self-rating per skill, then weak areas picked from those skills. */
export function SkillFields({ a, set, options, verified }: { a: OnboardingAnswers; set: Set; options: string[]; verified: string[] }) {
  const ratings = a.skill_ratings ?? {};
  const weak = a.weak_areas ?? [];
  const verifiedSet = new Set(verified.map((v) => v.toLowerCase()));
  const skills = Array.from(new Set([...options, ...Object.keys(ratings), ...weak]));
  const [extra, setExtra] = useState("");
  // The backend keeps up to MAX_RATED ratings (career_profile.FIELDS).
  const rated = Object.keys(ratings).length;
  const unrate = (skill: string) => {
    const rest = { ...ratings };
    delete rest[skill];
    set({ skill_ratings: rest });
  };

  if (skills.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted">
        Add a target role first and we&apos;ll list the skills those jobs ask for here.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">How strong are you in each? (1 = just starting, 5 = could teach it)</legend>
        <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
          {skills.map((skill) => {
            const value = ratings[skill] ?? 0;
            return (
              <li key={skill} className="flex flex-col gap-2 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
                  <span className="truncate">{skill}</span>
                  {verifiedSet.has(skill.toLowerCase()) && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-success/15 px-1.5 py-0.5 text-[11px] font-semibold text-foreground">
                      <CheckCircleIcon className="h-3 w-3 text-success" /> Verified
                    </span>
                  )}
                </span>
                <span role="radiogroup" aria-label={`${skill} rating`} className="flex shrink-0 items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={value === n}
                      aria-label={`${n} of 5, ${LEVELS[n - 1]}`}
                      title={LEVELS[n - 1]}
                      disabled={!value && rated >= MAX_RATED}
                      onClick={() => set({ skill_ratings: { ...ratings, [skill]: n } })}
                      className={`h-9 w-9 rounded-lg border text-sm font-semibold tabular-nums transition-colors ${
                        value >= n ? "border-accent bg-accent text-accent-foreground" : "border-border text-muted hover:border-accent hover:text-foreground"
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => unrate(skill)}
                    disabled={!value}
                    aria-label={`Clear ${skill} rating`}
                    title="Clear rating"
                    className="h-9 w-9 rounded-lg text-base text-muted hover:text-foreground disabled:invisible"
                  >
                    &times;
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
        {rated >= MAX_RATED ? (
          <p className={hint}>You&apos;ve rated {MAX_RATED} skills, the most we keep. Clear one (&times;) to rate another.</p>
        ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className={input}
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const t = extra.trim();
                if (t && !skills.some((s) => s.toLowerCase() === t.toLowerCase())) set({ skill_ratings: { ...ratings, [t]: 3 } });
                setExtra("");
              }
            }}
            aria-label="Add another skill to rate"
            placeholder="Another skill? Type it and press Enter"
            maxLength={80}
          />
        </div>
        )}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Your weak areas (up to 5)</legend>
        <p className={hint}>Mock interviews and the AI coach focus on these first.</p>
        <div className="flex flex-wrap gap-2">
          {skills.map((skill) => {
            const on = weak.includes(skill);
            return (
              <Chip
                key={skill}
                on={on}
                disabled={!on && weak.length >= 5}
                onClick={() => set({ weak_areas: on ? weak.filter((w) => w !== skill) : [...weak, skill] })}
              >
                {skill}
              </Chip>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

export function EducationFields({ a, set }: { a: OnboardingAnswers; set: Set }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className={label}>
          Degree
          <input className={input} list="degree-suggestions" value={a.education_degree ?? ""} onChange={(e) => set({ education_degree: e.target.value })} placeholder="e.g. B.Tech / B.E." maxLength={120} />
          <datalist id="degree-suggestions">
            {DEGREE_SUGGESTIONS.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
        </label>
        <label className={label}>
          Field of study
          <input className={input} value={a.education_field ?? ""} onChange={(e) => set({ education_field: e.target.value })} placeholder="e.g. Computer Science" maxLength={120} />
        </label>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_10rem]">
        <label className={label}>
          College or university
          <input className={input} value={a.education_institution ?? ""} onChange={(e) => set({ education_institution: e.target.value })} placeholder="e.g. Anna University" maxLength={160} />
        </label>
        <label className={label}>
          Graduation year
          <input
            className={input}
            type="number"
            inputMode="numeric"
            min={1960}
            max={new Date().getFullYear() + 6}
            value={a.graduation_year ?? ""}
            onChange={(e) => set({ graduation_year: e.target.value ? Number(e.target.value) : null })}
            placeholder="e.g. 2022"
          />
        </label>
      </div>
      <p className="text-xs text-muted">Added to your CV in the CV Builder when it has no education yet. The year helps us skip jobs that ask for far more experience.</p>
    </div>
  );
}

const ALERT_LABELS: Record<JobAlertChoice, string> = {
  instant: "As soon as there's a strong match",
  weekly: "Weekly email only",
  off: "Off",
};

/** Job alerts (the same setting as Profile → Notifications) and the optional WhatsApp number. */
export function AlertFields({
  alerts,
  onAlerts,
  choices,
  a,
  set,
  idPrefix,
}: {
  alerts: JobAlertChoice;
  onAlerts: (c: JobAlertChoice) => void;
  choices: Record<JobAlertChoice, string>;
  a: OnboardingAnswers;
  set: Set;
  idPrefix: string;
}) {
  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Job alerts</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(Object.keys(ALERT_LABELS) as JobAlertChoice[]).map((key) => (
            <label
              key={key}
              className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-foreground ${
                alerts === key ? "border-accent bg-accent/10" : "border-border hover:border-accent"
              }`}
            >
              <span className="flex items-center gap-2 font-semibold">
                <input type="radio" name={`${idPrefix}-alerts`} value={key} checked={alerts === key} onChange={() => onAlerts(key)} className="h-4 w-4 accent-accent" />
                {ALERT_LABELS[key]}
              </span>
              <span className="text-xs text-muted">{choices[key]}</span>
            </label>
          ))}
        </div>
        <p className={hint}>Same setting as &quot;Job matches and follow-ups&quot; in Profile → Notifications. Change it any time.</p>
      </fieldset>
      <label className={label} htmlFor={`${idPrefix}-whatsapp`}>
        WhatsApp number (optional)
        <input
          id={`${idPrefix}-whatsapp`}
          className={input}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={a.whatsapp ?? ""}
          onChange={(e) => set({ whatsapp: e.target.value })}
          placeholder="+91 98765 43210"
          maxLength={20}
        />
        <span className={hint}>We only store it for now: no WhatsApp messages are sent yet, and we&apos;ll ask before we start.</span>
      </label>
    </div>
  );
}
