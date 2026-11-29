"use client";

import type { ReactNode } from "react";

import {
  BulletsEditor,
  EntryList,
  Field,
  ImproveButton,
  SkillsEditor,
  TextArea,
} from "@/components/cv/cv-fields";
import {
  BriefcaseIcon,
  ChevronDownIcon,
  CodeIcon,
  FileTextIcon,
  GlobeIcon,
  GraduationCapIcon,
  ShieldCheckIcon,
  StarIcon,
  UserIcon,
} from "@/components/ui/icons";
import { BLANK, type CvCheck, type CvData, type CvSectionId } from "@/lib/cv";

export const SECTIONS: { id: CvSectionId; label: string; icon: (p: { className?: string }) => ReactNode }[] = [
  { id: "personal", label: "Personal details", icon: UserIcon },
  { id: "summary", label: "Summary", icon: FileTextIcon },
  { id: "skills", label: "Skills", icon: StarIcon },
  { id: "experience", label: "Experience", icon: BriefcaseIcon },
  { id: "projects", label: "Projects", icon: CodeIcon },
  { id: "education", label: "Education", icon: GraduationCapIcon },
  { id: "certifications", label: "Certifications", icon: ShieldCheckIcon },
  { id: "links", label: "Links", icon: GlobeIcon },
];

export const sectionDomId = (id: CvSectionId) => `cv-section-${id}`;

/** How many entries / whether a section has content (navigator + card badges). */
export function sectionCount(cv: CvData, id: CvSectionId): number {
  switch (id) {
    case "personal":
      return [cv.full_name, cv.headline, cv.email, cv.phone, cv.location].filter((s) => s.trim()).length;
    case "summary":
      return cv.summary.trim() ? 1 : 0;
    default:
      return cv[id].length;
  }
}

