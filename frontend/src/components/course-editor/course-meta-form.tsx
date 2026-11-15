import {
  deleteCourseAction,
  publishCourseAction,
  updateCourseAction,
} from "@/app/instructor/courses/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { CategorySelect } from "@/components/ui/category-select";
import { FieldGroup } from "@/components/ui/field-group";
import { formatTagNames } from "@/lib/tags";
import { Category, Course } from "@/lib/types";

export function CourseMetaForm({ course, categories }: { course: Course; categories: Category[] }) {
  const updateWithId = updateCourseAction.bind(null, course.id);

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            course.status === "PUBLISHED"
              ? "bg-green-500/10 text-green-700 dark:text-green-400"
              : "bg-background text-muted"
          }`}
        >
          {course.status === "COMING_SOON" ? "COMING SOON" : course.status}
        </span>
        {course.status !== "PUBLISHED" && (
          <form action={publishCourseAction.bind(null, course.id, "PUBLISHED")}>
            <SubmitButton className="rounded-md border border-border px-3 py-1 text-sm hover:bg-background">Publish</SubmitButton>
          </form>
        )}
        {course.status === "DRAFT" && (
          <form action={publishCourseAction.bind(null, course.id, "COMING_SOON")}>
            <SubmitButton className="rounded-md border border-border px-3 py-1 text-sm hover:bg-background">
              Mark as coming soon
            </SubmitButton>
          </form>
        )}
        {course.status !== "DRAFT" && (
          <form action={publishCourseAction.bind(null, course.id, "DRAFT")}>
            <SubmitButton className="rounded-md border border-border px-3 py-1 text-sm hover:bg-background">
              {course.status === "PUBLISHED" ? "Unpublish" : "Back to draft"}
            </SubmitButton>
          </form>
        )}
        {course.status === "DRAFT" && (
          <form action={deleteCourseAction.bind(null, course.id)} className="ml-auto">
            <ConfirmSubmitButton
              className="rounded border border-red-300 px-3 py-1 text-sm text-red-600"
              title={`Delete "${course.title}"?`}
              message="This cannot be undone."
            >
              Delete course
            </ConfirmSubmitButton>
          </form>
        )}
      </div>

      <form action={updateWithId} className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            <FieldGroup title="Basic info">
              <label className="flex flex-col gap-1 text-sm">
                Title
                <input
                  name="title"
                  defaultValue={course.title}
                  required
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Description
                <RichTextEditor name="description" defaultValue={course.description} />
              </label>
            </FieldGroup>

            <FieldGroup title="Course includes">
              <label className="flex flex-col gap-1 text-sm">
                One per line
                <textarea
                  name="highlights"
                  rows={4}
                  placeholder={"Downloadable resources\n24/7 doubt support"}
                  defaultValue={course.highlights.join("\n")}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
                <span className="text-xs text-muted">
                  Shown as extra bullets under &quot;This course includes&quot; on the course page,
                  alongside the auto-generated lesson count, certificate, and lifetime access.
                </span>
              </label>
            </FieldGroup>

            <FieldGroup title="Who this is for">
              <label className="flex flex-col gap-1 text-sm">
                One per line
                <textarea
                  name="who_this_is_for"
                  rows={3}
                  placeholder={"Developers who keep hearing \"just Dockerize it\"\nSysadmins moving toward DevOps workflows"}
                  defaultValue={course.who_this_is_for.join("\n")}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
            </FieldGroup>

            <FieldGroup title="Prerequisites">
              <label className="flex flex-col gap-1 text-sm">
                One per line
                <textarea
                  name="prerequisites"
                  rows={3}
                  placeholder={"Comfortable typing commands in a terminal\nNo prior experience needed"}
                  defaultValue={course.prerequisites.join("\n")}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
            </FieldGroup>

            <FieldGroup title="Learning outcomes">
              <label className="flex flex-col gap-1 text-sm">
                One per line
                <textarea
                  name="learning_outcomes"
                  rows={4}
                  placeholder={"Explain what a container is and why it's lighter than a VM\nWrite a Dockerfile and build a custom image"}
                  defaultValue={course.learning_outcomes.join("\n")}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
                <span className="text-xs text-muted">
                  Shown as its own &quot;Learning outcomes&quot; section on the course page.
                </span>
              </label>
            </FieldGroup>
          </div>

          <div className="flex flex-col gap-4">
            <FieldGroup title="Organization">
              <label className="flex flex-col gap-1 text-sm">
                Category
                <CategorySelect categories={categories} defaultValue={course.category?.id} />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Tags
                <input
                  name="tags"
                  placeholder="comma, separated, tags"
                  defaultValue={formatTagNames(course.tags)}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Tools taught
                <input
                  name="tools"
                  placeholder="e.g. Figma, Python"
                  defaultValue={formatTagNames(course.tools)}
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
                  defaultValue={formatTagNames(course.certs)}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
              </label>
            </FieldGroup>

            <FieldGroup title="Thumbnail">
              <label className="flex flex-col gap-1 text-sm">
                {course.thumbnail_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={course.thumbnail_url}
                    alt=""
                    className="h-24 w-40 rounded-md border border-border object-cover"
                  />
                )}
                <input
                  id="course-thumbnail-url"
                  name="thumbnail_url"
                  placeholder="Thumbnail image URL"
                  defaultValue={course.thumbnail_url ?? ""}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
                <FileUploadField targetInputId="course-thumbnail-url" kind="THUMBNAIL" />
              </label>
            </FieldGroup>

            <FieldGroup title="Pricing">
              <div className="flex gap-3">
                <label className="flex flex-1 flex-col gap-1 text-sm">
                  Price
                  <input
                    name="price"
                    type="number"
                    step="0.01"
                    defaultValue={course.price}
                    className="rounded-md border border-border bg-surface px-3 py-2"
                  />
                </label>
                <label className="flex flex-1 flex-col gap-1 text-sm">
                  Currency
                  <input
                    name="currency"
                    defaultValue={course.currency}
                    className="rounded-md border border-border bg-surface px-3 py-2"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="included_in_subscription"
                  defaultChecked={course.included_in_subscription}
                  className="h-4 w-4 rounded border-border"
                />
                Include in subscription catalog
              </label>
              <p className="text-xs text-muted">
                When unchecked, this course always requires a separate purchase, even for subscribers.
              </p>
            </FieldGroup>

            <FieldGroup title="Certificate">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="certificate_enabled"
                  defaultChecked={course.certificate_enabled}
                  className="h-4 w-4 rounded border-border"
                />
                Award a certificate on completion
              </label>
              <p className="text-xs text-muted">
                When checked, a student who finishes every lesson gets an auto-generated PDF
                certificate. Turn off for e.g. free preview/taster courses.
              </p>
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
