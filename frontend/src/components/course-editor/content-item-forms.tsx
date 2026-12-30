import {
  updateLibraryLabAction,
  updateLibraryLessonAction,
  updateLibraryQuizAction,
  updateLibraryReferenceDocAction,
} from "@/app/instructor/content/actions";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { SubmitButton } from "@/components/ui/submit-button";
import { Lab, Lesson, Quiz, ReferenceDocument, UploadKind } from "@/lib/types";
import { SIM_LAB_OPTIONS } from "@/lib/sim/labs/options";
import { YOUTUBE_URL_PATTERN } from "@/lib/youtube";

/**
 * Edit forms for standalone content (lesson / lab / quiz / reference doc),
 * shared by each item's content-library page and the course editor's
 * Curriculum pane. `returnTo` (a course-editor URL) is posted as a hidden
 * field so the action sends the user back to the editor rather than to the
 * library page; omit it on the library pages.
 */

const fieldClass =
  "rounded-md border border-border bg-surface px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";
const formClass = "flex flex-col gap-3 rounded-md border border-border bg-surface p-4";
const saveBtn =
  "self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover";

export function ReturnToInput({ value }: { value?: string }) {
  return value ? <input type="hidden" name="return_to" value={value} /> : null;
}

export function LessonDetailsForm({ lesson, returnTo }: { lesson: Lesson; returnTo?: string }) {
  return (
    <form action={updateLibraryLessonAction.bind(null, lesson.id)} className={formClass}>
      <ReturnToInput value={returnTo} />
      <label className="flex flex-col gap-1 text-sm">
        Title
        <input name="title" defaultValue={lesson.title} required className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-muted">Video (optional)</span>
        <input name="video_url" defaultValue={lesson.video_url ?? ""} placeholder="YouTube URL" className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-muted">
          Duration (minutes)
          {lesson.video_url ? " — auto-filled from the YouTube video on save; only used as a fallback" : ""}
        </span>
        <input
          name="duration_minutes"
          type="number"
          min={0}
          step="1"
          defaultValue={lesson.duration_seconds ? Math.round(lesson.duration_seconds / 60) : ""}
          placeholder="e.g. 12"
          className={fieldClass}
        />
      </label>
      <div className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-muted">Text / notes (optional)</span>
        <RichTextEditor name="body_content" defaultValue={lesson.body_content} />
      </div>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-muted">Related YouTube video (optional)</span>
        <input
          name="youtube_url"
          type="text"
          inputMode="url"
          defaultValue={lesson.youtube_url ?? ""}
          placeholder="https://www.youtube.com/watch?v=… or youtu.be/… or /shorts/…"
          pattern={YOUTUBE_URL_PATTERN}
          title="A YouTube video link: youtube.com/watch?v=…, youtu.be/… or youtube.com/shorts/…"
          className={fieldClass}
        />
        <span className="text-xs text-muted">
          A video from our channel, shown under the lesson text. The player loads only when the learner presses play.
        </span>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_preview" defaultChecked={lesson.is_preview} /> Free preview
      </label>
      <SubmitButton className={saveBtn}>Save</SubmitButton>
    </form>
  );
}

const VIDEO_LANGUAGE_NAMES: Record<string, string> = { hi: "Hindi" };

/** A lab walkthrough the video pipeline uploaded to our Blob storage (P9-30). */
function isPipelineLabVideo(url: string | null): boolean {
  return Boolean(url && /\/video-pipeline\/labs\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.mp4$/.test(url));
}

function pipelineLanguages(langs: string[] | undefined): string {
  return ["English", ...(langs ?? []).map((l) => VIDEO_LANGUAGE_NAMES[l] ?? l)].join(" and ");
}

