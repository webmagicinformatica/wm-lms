import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch, settledOrNull } from "@/lib/api-client";
import {
  User,
  AdminEnrollmentListResponse,
  CandidateProfile,
  Certification,
  Course,
  Event,
  Job,
  LearningPath,
  OrderSummary,
  Classroom,
  SubscriptionSummary,
} from "@/lib/types";
import { StatTile } from "@/components/admin/stat-tile";
import { LogoutButton } from "@/components/logout-button";

// Shown on a tile whose backing API call failed (see settledOrNull).
const UNAVAILABLE = "—";

// The admin events endpoint returns past events too; only future starts
// count as "upcoming".
function countUpcoming(events: Event[]) {
  const now = Date.now();
  return events.filter((e) => new Date(e.starts_at).getTime() > now).length;
}

type QuickLink = { label: string; href: string; hint?: string };
type Section = { title: string; links: QuickLink[] };

const SECTIONS: Section[] = [
  {
    title: "Catalog",
    links: [
      { label: "All Courses", href: "/admin/courses" },
      { label: "Content Library", href: "/instructor/content" },
      { label: "Classrooms", href: "/admin/classrooms" },
      { label: "Learning Paths", href: "/admin/learning-paths" },
      { label: "Certifications", href: "/admin/certifications" },
      { label: "Categories", href: "/admin/categories" },
      { label: "Events", href: "/admin/events" },
    ],
  },
  {
    title: "Commerce",
    links: [
      { label: "Orders & Revenue", href: "/admin/orders" },
      { label: "Enrollments", href: "/admin/enrollments" },
      { label: "Subscriptions", href: "/admin/subscriptions" },
    ],
  },
  {
    title: "Careers",
    links: [
      { label: "Job Opportunities", href: "/admin/jobs" },
      { label: "Candidates", href: "/admin/candidates" },
    ],
  },
];

export default async function AdminDashboard() {
  await requireRole("ADMIN");

  // allSettled, not all: one slow or failing endpoint shows "—" on its own
  // tile(s) rather than throwing the whole dashboard into the error screen.
  const results = await Promise.allSettled([
    apiFetch<User>("/api/auth/me"),
    apiFetch<Course[]>("/api/courses"),
    apiFetch<Classroom[]>("/api/admin/classrooms"),
    apiFetch<Event[]>("/api/admin/events"),
    apiFetch<LearningPath[]>("/api/admin/learning-paths"),
    apiFetch<Certification[]>("/api/admin/certifications"),
    apiFetch<AdminEnrollmentListResponse>("/api/admin/enrollments?page_size=1"),
    apiFetch<Job[]>("/api/admin/jobs"),
    apiFetch<CandidateProfile[]>("/api/admin/candidates"),
    apiFetch<OrderSummary>("/api/admin/orders/summary"),
    apiFetch<SubscriptionSummary>("/api/admin/subscriptions/summary"),
  ]);
  const me = settledOrNull(results[0], "me");
  const courses = settledOrNull(results[1], "courses");
  const classrooms = settledOrNull(results[2], "classrooms");
  const events = settledOrNull(results[3], "events");
  const learningPaths = settledOrNull(results[4], "learning paths");
  const certifications = settledOrNull(results[5], "certifications");
  const enrollments = settledOrNull(results[6], "enrollments");
  const jobs = settledOrNull(results[7], "jobs");
  const candidates = settledOrNull(results[8], "candidates");
  const orderSummary = settledOrNull(results[9], "order summary");
  const subscriptionSummary = settledOrNull(results[10], "subscription summary");

  const upcomingEvents = events ? countUpcoming(events) : undefined;
  const publishedCourses = courses?.filter((c) => c.status === "PUBLISHED").length;
  const publishedClassrooms = classrooms?.filter((p) => p.status === "PUBLISHED").length;
  const openJobs = jobs?.filter((j) => j.status === "PUBLISHED").length;
  const catalogItems =
    courses && classrooms && learningPaths && certifications
      ? courses.length + classrooms.length + learningPaths.length + certifications.length
      : null;

  return (
    <main className="flex flex-1 flex-col gap-8 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Admin dashboard</h1>
          {me && (
            <p className="text-sm text-muted">
              Signed in as {me.name} ({me.email})
            </p>
          )}
        </div>
        <LogoutButton />
      </div>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Total revenue" value={orderSummary ? `₹${orderSummary.total_revenue}` : UNAVAILABLE} />
        <StatTile label="Paid orders" value={orderSummary ? String(orderSummary.total_orders) : UNAVAILABLE} />
        <StatTile
          label="Active subscribers"
          value={subscriptionSummary ? String(subscriptionSummary.active_count) : UNAVAILABLE}
        />
        <StatTile label="Catalog items" value={catalogItems !== null ? String(catalogItems) : UNAVAILABLE} />
        <StatTile label="Enrollments" value={enrollments ? String(enrollments.total) : UNAVAILABLE} />
        <StatTile label="Candidates" value={candidates ? String(candidates.length) : UNAVAILABLE} />
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Published courses"
          value={courses ? `${publishedCourses} / ${courses.length}` : UNAVAILABLE}
        />
        <StatTile
          label="Published classrooms"
          value={classrooms ? `${publishedClassrooms} / ${classrooms.length}` : UNAVAILABLE}
        />
        <StatTile label="Upcoming events" value={upcomingEvents !== undefined ? String(upcomingEvents) : UNAVAILABLE} />
        <StatTile label="Open job listings" value={jobs ? `${openJobs} / ${jobs.length}` : UNAVAILABLE} />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {SECTIONS.map((section) => (
          <section key={section.title} className="rounded-lg border border-border bg-surface p-4">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
              {section.title}
            </h2>
            <div className="flex flex-col gap-1">
              {section.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-md px-3 py-2 text-sm hover:bg-background"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
