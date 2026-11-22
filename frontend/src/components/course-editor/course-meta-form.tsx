import { updateCourseAction } from "@/app/instructor/courses/actions";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { CourseEditorTabPanel } from "@/components/course-editor/course-editor-tabs";
import { CurrentUrlInput } from "@/components/course-editor/current-url-input";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { CategorySelect } from "@/components/ui/category-select";
import { FieldGroup } from "@/components/ui/field-group";
import { formatTagNames } from "@/lib/tags";
import { Category, Course } from "@/lib/types";

export const COURSE_META_FORM_ID = "course-meta-form";

const fieldClass =
  "rounded-md border border-border bg-surface px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";
const card = "flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm sm:p-5";

function stripHtml(html: string | null) {
  return (html ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * The course's own fields, split across the Details / Pricing / SEO /
 * Certificate tabs. It is still ONE form (saved by the sticky save bar's
 * Save button via `form=` id): updateCourseAction PATCHes every field at
 * once, so splitting it into per-tab forms would blank out the fields of
 * the tabs not being saved. Inactive tab panels are only hidden, so their
 * inputs still submit.
 */
export function CourseMetaForm({ course, categories }: { course: Course; categories: Category[] }) {
  const updateWithId = updateCourseAction.bind(null, course.id);
  const seoPreviewTitle = course.seo_title || course.title;
  const seoPreviewDescription = course.seo_description || stripHtml(course.description).slice(0, 160);

  return (
    // `contents`: the form box itself takes no space, so its tab panels lay out
    // as direct children of the editor column (no empty gap on other tabs).
    <form id={COURSE_META_FORM_ID} action={updateWithId} className="contents">
      {/* Come back to the same tab after saving. */}
      <CurrentUrlInput />

      <CourseEditorTabPanel id="details" className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className={`${card} lg:col-span-2`}>
          <FieldGroup title="Basic info">
            <label className="flex flex-col gap-1 text-sm">
              Title
              <input name="title" defaultValue={course.title} required className={fieldClass} />
            </label>
            <div className="flex flex-col gap-1 text-sm">
              <span id="course-description-label">Description</span>
              <div aria-labelledby="course-description-label" role="group">
                <RichTextEditor name="description" defaultValue={course.description} />
              </div>
            </div>
          </FieldGroup>

          <FieldGroup title="Highlights">
            <label className="flex flex-col gap-1 text-sm">
              One per line
              <textarea
                name="highlights"
                rows={4}
                placeholder={"One real app all the way through\nEvery lab has starter files and answers"}
                defaultValue={course.highlights.join("\n")}
                className={fieldClass}
              />
              <span className="text-xs text-muted">
                The &quot;Highlights&quot; box near the top of the course page: what makes this course worth taking.
              </span>
            </label>
          </FieldGroup>

          <FieldGroup title="This course includes">
            <label className="flex flex-col gap-1 text-sm">
              Extra items, one per line
              <textarea
                name="includes"
                rows={4}
                placeholder={"Starter files and solutions for every lab\nDownloadable cheat sheet\nAccess on mobile and desktop"}
                defaultValue={(course.includes ?? []).join("\n")}
                className={fieldClass}
              />
              <span className="text-xs text-muted">
                Added to the &quot;This course includes&quot; list in the course page sidebar. These are filled in
                automatically: video lessons (and hours), readings, guided labs, practice labs, quizzes, reference
                documents, certificate of completion and lifetime access.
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
                className={fieldClass}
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
                className={fieldClass}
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
                className={fieldClass}
              />
              <span className="text-xs text-muted">
                Shown as its own &quot;Learning outcomes&quot; section on the course page.
              </span>
            </label>
          </FieldGroup>
        </div>

        <div className="flex flex-col gap-6">
          <div className={card}>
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
                  className={fieldClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Tools taught
                <input
                  name="tools"
                  placeholder="e.g. Figma, Python"
                  defaultValue={formatTagNames(course.tools)}
                  className={fieldClass}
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
                  className={fieldClass}
                />
              </label>
            </FieldGroup>
          </div>

          <div className={card}>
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
                Image URL
                <input
                  id="course-thumbnail-url"
                  name="thumbnail_url"
                  placeholder="Thumbnail image URL"
                  defaultValue={course.thumbnail_url ?? ""}
                  className={fieldClass}
                />
              </label>
              <FileUploadField targetInputId="course-thumbnail-url" kind="THUMBNAIL" />
            </FieldGroup>
          </div>
        </div>
      </CourseEditorTabPanel>

      <CourseEditorTabPanel id="pricing" className="max-w-2xl">
        <div className={card}>
          <FieldGroup title="Price">
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="flex flex-1 flex-col gap-1 text-sm">
                Price
                <input
                  name="price"
                  type="number"
                  step="0.01"
                  min={0}
                  defaultValue={course.price}
                  className={fieldClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm sm:w-32">
                Currency
                <input name="currency" defaultValue={course.currency} maxLength={3} className={fieldClass} />
              </label>
            </div>
            <p className="text-xs text-muted">Set the price to 0 for a free course.</p>
          </FieldGroup>
          <FieldGroup title="Subscription">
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
        </div>
      </CourseEditorTabPanel>

      <CourseEditorTabPanel id="seo" className="grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-5 lg:items-start">
        <div className={`${card} lg:col-span-3`}>
          <FieldGroup title="Search engines">
            <label className="flex flex-col gap-1 text-sm">
              SEO title
              <input
                name="seo_title"
                defaultValue={course.seo_title ?? ""}
                maxLength={255}
                placeholder={course.title}
                aria-describedby="seo-title-help"
                className={fieldClass}
              />
              <span id="seo-title-help" className="text-xs text-muted">
                The page title shown in search results and browser tabs. Leave blank to use the course
                title. Aim for under 60 characters.
              </span>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Meta description
              <textarea
                name="seo_description"
                rows={3}
                maxLength={500}
                defaultValue={course.seo_description ?? ""}
                placeholder="A one- or two-sentence summary of the course"
                aria-describedby="seo-description-help"
                className={fieldClass}
              />
              <span id="seo-description-help" className="text-xs text-muted">
                The snippet under the title in search results. Leave blank to use the start of the
                course description. Aim for under 160 characters.
              </span>
            </label>
          </FieldGroup>
          <FieldGroup title="Page address">
            <p className="text-sm">
              <code className="break-all rounded bg-background px-1.5 py-0.5 text-xs">/courses/{course.slug}</code>
            </p>
            <p className="text-xs text-muted">
              Set from the title when the course was created. It stays fixed so existing links and
              search rankings keep working.
            </p>
          </FieldGroup>
        </div>
        <div className={`${card} lg:col-span-2`}>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Search preview (saved values)</h3>
          <div className="flex flex-col gap-1 rounded-md border border-border bg-background p-3">
            <span className="break-all text-xs text-muted">/courses/{course.slug}</span>
            <span className="text-base font-medium leading-snug text-foreground">{seoPreviewTitle}</span>
            <span className="text-sm text-muted">{seoPreviewDescription || "No description yet."}</span>
          </div>
        </div>
      </CourseEditorTabPanel>

      <CourseEditorTabPanel id="certificate" className="max-w-2xl">
        <div className={card}>
          <FieldGroup title="Certificate of completion">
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
      </CourseEditorTabPanel>
    </form>
  );
}
