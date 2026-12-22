import { LabPublic, LessonPublic, QuizSummaryPublic, SectionPublic } from "@/lib/types";

export type CurriculumItem = {
  kind: "lesson" | "quiz" | "lab";
  id: string;
  title: string;
  order: number;
  sectionId: string | null;
  sectionTitle: string | null;
  /** Free preview: open to visitors who aren't enrolled (the sidebar's lock rule). */
  isPreview?: boolean;
};

/**
 * Flattens a course's sections (+ its labs, which aren't nested inside
 * SectionPublic -- a Lab attaches to a Course and only optionally to one of
 * its sections, see CourseLabAttachment) into one ordered list of
 * lesson/quiz/lab items, so prev/next navigation on the lesson/quiz/lab
 * viewer pages moves through the whole curriculum. Section-scoped items are
 * sorted together by their attachment `order` within each section (sections
 * themselves already ordered by the backend); labs with no section trail at
 * the end, matching the "Additional Labs" bucket shown on the course page.
 */
export function flattenCurriculum(sections: SectionPublic[], labs: LabPublic[] = []): CurriculumItem[] {
  const sectionItems = sections.flatMap((section) =>
    sectionEntries(section, labs).map((entry) => ({
      kind: entry.kind,
      id: entry.item.id,
      title: entry.item.title,
      order: entry.item.order,
      sectionId: section.id,
      sectionTitle: section.title,
      isPreview: Boolean(entry.item.is_preview),
    })),
  );

  const unassignedLabs = labs
    .filter((lab) => !lab.section_id)
    .sort((a, b) => a.order - b.order)
    .map((lab) => ({
      kind: "lab" as const,
      id: lab.id,
      title: lab.title,
      order: lab.order,
      sectionId: null,
      sectionTitle: null,
      isPreview: Boolean(lab.is_preview),
    }));

  return [...sectionItems, ...unassignedLabs];
}

export type SectionEntry =
  | { kind: "lesson"; item: LessonPublic }
  | { kind: "quiz"; item: QuizSummaryPublic }
  | { kind: "lab"; item: LabPublic };

/**
 * One section's lessons, quizzes and labs merged into the order the
 * instructor set (each attachment's `order`), so a lab sits right after the
 * lecture it belongs to and a closing quiz comes last. Every curriculum list
 * (course page, lesson sidebar, prev/next) goes through this so they agree.
 */
export function sectionEntries(section: SectionPublic, labs: LabPublic[] = []): SectionEntry[] {
  const entries: SectionEntry[] = [
    ...section.lessons.map((item) => ({ kind: "lesson" as const, item })),
    ...section.quizzes.map((item) => ({ kind: "quiz" as const, item })),
    ...labs.filter((lab) => lab.section_id === section.id).map((item) => ({ kind: "lab" as const, item })),
  ];
  // Stable sort: equal orders keep lessons, then quizzes, then labs.
  return entries.sort((a, b) => a.item.order - b.item.order);
}

export function curriculumItemHref(slug: string, item: CurriculumItem): string {
  if (item.kind === "quiz") return `/courses/${slug}/quizzes/${item.id}`;
  if (item.kind === "lab") return `/courses/${slug}/labs/${item.id}`;
  return `/courses/${slug}/lessons/${item.id}`;
}

/** What the video player needs to offer the next item ("Next" button, "Up next" card). */
export type PlayerNext = {
  href: string;
  title: string;
  kind: CurriculumItem["kind"];
  /** Not enrolled and not a free preview: the link opens the usual "Enrollment required" page. */
  locked: boolean;
};

export function playerNext(slug: string, item: CurriculumItem | null, wholeCourseUnlocked: boolean): PlayerNext | null {
  if (!item) return null;
  return {
    href: curriculumItemHref(slug, item),
    title: item.title,
    kind: item.kind,
    locked: !wholeCourseUnlocked && !item.isPreview,
  };
}
