import { LabPublic, SectionPublic } from "@/lib/types";

export type CurriculumItem = {
  kind: "lesson" | "quiz" | "lab";
  id: string;
  title: string;
  order: number;
  sectionId: string | null;
  sectionTitle: string | null;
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
  const sectionItems = sections.flatMap((section) => {
    const items: CurriculumItem[] = [
      ...section.lessons.map((l) => ({
        kind: "lesson" as const,
        id: l.id,
        title: l.title,
        order: l.order,
        sectionId: section.id,
        sectionTitle: section.title,
      })),
      ...section.quizzes.map((q) => ({
        kind: "quiz" as const,
        id: q.id,
        title: q.title,
        order: q.order,
        sectionId: section.id,
        sectionTitle: section.title,
      })),
      ...labs
        .filter((lab) => lab.section_id === section.id)
        .map((lab) => ({
          kind: "lab" as const,
          id: lab.id,
          title: lab.title,
          order: lab.order,
          sectionId: section.id,
          sectionTitle: section.title,
        })),
    ];
    return items.sort((a, b) => a.order - b.order);
  });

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
    }));

  return [...sectionItems, ...unassignedLabs];
}

export function curriculumItemHref(slug: string, item: CurriculumItem): string {
  if (item.kind === "quiz") return `/courses/${slug}/quizzes/${item.id}`;
  if (item.kind === "lab") return `/courses/${slug}/labs/${item.id}`;
  return `/courses/${slug}/lessons/${item.id}`;
}
