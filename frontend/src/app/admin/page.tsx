import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import {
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
      { label: "Subscription Plans", href: "/admin/subscription-plans" },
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
  const session = await requireRole("ADMIN");

  const [courses, classrooms, events, learningPaths, certifications, enrollments, jobs, candidates, orderSummary, subscriptionSummary] =
    await Promise.all([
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

  const publishedCourses = courses.filter((c) => c.status === "PUBLISHED").length;
  const publishedClassrooms = classrooms.filter((p) => p.status === "PUBLISHED").length;
  const openJobs = jobs.filter((j) => j.status === "PUBLISHED").length;
  const catalogItems = courses.length + classrooms.length + learningPaths.length + certifications.length;

  return (
    <main className="flex flex-1 flex-col gap-8 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Admin dashboard</h1>
          <p className="text-sm text-muted">Signed in as {session.userId}</p>
        </div>
        <LogoutButton />
      </div>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Total revenue" value={`₹${orderSummary.total_revenue}`} />
        <StatTile label="Paid orders" value={String(orderSummary.total_orders)} />
        <StatTile label="Active subscribers" value={String(subscriptionSummary.active_count)} />
        <StatTile label="Catalog items" value={String(catalogItems)} />
        <StatTile label="Enrollments" value={String(enrollments.total)} />
        <StatTile label="Candidates" value={String(candidates.length)} />
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Published courses" value={`${publishedCourses} / ${courses.length}`} />
        <StatTile label="Published classrooms" value={`${publishedClassrooms} / ${classrooms.length}`} />
        <StatTile label="Upcoming events" value={String(events.length)} />
        <StatTile label="Open job listings" value={`${openJobs} / ${jobs.length}`} />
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
