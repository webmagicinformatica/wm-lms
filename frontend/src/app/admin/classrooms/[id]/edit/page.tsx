import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Category, Tool, Course, Event, LeadFormPage, ClassroomDetail } from "@/lib/types";
import { ClassroomMetaForm } from "@/components/admin/classroom-meta-form";
import { ClassroomMarketingForm } from "@/components/admin/classroom-marketing-form";
import { ClassroomStatsForm } from "@/components/admin/classroom-stats-form";
import { ClassroomCompaniesForm } from "@/components/admin/classroom-companies-form";
import { ClassroomContentFileForm } from "@/components/admin/classroom-content-file-form";
import { ClassroomLeadFormSelect } from "@/components/admin/classroom-lead-form-select";
import { ClassroomEventsList } from "@/components/admin/classroom-events-list";
import { TestimonialList } from "@/components/admin/testimonial-list";
import { ClassroomBatchList } from "@/components/admin/classroom-batch-list";
import { CuratedListItems } from "@/components/admin/curated-list-items";
import { EditorTabs } from "@/components/admin/editor-tabs";
import { LiveLink } from "@/components/admin/live-link";
import {
  addClassroomItemAction,
  addClassroomTestimonialAction,
  deleteClassroomAction,
  moveClassroomItemAction,
  moveClassroomTestimonialAction,
  publishClassroomAction,
  removeClassroomItemAction,
  removeClassroomTestimonialAction,
  updateClassroomAction,
  updateClassroomCompaniesAction,
  updateClassroomContentFileAction,
  updateClassroomLeadFormAction,
  updateClassroomMarketingAction,
  updateClassroomStatsAction,
  updateClassroomTestimonialAction,
} from "@/app/admin/classrooms/actions";

export default async function EditClassroomPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { id } = await params;
  const { error } = await searchParams;

  const [classroom, courses, categories, companies, leadFormPage, events] = await Promise.all([
    apiFetch<ClassroomDetail>(`/api/admin/classrooms/${id}`),
    apiFetch<Course[]>("/api/courses"),
    apiFetch<Category[]>("/api/catalog/categories"),
    apiFetch<Tool[]>("/api/admin/tools"),
    apiFetch<LeadFormPage>("/api/admin/lead-forms?page_size=200"),
    apiFetch<Event[]>("/api/admin/events"),
  ]);
  const leadForms = leadFormPage.items;

  const memberCourseIds = new Set(classroom.items.map((item) => item.course_id));
  const availableCourses = courses.filter((course) => !memberCourseIds.has(course.id));
  const hiringCompanies = companies.filter((c) => c.kind === "HIRING_PARTNER");
  const financingCompanies = companies.filter((c) => c.kind === "FINANCING_PARTNER");
  const classroomEvents = events.filter((e) => e.classroom_id === classroom.id);

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{classroom.title}</h1>
        {classroom.status === "PUBLISHED" && <LiveLink href={`/classrooms/${classroom.slug}`} />}
      </div>
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <EditorTabs
        tabs={[
          {
            id: "details",
            label: "Details",
            content: (
              <ClassroomMetaForm
                classroom={classroom}
                categories={categories}
                updateAction={updateClassroomAction.bind(null, classroom.id)}
                onPublish={publishClassroomAction.bind(null, classroom.id, "PUBLISHED")}
                onUnpublish={publishClassroomAction.bind(null, classroom.id, "DRAFT")}
                onDelete={deleteClassroomAction.bind(null, classroom.id)}
              />
            ),
          },
          {
            id: "courses",
            label: "Courses",
            count: classroom.items.length,
            content: (
              <CuratedListItems
                entityId={classroom.id}
                items={classroom.items}
                availableCourses={availableCourses}
                moveItemAction={moveClassroomItemAction}
                removeItemAction={removeClassroomItemAction}
                addItemAction={addClassroomItemAction}
              />
            ),
          },
          {
            id: "batches",
            label: "Batches",
            count: classroom.batches.length,
            content: <ClassroomBatchList classroomId={classroom.id} batches={classroom.batches} />,
          },
          {
            id: "marketing",
            label: "Marketing Copy",
            content: (
              <ClassroomMarketingForm
                classroom={classroom}
                updateAction={updateClassroomMarketingAction.bind(null, classroom.id)}
              />
            ),
          },
          {
            id: "stats",
            label: "Stats & Social Proof",
            content: (
              <ClassroomStatsForm
                classroom={classroom}
                updateAction={updateClassroomStatsAction.bind(null, classroom.id)}
              />
            ),
          },
          {
            id: "testimonials",
            label: "Testimonials",
            count: classroom.testimonials.length,
            content: (
              <TestimonialList
                entityId={classroom.id}
                items={classroom.testimonials}
                moveItemAction={moveClassroomTestimonialAction}
                removeItemAction={removeClassroomTestimonialAction}
                updateItemAction={updateClassroomTestimonialAction}
                addItemAction={addClassroomTestimonialAction}
              />
            ),
          },
          {
            id: "companies",
            label: "Companies",
            content: (
              <ClassroomCompaniesForm
                hiringCompanies={hiringCompanies}
                financingCompanies={financingCompanies}
                hiringPartnerIds={classroom.hiring_partners.map((c) => c.id)}
                financingPartnerIds={classroom.financing_partners.map((c) => c.id)}
                updateAction={updateClassroomCompaniesAction.bind(null, classroom.id)}
              />
            ),
          },
          {
            id: "content-file",
            label: "Content File",
            content: (
              <ClassroomContentFileForm
                classroom={classroom}
                updateAction={updateClassroomContentFileAction.bind(null, classroom.id)}
              />
            ),
          },
          {
            id: "lead-form",
            label: "Lead Form",
            content: (
              <ClassroomLeadFormSelect
                leadForms={leadForms}
                selectedId={classroom.lead_form_id}
                updateAction={updateClassroomLeadFormAction.bind(null, classroom.id)}
              />
            ),
          },
          {
            id: "events",
            label: "Events",
            count: classroomEvents.length,
            content: <ClassroomEventsList classroomId={classroom.id} events={classroomEvents} />,
          },
        ]}
      />
    </main>
  );
}
