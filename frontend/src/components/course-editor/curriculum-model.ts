import { AttachedLab, AttachedLesson, AttachedQuiz, AttachedReferenceDoc, CourseDetail } from "@/lib/types";

/**
 * Plain-data view of a course's curriculum for the course editor's
 * Curriculum tab: the tree on the left (a client component, so it gets
 * serializable rows rather than the raw API shapes) and the selection
 * lookup for the edit pane on the right.
 *
 * Selection lives in the `?item=` search param as "<kind>:<id>", where kind
 * is section | lesson | quiz | lab | doc.
 */

export type EntryKind = "lesson" | "quiz" | "lab";
export type ItemKind = EntryKind | "doc" | "section";

export type TreeIcon = "video" | "text" | "quiz" | "lab" | "doc";

export type TreeRow = {
  key: string;
  kind: EntryKind | "doc";
  id: string;
  title: string;
  meta: string;
  icon: TreeIcon;
  typeLabel: string;
  preview: boolean;
};

export type TreeSection = {
  key: string;
  id: string;
  title: string;
  /** Lessons/quizzes/labs in their shared (mixed) order -- the reorderable part. */
  entries: TreeRow[];
  /** Reference docs attached to the section (shown after the entries, not reorderable). */
  docs: TreeRow[];
};

export type CurriculumTreeData = {
  sections: TreeSection[];
  /** Labs/docs attached to the course but to no section. */
  unassigned: TreeRow[];
  itemCount: number;
};

export function itemKey(kind: ItemKind, id: string) {
  return `${kind}:${id}`;
}

export function parseItemKey(raw: string | undefined): { kind: ItemKind; id: string } | null {
  if (!raw) return null;
  const [kind, id] = raw.split(":", 2);
  if (!id || !["section", "lesson", "quiz", "lab", "doc"].includes(kind)) return null;
  return { kind: kind as ItemKind, id };
}

function minutes(seconds: number | null | undefined) {
  return seconds ? `${Math.max(1, Math.round(seconds / 60))} min` : "";
}

type Entry =
  | { kind: "lesson"; item: AttachedLesson }
  | { kind: "quiz"; item: AttachedQuiz }
  | { kind: "lab"; item: AttachedLab };

/** Same merged order the public course page and lesson player use. */
export function sectionEntries(section: CourseDetail["sections"][number], labs: AttachedLab[]): Entry[] {
  return [
    ...section.lessons.map((item) => ({ kind: "lesson" as const, item })),
    ...section.quizzes.map((item) => ({ kind: "quiz" as const, item })),
    ...labs.filter((lab) => lab.section_id === section.id).map((item) => ({ kind: "lab" as const, item })),
  ].sort((a, b) => a.item.order - b.item.order);
}

function entryRow(entry: Entry): TreeRow {
  if (entry.kind === "lesson") {
    const lesson = entry.item;
    const formats = [lesson.video_url && "Video", lesson.body_content && "Text"].filter(Boolean).join(" + ");
    return {
      key: itemKey("lesson", lesson.id),
      kind: "lesson",
      id: lesson.id,
      title: lesson.title,
      meta: minutes(lesson.duration_seconds) || formats || "Empty",
      icon: lesson.video_url ? "video" : "text",
      typeLabel: lesson.video_url ? "Video lesson" : "Text lesson",
      preview: lesson.is_preview,
    };
  }
  if (entry.kind === "quiz") {
    const quiz = entry.item;
    return {
      key: itemKey("quiz", quiz.id),
      kind: "quiz",
      id: quiz.id,
      title: quiz.title,
      meta: `${quiz.question_count} Q${quiz.question_count === 1 ? "" : "s"}`,
      icon: "quiz",
      typeLabel: "Quiz",
      preview: quiz.is_preview,
    };
  }
  return labRow(entry.item);
}

function labRow(lab: AttachedLab): TreeRow {
  return {
    key: itemKey("lab", lab.id),
    kind: "lab",
    id: lab.id,
    title: lab.title,
    meta: minutes(lab.duration_seconds),
    icon: "lab",
    typeLabel: "Lab",
    preview: lab.is_preview ?? false,
  };
}

function docRow(doc: AttachedReferenceDoc): TreeRow {
  return {
    key: itemKey("doc", doc.id),
    kind: "doc",
    id: doc.id,
    title: doc.title,
    meta: doc.file_type.toUpperCase(),
    icon: "doc",
    typeLabel: "Document",
    preview: false,
  };
}

export function buildCurriculumTree(course: CourseDetail): CurriculumTreeData {
  const sections = course.sections.map((section) => ({
    key: itemKey("section", section.id),
    id: section.id,
    title: section.title,
    entries: sectionEntries(section, course.labs).map(entryRow),
    docs: course.reference_documents.filter((doc) => doc.section_id === section.id).map(docRow),
  }));
  const unassigned = [
    ...course.labs.filter((lab) => !lab.section_id).map(labRow),
    ...course.reference_documents.filter((doc) => !doc.section_id).map(docRow),
  ];
  const itemCount =
    sections.reduce((total, s) => total + s.entries.length + s.docs.length, 0) + unassigned.length;
  return { sections, unassigned, itemCount };
}
