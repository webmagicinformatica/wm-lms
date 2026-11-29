import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import type { Interview } from "@/lib/career-tools";
import { requireRole } from "@/lib/dal";
import { getSiteFeatures } from "@/lib/site-features";
import { MockInterview } from "@/components/career/mock-interview";
import { ChevronRightIcon } from "@/components/ui/icons";

export const metadata: Metadata = { title: "Mock interview", robots: { index: false } };

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN", "STUDENT");
  if (!(await getSiteFeatures()).premium_enabled) notFound();
  const { id } = await params;
  let iv: Interview;
  try {
    iv = await apiFetch<Interview>(`/api/interviews/${id}`);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 422)) notFound();
    if (err instanceof ApiError && err.status === 402) notFound();
    throw err;
  }

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <nav className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
        <Link href="/student/interviews" className="hover:text-foreground">Mock interviews</Link>
        <ChevronRightIcon className="h-3.5 w-3.5" />
        <span className="text-foreground">{iv.role_title}</span>
      </nav>
      <MockInterview initial={iv} />
    </main>
  );
}
