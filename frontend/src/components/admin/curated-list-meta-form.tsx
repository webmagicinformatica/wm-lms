import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { CategorySelect } from "@/components/ui/category-select";
import { FieldGroup } from "@/components/ui/field-group";
import { formatTagNames } from "@/lib/tags";
import { Category, CuratedListStatus, LearningPathKind, Tag, Tool } from "@/lib/types";

const KIND_LABELS: Record<LearningPathKind, string> = { TECHNOLOGY: "Technology", CAREER_TRACK: "Career Track" };

export function CuratedListMetaForm({
  title,
  description,
  thumbnailUrl,
  status,
  kind,
  category,
  tags,
  tools,
  certs,
  categories,
  updateAction,
  onPublish,
  onUnpublish,
  onDelete,
}: {
  title: string;
  description: string | null;
  thumbnailUrl: string | null;
  status: CuratedListStatus;
  // Only learning paths distinguish TECHNOLOGY vs CAREER_TRACK -- omit for other
  // curated-list types (e.g. Certification) that reuse this form.
  kind?: LearningPathKind;
  category: Category | null;
  tags: Tag[];
  tools: Tool[];
  certs: Tool[];
  categories: Category[];
  updateAction: (formData: FormData) => Promise<void>;
  onPublish: () => Promise<void>;
  onUnpublish: () => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            status === "PUBLISHED"
              ? "bg-green-500/10 text-green-700 dark:text-green-400"
              : "bg-background text-muted"
          }`}
        >
          {status}
        </span>
        {status === "DRAFT" ? (
          <form action={onPublish}>
            <SubmitButton className="rounded-md border border-border px-3 py-1 text-sm hover:bg-background">
              Publish
            </SubmitButton>
          </form>
        ) : (
          <form action={onUnpublish}>
            <SubmitButton className="rounded-md border border-border px-3 py-1 text-sm hover:bg-background">
              Unpublish
            </SubmitButton>
          </form>
        )}
        <form action={onDelete} className="ml-auto">
          <ConfirmSubmitButton
            className="rounded border border-red-300 px-3 py-1 text-sm text-red-600"
            title={`Delete "${title}"?`}
            message="This cannot be undone."
          >
            Delete
          </ConfirmSubmitButton>
        </form>
      </div>

      <form action={updateAction} className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            <FieldGroup title="Basic info">
              <label className="flex flex-col gap-1 text-sm">
                Title
                <input
                  name="title"
                  defaultValue={title}
                  required
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Description
                <RichTextEditor name="description" defaultValue={description} />
              </label>
            </FieldGroup>
          </div>

          <div className="flex flex-col gap-4">
            <FieldGroup title="Organization">
              {kind && (
                <label className="flex flex-col gap-1 text-sm">
                  Kind
                  <select
                    name="kind"
                    defaultValue={kind}
                    className="rounded-md border border-border bg-surface px-3 py-2"
                  >
                    {(Object.entries(KIND_LABELS) as [LearningPathKind, string][]).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="flex flex-col gap-1 text-sm">
                Category
                <CategorySelect categories={categories} defaultValue={category?.id} />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Tags
                <input
                  name="tags"
                  placeholder="comma, separated, tags"
                  defaultValue={formatTagNames(tags)}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Tools taught
                <input
                  name="tools"
                  placeholder="e.g. Figma, Python"
                  defaultValue={formatTagNames(tools)}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
                <span className="text-xs text-muted">
                  Shown as icon badges on the card and page. Icons auto-match where possible --
                  fix up unmatched ones in Admin &gt; Tools &amp; Certs.
                </span>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Certification prep
                <input
                  name="certs"
                  placeholder="e.g. AWS Certified Solutions Architect"
                  defaultValue={formatTagNames(certs)}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
            </FieldGroup>

            <FieldGroup title="Thumbnail">
              <label className="flex flex-col gap-1 text-sm">
                URL
                <input
                  id="curated-list-thumbnail-url"
                  name="thumbnail_url"
                  defaultValue={thumbnailUrl ?? ""}
                  placeholder="https://..."
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
                <FileUploadField targetInputId="curated-list-thumbnail-url" kind="THUMBNAIL" />
              </label>
            </FieldGroup>
          </div>
        </div>

        <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Save
        </SubmitButton>
      </form>
    </section>
  );
}
