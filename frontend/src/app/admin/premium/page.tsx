import type { Metadata } from "next";
import Link from "next/link";

import { StatTile } from "@/components/admin/stat-tile";
import { apiFetch } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import { getSiteFeatures } from "@/lib/site-features";

export const metadata: Metadata = { title: "Premium Members" };

type Member = {
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  since: string;
  until: string | null;
  source: string;
  onboarding: "done" | "skipped" | "started" | "not_started";
  summary: string;
  target_roles: string[];
  has_cv: boolean;
};

const ONBOARDING: Record<Member["onboarding"], { label: string; tone: string }> = {
  done: { label: "Onboarded", tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
  started: { label: "Started", tone: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  skipped: { label: "Skipped", tone: "bg-background text-muted" },
  not_started: { label: "Not started", tone: "bg-red-500/10 text-red-700 dark:text-red-400" },
};

const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "No end date";

export default async function AdminPremiumPage() {
  await requireRole("ADMIN");
  const [members, features] = await Promise.all([apiFetch<Member[]>("/api/admin/premium/members"), getSiteFeatures()]);
  const onboarded = members.filter((m) => m.onboarding === "done").length;
  const withCv = members.filter((m) => m.has_cv).length;

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 sm:p-8">
      <div>
        <h1 className="text-xl font-semibold">Premium Members</h1>
        <p className="text-sm text-muted">
          Learners with an active Premium Career pass and what they told us in onboarding (used by the AI coach, CV tailoring and job matching).
          {!features.premium_enabled && (
            <>
              {" "}Premium Career is currently <strong>off</strong>:{" "}
              <Link href="/admin/site-features" className="text-accent underline">turn it on in Site Features</Link>.
            </>
          )}{" "}
          To give someone Premium by hand, use <Link href="/admin/subscriptions" className="text-accent underline">Subscriptions</Link>.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Active members" value={String(members.length)} />
        <StatTile label="Onboarded" value={String(onboarded)} />
        <StatTile label="Uploaded / built a CV" value={String(withCv)} />
        <StatTile label="Need a nudge" value={String(members.length - onboarded)} />
      </div>
      {members.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface p-6 text-sm text-muted">No active Premium members yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Pass</th>
                <th className="px-4 py-3">Onboarding</th>
                <th className="px-4 py-3">Goals</th>
                <th className="px-4 py-3">CV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border align-top">
              {members.map((m) => (
                <tr key={m.user_id}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/users?q=${encodeURIComponent(m.email)}`} className="font-medium text-foreground hover:text-accent">
                      {m.name}
                    </Link>
                    <span className="block text-xs text-muted">{m.email}</span>
                    {m.phone && <span className="block text-xs text-muted">{m.phone}</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs">
                    <span className="block">Since {date(m.since)}</span>
                    <span className="block text-muted">Until {date(m.until)}</span>
                    <span className="block text-muted">{m.source === "MANUAL" ? "Given by admin" : "Paid"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ONBOARDING[m.onboarding].tone}`}>
                      {ONBOARDING[m.onboarding].label}
                    </span>
                  </td>
                  <td className="max-w-md px-4 py-3 text-xs">
                    {m.target_roles.length > 0 && <span className="block font-medium text-foreground">{m.target_roles.join(", ")}</span>}
                    <span className="block text-muted">{m.summary || "–"}</span>
                  </td>
                  <td className="px-4 py-3 text-xs">{m.has_cv ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
