import Link from "next/link";

import {
  createSectionAction,
  deleteLabAction,
  deleteLessonAction,
  deleteQuizAction,
  deleteReferenceDocAction,
  deleteSectionAction,
  moveSectionAction,
  moveSectionContentAction,
  type SectionContentRef,
} from "@/app/instructor/courses/actions";
import { AddContentControl } from "@/components/course-editor/add-content-control";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { ChevronDownIcon, ChevronUpIcon, PencilIcon, TrashIcon } from "@/components/ui/icons";
import {
  AttachedLab,
  AttachedLesson,
  AttachedQuiz,
  AttachedReferenceDoc,
  LibraryLab,
  LibraryLesson,
  LibraryQuiz,
  SectionDetail,
} from "@/lib/types";

const iconBtn =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-background hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted";
const dangerIconBtn =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400";
const editIconLink =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-accent/10 hover:text-accent";

function MoveButtons({
  disableUp,
  disableDown,
  onUp,
  onDown,
}: {
  disableUp: boolean;
  disableDown: boolean;
  onUp: () => Promise<void>;
  onDown: () => Promise<void>;
}) {
  return (
    <div className="flex items-center gap-0.5">
      <form action={onUp}>
        <SubmitButton disabled={disableUp} pendingLabel="…" ariaLabel="Move up" className={iconBtn}>
          <ChevronUpIcon />
        </SubmitButton>
      </form>
      <form action={onDown}>
        <SubmitButton disabled={disableDown} pendingLabel="…" ariaLabel="Move down" className={iconBtn}>
          <ChevronDownIcon />
        </SubmitButton>
      </form>
    </div>
  );
}

type EditorEntry =
  | { kind: "lesson"; item: AttachedLesson }
  | { kind: "quiz"; item: AttachedQuiz }
  | { kind: "lab"; item: AttachedLab };

function TypeBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
      {children}
    </span>
  );
}

