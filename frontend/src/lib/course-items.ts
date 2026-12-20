/**
 * How a course's size and a learner's progress read everywhere (P10-25/26, owner 20 Dec 2026): lessons, labs and
 * quizzes all count. Sizes read "12 lessons · 5 labs · 3 quizzes" (zero parts left out); progress is one combined
 * percent with the split "6/12 lessons · 2/5 labs" where there is room. The backend rule lives in
 * backend/app/services/course_progress.py.
 */

export type ItemCounts = { lessons: number; labs: number; quizzes: number };

const NOUNS: [keyof ItemCounts, "lesson" | "lab" | "quiz"][] = [
  ["lessons", "lesson"],
  ["labs", "lab"],
  ["quizzes", "quiz"],
];

function word(n: number, one: string): string {
  return n === 1 ? one : one === "quiz" ? "quizzes" : `${one}s`;
}

export function countWord(n: number, one: "lesson" | "lab" | "quiz"): string {
  return `${n} ${word(n, one)}`;
}

export function totalItems(c: ItemCounts): number {
  return c.lessons + c.labs + c.quizzes;
}

/** "12 lessons · 5 labs · 3 quizzes"; parts that are zero are left out ("" when the course is empty). */
export function itemSummary(c: ItemCounts, sep = " · "): string {
  return NOUNS.filter(([key]) => c[key] > 0)
    .map(([key, one]) => countWord(c[key], one))
    .join(sep);
}

/** "6/12 lessons · 2/5 labs · 0/3 quizzes"; kinds the course doesn't have are left out. */
export function progressSummary(done: ItemCounts, total: ItemCounts, sep = " · "): string {
  return NOUNS.filter(([key]) => total[key] > 0)
    .map(([key, one]) => `${Math.min(done[key], total[key])}/${total[key]} ${word(total[key], one)}`)
    .join(sep);
}

export function itemPercent(done: ItemCounts, total: ItemCounts): number {
  const all = totalItems(total);
  return all > 0 ? Math.min(100, Math.round((totalItems(done) / all) * 100)) : 0;
}

/** Totals of a catalog course item (lesson_count, lab_count, quiz_count). */
export function courseTotals(course: { lesson_count: number; lab_count?: number; quiz_count?: number }): ItemCounts {
  return { lessons: course.lesson_count, labs: course.lab_count ?? 0, quizzes: course.quiz_count ?? 0 };
}

/** What the learner has done in a catalog course item, or null when the endpoint didn't compute it. */
export function courseDone(course: {
  completed_lesson_count: number | null;
  completed_lab_count?: number | null;
  completed_quiz_count?: number | null;
}): ItemCounts | null {
  if (course.completed_lesson_count === null || course.completed_lesson_count === undefined) return null;
  return {
    lessons: course.completed_lesson_count,
    labs: course.completed_lab_count ?? 0,
    quizzes: course.completed_quiz_count ?? 0,
  };
}

/** Done and total items of a dashboard enrollment summary (/api/student/enrollment-summaries). */
export function summaryCounts(e: {
  lesson_count: number;
  lab_count?: number;
  quiz_count?: number;
  completed_count: number;
  completed_labs?: number;
  completed_quizzes?: number;
}): { done: ItemCounts; total: ItemCounts } {
  return {
    done: { lessons: e.completed_count, labs: e.completed_labs ?? 0, quizzes: e.completed_quizzes ?? 0 },
    total: { lessons: e.lesson_count, labs: e.lab_count ?? 0, quizzes: e.quiz_count ?? 0 },
  };
}
