import { apiFetch } from "@/lib/api-client";
import { Event } from "@/lib/types";
import { RegisterForm } from "@/components/events/register-form";
import { CategoryBadge } from "@/components/ui/category-badge";
import { TagChips } from "@/components/ui/tag-chips";
import { ToolBadges } from "@/components/ui/tool-badges";
import { requireLiveTraining } from "@/lib/site-features";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireLiveTraining();
  const { id } = await params;
  const event = await apiFetch<Event>(`/api/events/${id}`);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-8">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted">
            {event.type === "DEMO_LECTURE" ? "Demo Lecture" : "Batch Announcement"}
          </span>
          <CategoryBadge category={event.category} />
        </div>
        <h1 className="text-2xl font-semibold">{event.title}</h1>
        <p className="text-sm text-muted">{new Date(event.starts_at).toLocaleString()}</p>
      </div>

      {event.description && (
        <div
          className="prose dark:prose-invert max-w-none text-foreground"
          dangerouslySetInnerHTML={{ __html: event.description }}
        />
      )}

      <TagChips tags={event.tags} />

      {event.tools.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-foreground">Tools taught</span>
          <ToolBadges tools={event.tools} />
        </div>
      )}
      {event.certs.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-foreground">Prepares you for</span>
          <ToolBadges tools={event.certs} />
        </div>
      )}

      {event.meeting_url && (
        <p className="text-sm">
          Online — join link will be shared after registration.
        </p>
      )}

      <RegisterForm eventId={event.id} />
    </main>
  );
}