export function SectionList({
  courseId,
  sections,
  labs,
  docs,
  libraryLessons,
  libraryLabs,
  libraryQuizzes,
}: {
  courseId: string;
  sections: SectionDetail[];
  labs: AttachedLab[];
  docs: AttachedReferenceDoc[];
  libraryLessons: LibraryLesson[];
  libraryLabs: LibraryLab[];
  libraryQuizzes: LibraryQuiz[];
}) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
      <h2 className="text-lg font-semibold">Curriculum</h2>

      <div className="flex flex-col gap-3">
        {sections.map((section, sectionIndex) => {
          const sectionLabs = labs.filter((lab) => lab.section_id === section.id);
          // Same merged order the public course page and lesson player use.
          const entries: EditorEntry[] = [
            ...section.lessons.map((item) => ({ kind: "lesson" as const, item })),
            ...section.quizzes.map((item) => ({ kind: "quiz" as const, item })),
            ...sectionLabs.map((item) => ({ kind: "lab" as const, item })),
          ].sort((a, b) => a.item.order - b.item.order);
          const refs: SectionContentRef[] = entries.map((e) => ({ kind: e.kind, id: e.item.id }));
          const sectionDocs = docs.filter((doc) => doc.section_id === section.id);
          const rowCount =
            section.lessons.length + section.quizzes.length + sectionLabs.length + sectionDocs.length;
          return (
            <div key={section.id} className="rounded-lg border border-border bg-background/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-medium">{section.title}</h3>
                <div className="flex items-center gap-0.5">
                  <MoveButtons
                    disableUp={sectionIndex === 0}
                    disableDown={sectionIndex === sections.length - 1}
                    onUp={moveSectionAction.bind(null, courseId, sections, section.id, "up")}
                    onDown={moveSectionAction.bind(null, courseId, sections, section.id, "down")}
                  />
                  <form action={deleteSectionAction.bind(null, courseId, section.id)}>
                    <ConfirmSubmitButton
                      ariaLabel="Delete section"
                      className={dangerIconBtn}
                      title={`Delete section "${section.title}"?`}
                      message="This cannot be undone."
                    >
                      <TrashIcon />
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </div>

              {rowCount > 0 && (
                <ul className="mt-2 flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border bg-surface">
                  {entries.map((entry, entryIndex) => {
                    if (entry.kind === "lesson") {
                      const lesson = entry.item;
                      return (
                    <li key={lesson.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-background/60">
                      <span className="min-w-0 truncate">
                        {lesson.title}{" "}
                        <span className="text-xs text-muted">
                          ({[lesson.video_url && "Video", lesson.body_content && "Text"].filter(Boolean).join(" + ") || "empty"}
                          {lesson.is_preview ? ", preview" : ""})
                        </span>
                      </span>
                      <div className="flex items-center gap-0.5">
                        <MoveButtons
                          disableUp={entryIndex === 0}
                          disableDown={entryIndex === entries.length - 1}
                          onUp={moveSectionContentAction.bind(null, courseId, section.id, refs, entryIndex, "up")}
                          onDown={moveSectionContentAction.bind(null, courseId, section.id, refs, entryIndex, "down")}
                        />
                        <Link href={`/instructor/content/lessons/${lesson.id}/edit`} aria-label="Edit lesson" className={editIconLink}>
                          <PencilIcon />
                        </Link>
                        <form action={deleteLessonAction.bind(null, courseId, section.id, lesson.id)}>
                          <SubmitButton ariaLabel="Detach lesson" className={dangerIconBtn}>
                            <TrashIcon />
                          </SubmitButton>
                        </form>
                      </div>
                    </li>
                      );
                    }
                    if (entry.kind === "quiz") {
                      const quiz = entry.item;
                      return (
                    <li key={quiz.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-background/60">
                      <span className="flex min-w-0 items-center gap-2">
                        <TypeBadge>Quiz</TypeBadge>
                        <span className="truncate">
                          {quiz.title}{" "}
                          <span className="text-xs text-muted">
                            ({quiz.question_count} question{quiz.question_count === 1 ? "" : "s"}
                            {quiz.is_preview ? ", preview" : ""})
                          </span>
                        </span>
                      </span>
                      <div className="flex items-center gap-0.5">
                        <MoveButtons
                          disableUp={entryIndex === 0}
                          disableDown={entryIndex === entries.length - 1}
                          onUp={moveSectionContentAction.bind(null, courseId, section.id, refs, entryIndex, "up")}
                          onDown={moveSectionContentAction.bind(null, courseId, section.id, refs, entryIndex, "down")}
                        />
                        <Link href={`/instructor/content/quizzes/${quiz.id}/edit`} aria-label="Edit quiz" className={editIconLink}>
                          <PencilIcon />
                        </Link>
                        <form action={deleteQuizAction.bind(null, courseId, section.id, quiz.id)}>
                          <SubmitButton ariaLabel="Detach quiz" className={dangerIconBtn}>
                            <TrashIcon />
                          </SubmitButton>
                        </form>
                      </div>
                    </li>
                      );
                    }
                    const lab = entry.item;
                    return (
                    <li key={lab.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-background/60">
                      <span className="flex min-w-0 items-center gap-2">
                        <TypeBadge>Lab</TypeBadge>
                        <span className="truncate">
                          {lab.title}
                          {lab.is_preview && <span className="text-xs text-muted"> (preview)</span>}
                        </span>
                      </span>
                      <div className="flex items-center gap-0.5">
                        <MoveButtons
                          disableUp={entryIndex === 0}
                          disableDown={entryIndex === entries.length - 1}
                          onUp={moveSectionContentAction.bind(null, courseId, section.id, refs, entryIndex, "up")}
                          onDown={moveSectionContentAction.bind(null, courseId, section.id, refs, entryIndex, "down")}
                        />
                        <Link href={`/instructor/content/labs/${lab.id}/edit`} aria-label="Edit lab" className={editIconLink}>
                          <PencilIcon />
                        </Link>
                        <form action={deleteLabAction.bind(null, courseId, lab.id)}>
                          <SubmitButton ariaLabel="Detach lab" className={dangerIconBtn}>
                            <TrashIcon />
                          </SubmitButton>
                        </form>
                      </div>
                    </li>
                    );
                  })}
                  {sectionDocs.map((doc) => (
                    <li key={doc.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-background/60">
                      <span className="flex min-w-0 items-center gap-2">
                        <TypeBadge>Doc</TypeBadge>
                        <span className="truncate">
                          {doc.title} <span className="text-xs text-muted">({doc.file_type})</span>
                        </span>
                      </span>
                      <div className="flex items-center gap-0.5">
                        <Link href={`/instructor/content/reference-docs/${doc.id}/edit`} aria-label="Edit document" className={editIconLink}>
                          <PencilIcon />
                        </Link>
                        <form action={deleteReferenceDocAction.bind(null, courseId, doc.id)}>
                          <SubmitButton ariaLabel="Detach document" className={dangerIconBtn}>
                            <TrashIcon />
                          </SubmitButton>
                        </form>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-2">
                <AddContentControl
                  courseId={courseId}
                  sectionId={section.id}
                  libraryLessons={libraryLessons}
                  libraryLabs={libraryLabs}
                  libraryQuizzes={libraryQuizzes}
                />
              </div>
            </div>
          );
        })}
      </div>

      <details>
        <summary className="cursor-pointer text-sm text-muted">Add section</summary>
        <form action={createSectionAction.bind(null, courseId)} className="mt-2 flex gap-2">
          <input name="title" placeholder="Section title" required className="rounded-md border border-border bg-surface px-3 py-2" />
          <SubmitButton className="rounded-md border border-border px-3 py-1 hover:bg-background text-sm">Add</SubmitButton>
        </form>
      </details>
    </section>
  );
}