function SectionCard({
  id,
  open,
  onToggle,
  badge,
  warn,
  children,
}: {
  id: CvSectionId;
  open: boolean;
  onToggle: () => void;
  badge?: string;
  warn?: boolean;
  children: ReactNode;
}) {
  const meta = SECTIONS.find((s) => s.id === id)!;
  const Icon = meta.icon;
  return (
    <section id={sectionDomId(id)} aria-labelledby={`${sectionDomId(id)}-h`} className="rounded-2xl border border-border bg-surface shadow-sm">
      <h2 id={`${sectionDomId(id)}-h`} className="m-0">
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          className="flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left hover:bg-background/50 sm:px-5"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <Icon className="h-4 w-4" />
          </span>
          <span className="flex-1 text-[15px] font-semibold">{meta.label}</span>
          {warn && <span className="h-2 w-2 rounded-full bg-amber-500" title="Needs attention" />}
          {badge && <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted ring-1 ring-border">{badge}</span>}
          <ChevronDownIcon className={`h-4 w-4 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </h2>
      {open && <div className="px-4 pb-5 pt-1 sm:px-5">{children}</div>}
    </section>
  );
}

const cleanBullets = (t: string) =>
  t
    .split("\n")
    .map((b) => b.replace(/^\s*[-•*▪●]\s*/, "").trim())
    .filter(Boolean);

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function CvEditor({
  cv,
  onChange,
  open,
  onToggle,
  checks,
  verifiedSkills,
}: {
  cv: CvData;
  onChange: (patch: Partial<CvData>) => void;
  open: Record<CvSectionId, boolean>;
  onToggle: (id: CvSectionId) => void;
  checks: CvCheck[];
  verifiedSkills: string[];
}) {
  const warn = (id: CvSectionId) => checks.some((c) => !c.ok && c.section === id);
  const card = (id: CvSectionId, badge: string | undefined, body: ReactNode) => (
    <SectionCard key={id} id={id} open={open[id]} onToggle={() => onToggle(id)} badge={badge} warn={warn(id)}>
      {body}
    </SectionCard>
  );
  const summaryLen = cv.summary.trim().length;

  return (
    <div className="flex flex-col gap-3">
      {card(
        "personal",
        undefined,
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Full name" value={cv.full_name} autoComplete="name" onChange={(v) => onChange({ full_name: v })} />
          <Field label="Headline" value={cv.headline} placeholder="e.g. DevOps Engineer" onChange={(v) => onChange({ headline: v })} />
          <Field label="Email" type="email" value={cv.email} autoComplete="email" onChange={(v) => onChange({ email: v })} />
          <Field label="Phone" type="tel" value={cv.phone} autoComplete="tel" placeholder="+91 98765 43210" onChange={(v) => onChange({ phone: v })} />
          <Field label="Location" value={cv.location} placeholder="Bengaluru, India" className="sm:col-span-2" onChange={(v) => onChange({ location: v })} />
        </div>,
      )}

      {card(
        "summary",
        summaryLen ? `${summaryLen} chars` : undefined,
        <TextArea
          label="Professional summary"
          value={cv.summary}
          rows={4}
          onChange={(v) => onChange({ summary: v })}
          placeholder="DevOps engineer with 3 years building CI/CD and Kubernetes platforms on AWS. Cut release time from days to hours…"
          action={<ImproveButton text={cv.summary} kind="summary" onDone={(t) => onChange({ summary: t })} />}
          hint={
            <span className={summaryLen > 700 ? "text-amber-600 dark:text-amber-400" : ""}>
              2-4 lines: the role you want, your years of experience and your strongest skills. {summaryLen}/600
            </span>
          }
        />,
      )}

      {card(
        "skills",
        cv.skills.length ? String(cv.skills.length) : undefined,
        <SkillsEditor skills={cv.skills} onChange={(skills) => onChange({ skills })} suggestions={verifiedSkills} />,
      )}

      {card(
        "experience",
        cv.experience.length ? String(cv.experience.length) : undefined,
        <EntryList
          items={cv.experience}
          onChange={(experience) => onChange({ experience })}
          blank={BLANK.experience}
          addLabel="Add a role"
          noun="role"
          empty="No roles yet. Add your jobs and internships, newest first."
          summary={(e) => ({
            title: [e.title, e.company].filter((s) => s.trim()).join(" · "),
            sub: [[e.start, e.end].filter((s) => s.trim()).join(" – "), plural(e.bullets.filter((b) => b.trim()).length, "point")]
              .filter(Boolean)
              .join("  ·  "),
          })}
          render={(e, update, isNew) => (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Job title" value={e.title} autoFocus={isNew} onChange={(v) => update({ title: v })} />
                <Field label="Company" value={e.company} onChange={(v) => update({ company: v })} />
                <Field label="Start" value={e.start} placeholder="Jan 2022" onChange={(v) => update({ start: v })} />
                <Field label="End" value={e.end} placeholder="Present" onChange={(v) => update({ end: v })} />
                <Field label="Location" value={e.location} placeholder="Pune / Remote" className="sm:col-span-2" onChange={(v) => update({ location: v })} />
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted">What you did and achieved</span>
                  <ImproveButton
                    text={e.bullets.filter((b) => b.trim()).join("\n")}
                    kind="experience bullets"
                    onDone={(t) => update({ bullets: cleanBullets(t) })}
                  />
                </div>
                <BulletsEditor label="Achievements" bullets={e.bullets} onChange={(bullets) => update({ bullets })} />
                <p className="text-xs text-muted">Start with a verb and add a number where you can: %, time saved, users, cost.</p>
              </div>
            </div>
          )}
        />,
      )}

      {card(
        "projects",
        cv.projects.length ? String(cv.projects.length) : undefined,
        <EntryList
          items={cv.projects}
          onChange={(projects) => onChange({ projects })}
          blank={BLANK.projects}
          addLabel="Add a project"
          noun="project"
          empty="Projects show what you can build. Add course labs, side projects or open-source work."
          summary={(p) => ({ title: p.name, sub: p.url })}
          render={(p, update, isNew) => (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Project name" value={p.name} autoFocus={isNew} onChange={(v) => update({ name: v })} />
                <Field label="Link" value={p.url} placeholder="github.com/you/project" onChange={(v) => update({ url: v })} />
              </div>
              <TextArea
                label="What it does and what you used"
                value={p.description}
                onChange={(v) => update({ description: v })}
                action={<ImproveButton text={p.description} kind="project description" onDone={(t) => update({ description: t })} />}
              />
            </div>
          )}
        />,
      )}

      {card(
        "education",
        cv.education.length ? String(cv.education.length) : undefined,
        <EntryList
          items={cv.education}
          onChange={(education) => onChange({ education })}
          blank={BLANK.education}
          addLabel="Add education"
          noun="education entry"
          empty="Add your degree or diploma."
          summary={(e) => ({ title: [e.degree, e.school].filter((s) => s.trim()).join(" · "), sub: [e.start, e.end].filter((s) => s.trim()).join(" – ") })}
          render={(e, update, isNew) => (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Degree" value={e.degree} placeholder="B.Tech, Computer Science" autoFocus={isNew} onChange={(v) => update({ degree: v })} />
              <Field label="School" value={e.school} onChange={(v) => update({ school: v })} />
              <Field label="Start" value={e.start} placeholder="2018" onChange={(v) => update({ start: v })} />
              <Field label="End" value={e.end} placeholder="2022" onChange={(v) => update({ end: v })} />
              <Field label="Details" value={e.details} placeholder="CGPA 8.4 / First class with distinction" className="sm:col-span-2" onChange={(v) => update({ details: v })} />
            </div>
          )}
        />,
      )}

      {card(
        "certifications",
        cv.certifications.length ? String(cv.certifications.length) : undefined,
        <EntryList
          items={cv.certifications}
          onChange={(certifications) => onChange({ certifications })}
          blank={BLANK.certifications}
          addLabel="Add a certification"
          noun="certification"
          empty="Your WebMagic certificates appear here automatically. Add others like AWS or CKA."
          summary={(c) => ({ title: c.name, sub: [c.issuer, c.date].filter((s) => s.trim()).join(" · ") })}
          render={(c, update, isNew) => (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Name" value={c.name} autoFocus={isNew} onChange={(v) => update({ name: v })} />
              <Field label="Issuer" value={c.issuer} onChange={(v) => update({ issuer: v })} />
              <Field label="Date" value={c.date} placeholder="Mar 2025" onChange={(v) => update({ date: v })} />
              <Field label="Verify link" value={c.url} onChange={(v) => update({ url: v })} />
            </div>
          )}
        />,
      )}

      {card(
        "links",
        cv.links.length ? String(cv.links.length) : undefined,
        <EntryList
          items={cv.links}
          onChange={(links) => onChange({ links })}
          blank={BLANK.links}
          addLabel="Add a link"
          noun="link"
          empty="Add LinkedIn, GitHub or a portfolio."
          summary={(l) => ({ title: l.label || l.url, sub: l.label ? l.url : "" })}
          render={(l, update, isNew) => (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[10rem_1fr]">
              <Field label="Label" value={l.label} placeholder="GitHub" autoFocus={isNew} onChange={(v) => update({ label: v })} />
              <Field label="URL" value={l.url} placeholder="github.com/you" onChange={(v) => update({ url: v })} />
            </div>
          )}
        />,
      )}
    </div>
  );
}
