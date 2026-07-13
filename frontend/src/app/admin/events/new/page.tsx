import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Category, Course, Classroom } from "@/lib/types";
import { createEventAction } from "@/app/admin/events/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { CategorySelect } from "@/components/ui/category-select";

export default async function NewEventPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; classroom_id?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, classroom_id } = await searchParams;
  const [courses, categories, classrooms] = await Promise.all([
    apiFetch<Course[]>("/api/courses"),
    apiFetch<Category[]>("/api/catalog/categories"),
    apiFetch<Classroom[]>("/api/admin/classrooms"),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 p-8">
      <h1 className="text-xl font-semibold">New Event</h1>
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}
      <form action={createEventAction} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Title
          <input
            name="title"
            required
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Type
          <select name="type" className="rounded-md border border-border bg-surface px-3 py-2">
            <option value="DEMO_LECTURE">Demo Lecture</option>
            <option value="BATCH_ANNOUNCEMENT">Batch Announcement</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Description
          <RichTextEditor name="description" />
        </label>
        <div className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Category
            <CategorySelect categories={categories} />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Tags
            <input
              name="tags"
              placeholder="comma, separated, tags"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
        </div>
        <div className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Tools taught
            <input
              name="tools"
              placeholder="e.g. Figma, Python"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Certification prep
            <input
              name="certs"
              placeholder="e.g. AWS Certified Solutions Architect"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          Related course (optional)
          <select
            name="course_id"
            className="rounded-md border border-border bg-surface px-3 py-2"
          >
            <option value="">None</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Related classroom (optional)
          <select
            name="classroom_id"
            defaultValue={classroom_id ?? ""}
            className="rounded-md border border-border bg-surface px-3 py-2"
          >
            <option value="">None</option>
            {classrooms.map((classroom) => (
              <option key={classroom.id} value={classroom.id}>
                {classroom.title}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Starts at
            <input
              name="starts_at"
              type="datetime-local"
              required
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Ends at (optional)
            <input
              name="ends_at"
              type="datetime-local"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          Meeting URL (optional)
          <input
            name="meeting_url"
            placeholder="https://..."
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_public" defaultChecked /> Public (visible on /events)
        </label>
        <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Create
        </SubmitButton>
      </form>
    </main>
  );
}
