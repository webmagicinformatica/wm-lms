import { SectionPublic } from "@/lib/types";

export type CurriculumItem = {
  kind: "lesson" | "quiz";
  id: string;
  title: string;
  order: number;
  sectionId: string;
  sectionTitle: string;
};

/**
 * Flattens a course's sections into one ordered list of lesson/quiz items
 * (each section's own lessons+quizzes sorted together by their attachment
 * `order`, sections themselves already ordered by the backend) so prev/next
 * navigation on the lesson and quiz viewer pages moves through the whole
 * curriculum, not just lessons.
 */
export function flattenCurriculum(sections: SectionPublic[]): CurriculumItem[] {
  return sections.flatMap((section) => {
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
    ];
    return items.sort((a, b) => a.order - b.order);
  });
}

export function curriculumItemHref(slug: string, item: CurriculumItem): string {
  return item.kind === "quiz" ? `/courses/${slug}/quizzes/${item.id}` : `/courses/${slug}/lessons/${item.id}`;
}
