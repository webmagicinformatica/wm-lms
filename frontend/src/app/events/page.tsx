import type { Metadata } from "next";
import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { Event } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";
import { CategoryBadge } from "@/components/ui/category-badge";
import { ToolIconRow } from "@/components/ui/tool-icon-row";
import { requireLiveTraining } from "@/lib/site-features";

export const metadata: Metadata = pageMetadata({
  title: "Upcoming Events & Free Demo Classes",
  description:
    "Browse upcoming live demo lectures and batch announcements from WebMagic Informatica's Cloud, DevOps, and AI courses.",
  path: "/events",
});

export default async function EventsPage() {
  await requireLiveTraining();
  const events = await apiFetch<Event[]>("/api/events");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-8">
      <h1 className="text-2xl font-semibold">Upcoming Events</h1>

      {events.length === 0 ? (
        <p className="text-sm text-muted">No upcoming events right now.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {events.map((event) => (
            <li key={event.id}>
              <Link
                href={`/events/${event.id}`}
                className="flex flex-col gap-1 rounded-md border border-border bg-surface p-4 hover:border-accent"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-muted">
                    {event.type === "DEMO_LECTURE" ? "Demo Lecture" : "Batch Announcement"}
                  </span>
                  <CategoryBadge category={event.category} />
                </div>
                <span className="font-medium">{event.title}</span>
                <span className="text-sm text-muted">
                  {new Date(event.starts_at).toLocaleString()}
                </span>
                <ToolIconRow tools={[...event.tools, ...event.certs]} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
