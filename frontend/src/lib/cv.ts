/** CV maker types (backend app/services/cv.py EMPTY_CV). */

export type CvData = {
  full_name: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  links: { label: string; url: string }[];
  summary: string;
  skills: string[];
  experience: { title: string; company: string; location: string; start: string; end: string; bullets: string[] }[];
  education: { degree: string; school: string; start: string; end: string; details: string }[];
  certifications: { name: string; issuer: string; date: string; url: string }[];
  projects: { name: string; description: string; url: string }[];
};

export type CvTheme = "modern" | "classic" | "minimal" | "two-column";

export const THEMES: { id: CvTheme; name: string; note: string }[] = [
  { id: "modern", name: "Modern", note: "Coloured header, clean sections" },
  { id: "classic", name: "Classic", note: "Serif, traditional and formal" },
  { id: "minimal", name: "Minimal", note: "Lots of white space, ATS-friendly" },
  { id: "two-column", name: "Two-column", note: "Skills and details in a sidebar" },
];

export type CvResponse = {
  data: CvData;
  theme: CvTheme;
  saved: boolean;
  source_file_name: string | null;
  auto: { verified_skills: string[]; certifications: CvData["certifications"] };
};
