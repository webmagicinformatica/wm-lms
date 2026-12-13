import Link from "next/link";

import {
  addLabResourceAction,
  addLessonResourceAction,
  addQuizQuestionAction,
  addQuizResourceAction,
} from "@/app/instructor/content/actions";
import {
  deleteLabAction,
  deleteLessonAction,
  deleteQuizAction,
  deleteReferenceDocAction,
  deleteSectionAction,
  moveSectionAction,
  moveSectionContentAction,
  renameSectionAction,
  type SectionContentRef,
} from "@/app/instructor/courses/actions";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { AddContentControl } from "@/components/course-editor/add-content-control";
import {
  LabDetailsForm,
  LessonDetailsForm,
  QuizDetailsForm,
  ReferenceDocDetailsForm,
  ResourceAddForm,
  ReturnToInput,
} from "@/components/course-editor/content-item-forms";
import { itemKey, parseItemKey, sectionEntries } from "@/components/course-editor/curriculum-model";
import { LabResourceList } from "@/components/course-editor/lab-resource-list";
import { LessonResourceList } from "@/components/course-editor/lesson-resource-list";
import { PaneHeading } from "@/components/course-editor/pane-heading";
import { QuizQuestionForm } from "@/components/course-editor/quiz-question-form";
import { QuizQuestionList } from "@/components/course-editor/quiz-question-list";
import { QuizResourceList } from "@/components/course-editor/quiz-resource-list";
import { LessonAIPanel } from "@/components/course-editor/ai/lesson-ai-panel";
import { ChevronDownIcon, ChevronUpIcon, ExternalLinkIcon } from "@/components/ui/icons";
import { SubmitButton } from "@/components/ui/submit-button";
import { apiFetch } from "@/lib/api-client";
import type { CourseAI, LessonProposal } from "@/lib/course-studio";
import {
  CourseDetail,
  LibraryLab,
  LibraryLabDetail,
  LibraryLesson,
  LibraryLessonDetail,
  LibraryQuiz,
  LibraryReferenceDoc,
  QuizDetail,
} from "@/lib/types";

const toolBtn =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-border px-3 text-sm text-foreground transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40";
const card = "flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm";

/** A short fingerprint of a lesson's saved fields (djb2 hash). */
function contentKey(lesson: { title: string; video_url: string | null; body_content: string | null; duration_seconds: number | null }) {
  const text = `${lesson.title}\u0000${lesson.video_url ?? ""}\u0000${lesson.duration_seconds ?? ""}\u0000${lesson.body_content ?? ""}`;
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  return `${lesson.title.length}-${hash >>> 0}`;
}

async function tryFetch<T>(path: string): Promise<T | null> {
  try {
    return await apiFetch<T>(path);
  } catch {
    return null;
  }
}

function MoveButtons({
  disableUp,
  disableDown,
  onUp,
  onDown,
  returnTo,
}: {
  disableUp: boolean;
  disableDown: boolean;
  onUp: (formData: FormData) => Promise<void>;
  onDown: (formData: FormData) => Promise<void>;
  returnTo: string;
}) {
  return (
    <>
      <form action={onUp}>
        <ReturnToInput value={returnTo} />
        <SubmitButton disabled={disableUp} pendingLabel="Moving…" className={toolBtn}>
          <ChevronUpIcon className="h-4 w-4" /> Move up
        </SubmitButton>
      </form>
      <form action={onDown}>
        <ReturnToInput value={returnTo} />
        <SubmitButton disabled={disableDown} pendingLabel="Moving…" className={toolBtn}>
          <ChevronDownIcon className="h-4 w-4" /> Move down
        </SubmitButton>
      </form>
    </>
  );
}

