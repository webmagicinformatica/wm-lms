import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Category, Course, Event, EventRegistration, Classroom, Paginated } from "@/lib/types";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { deleteEventAction, updateEventAction } from "@/app/admin/events/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { CategorySelect } from "@/components/ui/category-select";
import { FieldGroup } from "@/components/ui/field-group";
import { EditorTabs } from "@/components/admin/editor-tabs";
import { LiveLink } from "@/components/admin/live-link";
import { formatTagNames } from "@/lib/tags";

function toLocalInputValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default async function EditEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; tab?: string; page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { id } = await params;
  const query = await searchParams;
  const { error } = query;
  // page/page_size page through the Registrations tab.
  const { page, pageSize } = parsePageParams(query);

  const [event, courses, categories, classrooms, registrationPage] = await Promise.all([
    apiFetch<Event>(`/api/admin/events/${id}`),
    apiFetch<Course[]>("/api/courses"),
    apiFetch<Category[]>("/api/catalog/categories"),
    apiFetch<Classroom[]>("/api/admin/classrooms"),
    apiFetch<Paginated<EventRegistration>>(
      `/api/admin/events/${id}/registrations/paged?page=${page}&page_size=${pageSize}`,
    ),
  ]);
  const { items: registrations, total: registrationTotal } = registrationPage;

  const updateWithId = updateEventAction.bind(null, event.id);

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-8">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold">{event.title}</h1>
        {event.is_public && <LiveLink href={`/events/${event.id}`} />}
      </div>
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <EditorTabs
        defaultTabId={query.tab}
        tabs={[
          {
            id: "details",
            label: "Details",
            content: (
              <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      event.is_public
                        ? "bg-green-500/10 text-green-700 dark:text-green-400"
                        : "bg-background text-muted"
                    }`}
                  >
                    {event.is_public ? "Public" : "Private"}
                  </span>
                  <form action={deleteEventAction.bind(null, event.id)} className="ml-auto">
                    <ConfirmSubmitButton
                      className="rounded border border-red-300 px-3 py-1 text-sm text-red-600"
                      title={`Delete "${event.title}"?`}
                      message="This cannot be undone."
                    >
                      Delete event
                    </ConfirmSubmitButton>
                  </form>
                </div>

                <form action={updateWithId} className="flex flex-col gap-6">
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="flex flex-col gap-4 lg:col-span-2">
                      <FieldGroup title="Basic info">
                        <label className="flex flex-col gap-1 text-sm">
                          Title
                          <input
                            name="title"
                            defaultValue={event.title}
                            required
                            className="rounded-md border border-border bg-surface px-3 py-2"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-sm">
                          Type
                          <select
                            name="type"
                            defaultValue={event.type}
                            className="rounded-md border border-border bg-surface px-3 py-2"
                          >
                            <option value="DEMO_LECTURE">Demo Lecture</option>
                            <option value="BATCH_ANNOUNCEMENT">Batch Announcement</option>
                          </select>
                        </label>
                        <label className="flex flex-col gap-1 text-sm">
                          Description
                          <RichTextEditor name="description" defaultValue={event.description} />
                        </label>
                      </FieldGroup>
                    </div>

                    <div className="flex flex-col gap-4">
                      <FieldGroup title="Organization">
                        <label className="flex flex-col gap-1 text-sm">
                          Category
                          <CategorySelect categories={categories} defaultValue={event.category?.id} />
                        </label>
                        <label className="flex flex-col gap-1 text-sm">
                          Tags
                          <input
                            name="tags"
                            placeholder="comma, separated, tags"
                            defaultValue={formatTagNames(event.tags)}
                            className="rounded-md border border-border bg-surface px-3 py-2"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-sm">
                          Tools taught
                          <input
                            name="tools"
                            placeholder="e.g. Figma, Python"
                            defaultValue={formatTagNames(event.tools)}
                            className="rounded-md border border-border bg-surface px-3 py-2"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-sm">
                          Certification prep
                          <input
                            name="certs"
                            placeholder="e.g. AWS Certified Solutions Architect"
                            defaultValue={formatTagNames(event.certs)}
                            className="rounded-md border border-border bg-surface px-3 py-2"
                          />
                        </label>
                      </FieldGroup>

                      <FieldGroup title="Related content">
                        <label className="flex flex-col gap-1 text-sm">
                          Course (optional)
                          <select
                            name="course_id"
                            defaultValue={event.course_id ?? ""}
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
                          Classroom (optional)
                          <select
                            name="classroom_id"
                            defaultValue={event.classroom_id ?? ""}
                            className="rounded-md border border-border bg-surface px-3 py-2"
                          >
                            <option value="">None</option>
                            {classrooms.map((classroom) => (
                              <option key={classroom.id} value={classroom.id}>
                                {classroom.title}
                              </option>
                            ))}
                          </select>
                          {!event.classroom_id && event.classroom && (
                            <span className="text-xs text-muted">
                              Currently shown as related to &ldquo;{event.classroom.title}&rdquo; via its
                              course — select it here to link explicitly.
                            </span>
                          )}
                        </label>
                      </FieldGroup>

                      <FieldGroup title="Schedule">
                        <label className="flex flex-col gap-1 text-sm">
                          Starts at
                          <input
                            name="starts_at"
                            type="datetime-local"
                            defaultValue={toLocalInputValue(event.starts_at)}
                            required
                            className="rounded-md border border-border bg-surface px-3 py-2"
                          />
                        </label>
                        <label className="flex flex-col gap-1 text-sm">
                          Ends at (optional)
                          <input
                            name="ends_at"
                            type="datetime-local"
                            defaultValue={toLocalInputValue(event.ends_at)}
                            className="rounded-md border border-border bg-surface px-3 py-2"
                          />
                        </label>
                      </FieldGroup>

                      <FieldGroup title="Visibility">
                        <label className="flex flex-col gap-1 text-sm">
                          Meeting URL (optional)
                          <input
                            name="meeting_url"
                            defaultValue={event.meeting_url ?? ""}
                            placeholder="https://..."
                            className="rounded-md border border-border bg-surface px-3 py-2"
                          />
                        </label>
                        <label className="flex items-center gap-2 text-sm">
                          <input type="checkbox" name="is_public" defaultChecked={event.is_public} />
                          Public (visible on /events)
                        </label>
                      </FieldGroup>
                    </div>
                  </div>

                  <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                    Save
                  </SubmitButton>
                </form>
              </section>
            ),
          },
          {
            id: "registrations",
            label: "Registrations",
            count: registrationTotal,
            content: (
              <section className="flex flex-col gap-2">
                {registrationTotal === 0 ? (
                  <p className="text-sm text-muted">No registrations yet.</p>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="py-2">Name</th>
                        <th className="py-2">Email</th>
                        <th className="py-2">Phone</th>
                      </tr>
                    </thead>
                    <tbody>
                      {registrations.map((reg) => (
                        <tr key={reg.id} className="border-b border-border">
                          <td className="py-2">{reg.name}</td>
                          <td className="py-2">{reg.email}</td>
                          <td className="py-2">{reg.phone ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <AdminListFooter
                  page={page}
                  pageSize={pageSize}
                  total={registrationTotal}
                  basePath={`/admin/events/${id}/edit`}
                  searchParams={{ tab: "registrations" }}
                />
              </section>
            ),
          },
        ]}
      />
    </main>
  );
}
