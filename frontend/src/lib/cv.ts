/** CV builder types and helpers (backend app/services/cv.py EMPTY_CV). */

export type CvExperience = { title: string; company: string; location: string; start: string; end: string; bullets: string[] };
export type CvEducation = { degree: string; school: string; start: string; end: string; details: string };
export type CvCertification = { name: string; issuer: string; date: string; url: string };
export type CvProject = { name: string; description: string; url: string };
export type CvLink = { label: string; url: string };

export type CvData = {
  full_name: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  links: CvLink[];
  summary: string;
  skills: string[];
  experience: CvExperience[];
  education: CvEducation[];
  certifications: CvCertification[];
  projects: CvProject[];
  /** Look of the CV. Older saved CVs and the parser leave it out; accent "" = the template's colour. */
  style?: { accent: string };
};

export type CvTheme = "modern" | "classic" | "minimal" | "two-column" | "executive" | "compact";

/** The templates (keys must match THEMES in backend app/api/routes/cv.py). */
export const THEMES: { id: CvTheme; name: string; note: string; accent: string }[] = [
  { id: "modern", name: "Modern", note: "Clean sans-serif with a confident accent", accent: "#2563eb" },
  { id: "classic", name: "Classic", note: "Centred serif, timeless and formal", accent: "#1f2937" },
  { id: "executive", name: "Executive", note: "Serif headings for senior roles", accent: "#9f1239" },
  { id: "minimal", name: "Minimal", note: "Side headings and generous white space", accent: "#0f766e" },
  { id: "two-column", name: "Two-column", note: "Skills and details in a side column", accent: "#1e3a5f" },
  { id: "compact", name: "Compact", note: "Dense, fits a long career on 2 pages", accent: "#4338ca" },
];

/** Accent swatches offered in the builder: dark enough for print and contrast on white. */
export const ACCENTS: { hex: string; name: string }[] = [
  { hex: "#2563eb", name: "Blue" },
  { hex: "#1e3a5f", name: "Navy" },
  { hex: "#0f766e", name: "Teal" },
  { hex: "#4338ca", name: "Indigo" },
  { hex: "#9f1239", name: "Burgundy" },
  { hex: "#1f2937", name: "Charcoal" },
];

export function themeInfo(theme: CvTheme) {
  return THEMES.find((t) => t.id === theme) ?? THEMES[0];
}

/** The colour a CV renders with: the saved accent, else the template's own. */
export function accentFor(cv: CvData, theme: CvTheme): string {
  const a = cv.style?.accent ?? "";
  return /^#[0-9a-fA-F]{6}$/.test(a) ? a : themeInfo(theme).accent;
}

export type CvResponse = {
  data: CvData;
  theme: CvTheme;
  saved: boolean;
  source_file_name: string | null;
  auto: { verified_skills: string[]; certifications: CvCertification[] };
};

/** Blank rows for the editor's "Add" buttons. */
export const BLANK = {
  links: (): CvLink => ({ label: "", url: "" }),
  experience: (): CvExperience => ({ title: "", company: "", location: "", start: "", end: "", bullets: [""] }),
  education: (): CvEducation => ({ degree: "", school: "", start: "", end: "", details: "" }),
  certifications: (): CvCertification => ({ name: "", issuer: "", date: "", url: "" }),
  projects: (): CvProject => ({ name: "", description: "", url: "" }),
};

export type CvSectionId =
  | "personal"
  | "summary"
  | "skills"
  | "experience"
  | "projects"
  | "education"
  | "certifications"
  | "links";

/** One CV strength check: what it is worth and how to fix it (same ideas as
 * backend services/career_tools.format_checks, computed live in the browser). */
export type CvCheck = { id: string; label: string; fix: string; points: number; ok: boolean; section: CvSectionId };

const hasText = (s: string | undefined) => Boolean(s && s.trim());

export function cvChecks(cv: CvData): CvCheck[] {
  const exp = cv.experience.filter((e) => hasText(e.title) || hasText(e.company));
  const bullets = exp.flatMap((e) => e.bullets.filter(hasText));
  const withNumbers = bullets.filter((b) => /\d/.test(b)).length;
  const summary = cv.summary.trim().length;
  const skills = cv.skills.filter(hasText).length;
  const projects = cv.projects.filter((p) => hasText(p.name)).length;
  return [
    {
      id: "contact",
      label: "Name, email and phone",
      fix: "Add your name, email and phone so recruiters can reach you.",
      points: 15,
      ok: hasText(cv.full_name) && hasText(cv.email) && hasText(cv.phone),
      section: "personal",
    },
    {
      id: "headline",
      label: "A headline",
      fix: "Add a headline with the role you want, e.g. \"DevOps Engineer\".",
      points: 5,
      ok: hasText(cv.headline),
      section: "personal",
    },
    {
      id: "summary",
      label: "A 2-4 line summary",
      fix:
        summary > 700
          ? "Shorten your summary to 2-4 lines (under ~600 characters)."
          : "Write a 2-4 line summary naming the role you want and your strongest skills.",
      points: 15,
      ok: summary >= 120 && summary <= 700,
      section: "summary",
    },
    {
      id: "skills",
      label: "5 or more skills",
      fix: `List at least 5 skills (you have ${skills}): ATS filters match keywords here.`,
      points: 10,
      ok: skills >= 5,
      section: "skills",
    },
    {
      id: "experience",
      label: "Work experience or 2 projects",
      fix: "Add your work experience, or at least 2 projects if you're starting out.",
      points: 15,
      ok: exp.length > 0 || projects >= 2,
      section: exp.length || !projects ? "experience" : "projects",
    },
    {
      id: "bullets",
      label: "2+ bullet points per role",
      fix: "Describe each role with 3-5 bullet points of what you did and achieved.",
      points: 10,
      ok: exp.length > 0 && exp.every((e) => e.bullets.filter(hasText).length >= 2),
      section: "experience",
    },
    {
      id: "numbers",
      label: "Numbers in your bullets",
      fix: "Add numbers to your bullets (%, time saved, users, cost) so results are measurable.",
      points: 10,
      ok: bullets.length > 0 && withNumbers >= Math.max(1, Math.floor(bullets.length / 4)),
      section: "experience",
    },
    {
      id: "dates",
      label: "Dates on every role",
      fix: "Give start and end dates (month and year) for every role.",
      points: 10,
      ok: exp.length > 0 && exp.every((e) => hasText(e.start) && hasText(e.end)),
      section: "experience",
    },
    {
      id: "education",
      label: "Education",
      fix: "Add your education: many job filters need a degree field.",
      points: 5,
      ok: cv.education.some((e) => hasText(e.degree) || hasText(e.school)),
      section: "education",
    },
    {
      id: "links",
      label: "A LinkedIn or GitHub link",
      fix: "Add your LinkedIn or GitHub link so recruiters can see more of your work.",
      points: 5,
      ok: cv.links.some((l) => hasText(l.url)),
      section: "links",
    },
  ];
}

export function cvScore(checks: CvCheck[]): number {
  return checks.reduce((n, c) => n + (c.ok ? c.points : 0), 0);
}

/** True when the CV has nothing beyond the starter details (name, email, verified extras). */
export function looksEmpty(cv: CvData): boolean {
  return !cv.summary.trim() && cv.experience.length === 0 && cv.education.length === 0 && cv.projects.length === 0;
}