function Shell({
  itemKey: key,
  eyebrow,
  title,
  note,
  toolbar,
  children,
}: {
  itemKey: string;
  eyebrow?: string;
  title: string;
  note?: React.ReactNode;
  toolbar?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section aria-label="Edit selected item" className="flex min-w-0 flex-col gap-4">
      <div className={card}>
        <div className="min-w-0">
          {eyebrow && <p className="text-xs text-muted">{eyebrow}</p>}
          <PaneHeading itemKey={key}>{title}</PaneHeading>
          {note && <p className="mt-1 text-xs text-muted">{note}</p>}
        </div>
        {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
      </div>
      {children}
    </section>
  );
}

function Panel({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className={card}>
      <h3 className="text-sm font-semibold">{title}</h3>
      {description && <p className="text-sm text-muted">{description}</p>}
      {children}
    </section>
  );
}

/**
 * Right pane of the Curriculum tab: edits whatever `?item=` selects -- a
 * section (rename, reorder, delete, add content) or one lesson / quiz / lab /
 * document (its content-library edit form, resources, quiz questions, plus
 * move and remove-from-course). Every form posts a `return_to` back to this
 * same selection.
 */
export async function CurriculumItemPane({
  course,
  item,
  editPath,
  libraryLessons,
  libraryLabs,
  libraryQuizzes,
  ai = null,
}: {
  course: CourseDetail;
  item: string | undefined;
  editPath: string;
  libraryLessons: LibraryLesson[];
  libraryLabs: LibraryLab[];
  libraryQuizzes: LibraryQuiz[];
  /** The course's AI state (admin, studio on); null hides the lesson AI panel. */
  ai?: CourseAI | null;
}) {
  const selection = parseItemKey(item);
  const curriculumPath = `${editPath}?tab=curriculum`;

  if (!selection) {
    return (
      <Shell itemKey="" title="Nothing selected">
        <p className="rounded-lg border border-dashed border-border p-6 text-sm text-muted">
          Select a section or an item in the curriculum to edit it here. Select a section to add
          lessons, labs and quizzes to it.
        </p>
      </Shell>
    );
  }

  const key = itemKey(selection.kind, selection.id);
  const returnTo = `${curriculumPath}&item=${encodeURIComponent(key)}`;
  const notFound = (
    <Shell itemKey={key} title="Item not found">
      <p className="rounded-lg border border-dashed border-border p-6 text-sm text-muted">
        This item is no longer part of the course. Pick another one from the curriculum.
      </p>
    </Shell>
  );

  // --- Section ---
  if (selection.kind === "section") {
    const sectionIndex = course.sections.findIndex((s) => s.id === selection.id);
    const section = course.sections[sectionIndex];
    if (!section) return notFound;
    const itemCount =
      sectionEntries(section, course.labs).length +
      course.reference_documents.filter((d) => d.section_id === section.id).length;
    return (
      <Shell
        itemKey={key}
        eyebrow={`Section ${sectionIndex + 1} of ${course.sections.length}`}
        title={section.title}
        note={`${itemCount} item${itemCount === 1 ? "" : "s"}`}
        toolbar={
          <>
            <MoveButtons
              disableUp={sectionIndex === 0}
              disableDown={sectionIndex === course.sections.length - 1}
              onUp={moveSectionAction.bind(null, course.id, course.sections, section.id, "up")}
              onDown={moveSectionAction.bind(null, course.id, course.sections, section.id, "down")}
              returnTo={returnTo}
            />
            <form action={deleteSectionAction.bind(null, course.id, section.id)} className="sm:ml-auto">
              <ReturnToInput value={curriculumPath} />
              <ConfirmSubmitButton
                title={`Delete "${section.title}"?`}
                message={
                  itemCount > 0
                    ? `The section's ${itemCount} item(s) are detached from this course but stay in your content library. This can't be undone.`
                    : "This removes the empty section. This can't be undone."
                }
                confirmLabel="Delete section"
                className={`${toolBtn} border-danger/40 text-danger hover:bg-danger/10`}
              >
                Delete section
              </ConfirmSubmitButton>
            </form>
          </>
        }
      >
        <Panel title="Section title">
          <form action={renameSectionAction.bind(null, course.id, section.id)} className="flex flex-col gap-2 sm:flex-row">
            <ReturnToInput value={returnTo} />
            <label className="sr-only" htmlFor="section-title-input">
              Section title
            </label>
            <input
              id="section-title-input"
              name="title"
              defaultValue={section.title}
              required
              className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            />
            <SubmitButton className="min-h-10 shrink-0 rounded-md bg-accent px-3 text-sm text-accent-foreground hover:bg-accent-hover">
              Rename
            </SubmitButton>
          </form>
        </Panel>
        <Panel
          title="Add content"
          description="Create a new lesson, lab or quiz in this section, or attach one from your content library."
        >
          <AddContentControl
            courseId={course.id}
            sectionId={section.id}
            libraryLessons={libraryLessons}
            libraryLabs={libraryLabs}
            libraryQuizzes={libraryQuizzes}
          />
        </Panel>
      </Shell>
    );
  }

  // --- Document ---
  if (selection.kind === "doc") {
    const attached = course.reference_documents.find((d) => d.id === selection.id);
    const doc = attached ? await tryFetch<LibraryReferenceDoc>(`/api/content/reference-docs/${selection.id}`) : null;
    if (!attached || !doc) return notFound;
    const section = course.sections.find((s) => s.id === attached.section_id);
    return (
      <Shell
        itemKey={key}
        eyebrow={section ? `Document · ${section.title}` : "Document · not in a section"}
        title={doc.title}
        note={doc.attachment_count > 1 ? `Shared: used in ${doc.attachment_count} courses -- edits apply everywhere.` : undefined}
        toolbar={
          <>
            <Link href={`/instructor/content/reference-docs/${doc.id}/edit`} className={toolBtn}>
              <ExternalLinkIcon className="h-4 w-4" /> Open in content library
            </Link>
            <form action={deleteReferenceDocAction.bind(null, course.id, doc.id)} className="sm:ml-auto">
              <ReturnToInput value={section ? `${curriculumPath}&item=section:${section.id}` : curriculumPath} />
              <ConfirmSubmitButton
                title="Remove this document from the course?"
                message="It stays in your content library and in any other course using it."
                confirmLabel="Remove"
                pendingLabel="Removing…"
                className={`${toolBtn} border-danger/40 text-danger hover:bg-danger/10`}
              >
                Remove from course…
              </ConfirmSubmitButton>
            </form>
          </>
        }
      >
        <ReferenceDocDetailsForm doc={doc} returnTo={returnTo} idPrefix="pane-doc" />
      </Shell>
    );
  }

  // --- Lesson / quiz / lab ---
  let sectionIndex = -1;
  let entryIndex = -1;
  let entryCount = 0;
  let refs: SectionContentRef[] = [];
  course.sections.forEach((section, i) => {
    const entries = sectionEntries(section, course.labs);
    const index = entries.findIndex((e) => e.kind === selection.kind && e.item.id === selection.id);
    if (index >= 0) {
      sectionIndex = i;
      entryIndex = index;
      entryCount = entries.length;
      refs = entries.map((e) => ({ kind: e.kind, id: e.item.id }));
    }
  });
  const section = course.sections[sectionIndex];
  const unassignedLab =
    selection.kind === "lab" ? course.labs.find((l) => l.id === selection.id && !l.section_id) : undefined;
  if (!section && !unassignedLab) return notFound;

  const kindLabel = selection.kind === "lesson" ? "Lesson" : selection.kind === "quiz" ? "Quiz" : "Lab";
  const eyebrow = section
    ? `Section ${sectionIndex + 1} · ${kindLabel} ${entryIndex + 1} of ${entryCount}`
    : `${kindLabel} · not in a section`;
  const afterRemove = section ? `${curriculumPath}&item=section:${section.id}` : curriculumPath;
  const move = section ? (
    <MoveButtons
      disableUp={entryIndex === 0}
      disableDown={entryIndex === entryCount - 1}
      onUp={moveSectionContentAction.bind(null, course.id, section.id, refs, entryIndex, "up")}
      onDown={moveSectionContentAction.bind(null, course.id, section.id, refs, entryIndex, "down")}
      returnTo={returnTo}
    />
  ) : null;
  const removeButton = (
    <ConfirmSubmitButton
      title={`Remove this ${kindLabel.toLowerCase()} from the course?`}
      message="It stays in your content library and in any other course using it. Students lose access to it in this course."
      confirmLabel="Remove"
      pendingLabel="Removing…"
      className={`${toolBtn} border-danger/40 text-danger hover:bg-danger/10`}
    >
      Remove from course…
    </ConfirmSubmitButton>
  );

  if (selection.kind === "lesson" && section) {
    const lessonAI = ai?.lessons[selection.id] ?? null;
    const [lesson, proposal] = await Promise.all([
      tryFetch<LibraryLessonDetail>(`/api/content/lessons/${selection.id}`),
      ai && lessonAI?.has_proposal
        ? tryFetch<LessonProposal>(`/api/admin/course-studio/courses/${course.id}/lessons/${selection.id}/ai/proposal`)
        : Promise.resolve(null),
    ]);
    if (!lesson) return notFound;
    return (
      <Shell
        itemKey={key}
        eyebrow={eyebrow}
        title={lesson.title}
        note={
          lesson.attachment_count > 1
            ? `Shared: used in ${lesson.attachment_count} sections -- edits apply everywhere.`
            : undefined
        }
        toolbar={
          <>
            {move}
            <Link href={`/instructor/content/lessons/${lesson.id}/edit`} className={toolBtn}>
              <ExternalLinkIcon className="h-4 w-4" /> Open in content library
            </Link>
            <form action={deleteLessonAction.bind(null, course.id, section.id, lesson.id)} className="sm:ml-auto">
              <ReturnToInput value={afterRemove} />
              {removeButton}
            </form>
          </>
        }
      >
        {ai && (
          <LessonAIPanel
            courseId={course.id}
            lessonId={lesson.id}
            ai={lessonAI}
            proposal={proposal}
            isEmpty={ai.empty_lesson_ids.includes(lesson.id)}
            hasVideo={Boolean(lesson.video_url)}
            renderEnabled={ai.render_enabled}
            paused={ai.active.paused_reason !== null}
            estimate={{
              write: ai.estimate_inr.fill_per_lesson,
              improve: ai.estimate_inr.improve_per_lesson,
              video: ai.estimate_inr.video_per_lesson,
            }}
          />
        )}
        {/* Keyed by the saved content so text the AI writes (Write, Keep, a video) replaces the
            form's stale defaults when the page refreshes, without resetting it on other refreshes. */}
        <LessonDetailsForm key={contentKey(lesson)} lesson={lesson} returnTo={returnTo} />
        <Panel title="Resources" description="External links or reference docs students can access alongside this lesson.">
          <LessonResourceList lessonId={lesson.id} resources={lesson.resources} returnTo={returnTo} />
          <ResourceAddForm
            action={addLessonResourceAction.bind(null, lesson.id)}
            urlInputId="pane-lesson-resource-url"
            returnTo={returnTo}
          />
        </Panel>
      </Shell>
    );
  }

  if (selection.kind === "quiz" && section) {
    const quiz = await tryFetch<QuizDetail>(`/api/content/quizzes/${selection.id}`);
    if (!quiz) return notFound;
    return (
      <Shell
        itemKey={key}
        eyebrow={eyebrow}
        title={quiz.title}
        note={`${quiz.questions.length} question${quiz.questions.length === 1 ? "" : "s"}`}
        toolbar={
          <>
            {move}
            <Link href={`/instructor/content/quizzes/${quiz.id}/edit`} className={toolBtn}>
              <ExternalLinkIcon className="h-4 w-4" /> Open in content library
            </Link>
            <form action={deleteQuizAction.bind(null, course.id, section.id, quiz.id)} className="sm:ml-auto">
              <ReturnToInput value={afterRemove} />
              {removeButton}
            </form>
          </>
        }
      >
        <QuizDetailsForm quiz={quiz} returnTo={returnTo} />
        <Panel title={`Questions (${quiz.questions.length})`}>
          <QuizQuestionList quizId={quiz.id} questions={quiz.questions} returnTo={returnTo} />
          <QuizQuestionForm
            key={quiz.questions.length}
            action={addQuizQuestionAction.bind(null, quiz.id)}
            nextOrder={quiz.questions.length}
            returnTo={returnTo}
          />
        </Panel>
        <Panel title="Resources" description="Reference docs or external links students can access alongside this quiz.">
          <QuizResourceList quizId={quiz.id} resources={quiz.resources} returnTo={returnTo} />
          <ResourceAddForm
            action={addQuizResourceAction.bind(null, quiz.id)}
            urlInputId="pane-quiz-resource-url"
            returnTo={returnTo}
          />
        </Panel>
      </Shell>
    );
  }

  if (selection.kind === "lab") {
    const lab = await tryFetch<LibraryLabDetail>(`/api/content/labs/${selection.id}`);
    if (!lab) return notFound;
    return (
      <Shell
        itemKey={key}
        eyebrow={eyebrow}
        title={lab.title}
        note={lab.attachment_count > 1 ? `Shared: used in ${lab.attachment_count} courses -- edits apply everywhere.` : undefined}
        toolbar={
          <>
            {move}
            <Link href={`/instructor/content/labs/${lab.id}/edit`} className={toolBtn}>
              <ExternalLinkIcon className="h-4 w-4" /> Open in content library
            </Link>
            <form action={deleteLabAction.bind(null, course.id, lab.id)} className="sm:ml-auto">
              <ReturnToInput value={afterRemove} />
              {removeButton}
            </form>
          </>
        }
      >
        <LabDetailsForm lab={lab} returnTo={returnTo} />
        <Panel title="Resources" description="Reference docs or external links students can access alongside this lab.">
          <LabResourceList labId={lab.id} resources={lab.resources} returnTo={returnTo} />
          <ResourceAddForm
            action={addLabResourceAction.bind(null, lab.id)}
            urlInputId="pane-lab-resource-url"
            returnTo={returnTo}
          />
        </Panel>
      </Shell>
    );
  }

  return notFound;
}