export function LabDetailsForm({ lab, returnTo }: { lab: Lab; returnTo?: string }) {
  return (
    <form action={updateLibraryLabAction.bind(null, lab.id)} className={formClass}>
      <ReturnToInput value={returnTo} />
      <label className="flex flex-col gap-1 text-sm">
        Title
        <input name="title" defaultValue={lab.title} required className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-muted">Video (optional)</span>
        <input name="video_url" defaultValue={lab.video_url ?? ""} placeholder="YouTube URL" className={fieldClass} />
        {isPipelineLabVideo(lab.video_url) && (
          <span className="text-xs text-muted">
            Walkthrough from the video pipeline, in {pipelineLanguages(lab.video_languages)}. Saving keeps it as it is;
            clear the field only to remove it (the pipeline can then upload a new one).
          </span>
        )}
      </label>
      <div className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-muted">Instructions (optional)</span>
        <RichTextEditor name="description" defaultValue={lab.description} />
        <span className="text-xs text-muted">
          The lab page builds its summary card and checklist from these headings: start with bold{" "}
          <strong>Goal:</strong>, <strong>Where and cost:</strong> and <strong>Before you start:</strong>, then one
          Heading 2 per step (&quot;1. Create the bucket&quot;), then <strong>Check your work</strong>,{" "}
          <strong>Troubleshooting</strong> (optional) and <strong>Clean up</strong> with a list of what to delete. Labs
          from wm-content already follow this; a guide without step headings is shown as written.
        </span>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-muted">
          Duration (minutes)
          {lab.video_url
            ? " — auto-filled from the YouTube video on save; only used as a fallback"
            : " — feeds into the course's total duration"}
        </span>
        <input
          name="duration_minutes"
          type="number"
          min={0}
          step="1"
          defaultValue={lab.duration_seconds ? Math.round(lab.duration_seconds / 60) : ""}
          placeholder="e.g. 30"
          className={fieldClass}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-muted">
          Interactive practice (optional): a simulated terminal or AI chat that runs in the student&apos;s browser, shown
          above the instructions. No servers needed.
        </span>
        <select name="simulator" defaultValue={lab.simulator ?? ""} className={fieldClass}>
          <option value="">None</option>
          {SIM_LAB_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_preview" defaultChecked={lab.is_preview ?? false} /> Free preview
        <span className="text-xs text-muted">(anyone can open it, even without enrolling)</span>
      </label>
      <SubmitButton className={saveBtn}>Save</SubmitButton>
    </form>
  );
}

export function QuizDetailsForm({ quiz, returnTo }: { quiz: Quiz; returnTo?: string }) {
  return (
    <form action={updateLibraryQuizAction.bind(null, quiz.id)} className={formClass}>
      <ReturnToInput value={returnTo} />
      <label className="flex flex-col gap-1 text-sm">
        Title
        <input name="title" defaultValue={quiz.title} required className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-muted">Description (optional)</span>
        <textarea name="description" defaultValue={quiz.description ?? ""} rows={2} className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-xs text-muted">Duration (minutes) — feeds into the course&apos;s total duration</span>
        <input
          name="duration_minutes"
          type="number"
          min={0}
          step="1"
          defaultValue={quiz.duration_seconds ? Math.round(quiz.duration_seconds / 60) : ""}
          placeholder="e.g. 10"
          className={fieldClass}
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_preview" defaultChecked={quiz.is_preview} /> Free preview
      </label>
      <SubmitButton className={saveBtn}>Save</SubmitButton>
    </form>
  );
}

export function ReferenceDocDetailsForm({
  doc,
  returnTo,
  idPrefix = "doc-edit",
}: {
  doc: ReferenceDocument;
  returnTo?: string;
  idPrefix?: string;
}) {
  const fileInputId = `${idPrefix}-file-url`;
  return (
    <form action={updateLibraryReferenceDocAction.bind(null, doc.id)} className={formClass}>
      <ReturnToInput value={returnTo} />
      <label className="flex flex-col gap-1 text-sm">
        Title
        <input name="title" defaultValue={doc.title} required className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        File URL
        <input id={fileInputId} name="file_url" defaultValue={doc.file_url} required className={fieldClass} />
      </label>
      <FileUploadField targetInputId={fileInputId} kind="REFERENCE_DOC" />
      <label className="flex flex-col gap-1 text-sm">
        File type
        <input name="file_type" defaultValue={doc.file_type} className={fieldClass} />
      </label>
      <SubmitButton className={saveBtn}>Save</SubmitButton>
    </form>
  );
}

/** "Add resource" form for a lesson, lab or quiz (bound add*ResourceAction). */
export function ResourceAddForm({
  action,
  urlInputId,
  uploadKind = "LESSON_RESOURCE",
  returnTo,
}: {
  action: (formData: FormData) => void | Promise<void>;
  urlInputId: string;
  uploadKind?: UploadKind;
  returnTo?: string;
}) {
  return (
    <form action={action} className="flex flex-col gap-3 rounded-md border border-dashed border-border p-3">
      <ReturnToInput value={returnTo} />
      <label className="flex flex-col gap-1 text-sm">
        Title
        <input name="title" required className={fieldClass} placeholder="e.g. Cheat sheet" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Type
        <select name="type" defaultValue="EXTERNAL_LINK" className={fieldClass}>
          <option value="EXTERNAL_LINK">External link</option>
          <option value="FILE">Reference doc</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">
        URL
        <input id={urlInputId} name="url" required className={fieldClass} placeholder="https://..." />
      </label>
      <FileUploadField targetInputId={urlInputId} kind={uploadKind} />
      <SubmitButton className={saveBtn}>Add resource</SubmitButton>
    </form>
  );
}
