import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import type { InterviewListItem } from "@/lib/career-tools";
import { requireRole } from "@/lib/dal";
import { getSiteFeatures } from "@/lib/site-features";
import { PremiumLocked } from "@/components/career/premium-locked";
import { StartRoleInterview } from "@/components/career/mock-interview";

export const metadata: Metadata = { title: "Mock interviews", robots: { index: false } };

export default async function InterviewsPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  await requireRole("ADMIN", "STUDENT");
  // Career home's "Practise now" passes the suggested role.
  const role = ((await searchParams).role ?? "").slice(0, 200);
  if (!(await getSiteFeatures()).premium_enabled) notFound();

  let data: { items: InterviewListItem[]; target_roles: string[] } | null = null;
  try {
    data = await apiFetch("/api/interviews");
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 402)) throw err;
  }

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mock interviews</h1>
        <p className="mt-1 text-sm text-muted">
          Practise with an AI interviewer: six questions, one at a time, each answer scored out of 10 with feedback and a model
          answer, then an overall verdict. Start one for any role here, or from a job&apos;s &quot;Am I eligible?&quot; page to
          practise for that exact job.
        </p>
      </div>
      {!data ? (
        <PremiumLocked
          title="Mock interviews are part of Premium"
          text="Practise real interviews for the role you want, get every answer scored with feedback, and see what a strong answer covers."
        />
      ) : (
        <>
          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-lg font-semibold">Start a new interview</h2>
            <StartRoleInterview suggestions={data.target_roles} initialRole={role} />
          </section>
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Your interviews</h2>
            {data.items.length === 0 ? (
              <p className="text-sm text-muted">None yet.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data.items.map((iv) => (
                  <li key={iv.id}>
                    <Link
                      href={`/student/interviews/${iv.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-4 hover:border-accent/60"
                    >
                      <span className="min-w-0">
                        <span className="block font-medium text-foreground">{iv.role_title}</span>
                        <span className="text-sm text-muted">
                          {new Date(iv.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          {" · "}
                          {iv.status === "completed" ? `${iv.answered} questions` : `${iv.answered} of ${iv.total} answered`}
                        </span>
                      </span>
                      <span className="text-sm font-semibold">
                        {iv.status === "completed" ? `${iv.overall_score ?? 0}/100` : "Continue →"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
