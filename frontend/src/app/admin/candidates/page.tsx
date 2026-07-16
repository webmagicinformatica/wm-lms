import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CandidateProfile } from "@/lib/types";
import { StatTile } from "@/components/admin/stat-tile";
import { TagChips } from "@/components/ui/tag-chips";
import { AdminPageTabs, CAREERS_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminCandidatesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; skill?: string }>;
}) {
  await requireRole("ADMIN");
  const { q, skill } = await searchParams;

  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (skill) query.set("skill", skill);
  const suffix = query.toString() ? `?${query.toString()}` : "";

  const candidates = await apiFetch<CandidateProfile[]>(`/api/admin/candidates${suffix}`);
  const withCv = candidates.filter((c) => c.resume_url).length;
  const currentlyPremium = candidates.filter((c) => c.has_premium_access).length;

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={CAREERS_TABS} />
      <h1 className="text-xl font-semibold">Candidates</h1>

      <div className="flex flex-wrap gap-4">
        <StatTile label="Total profiles" value={String(candidates.length)} />
        <StatTile label="With CV uploaded" value={String(withCv)} />
        <StatTile label="Currently Premium" value={String(currentlyPremium)} />
      </div>

      <form className="flex gap-3" method="get">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search name, email, headline"
          className="flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm"
        />
        <input
          name="skill"
          defaultValue={skill ?? ""}
          placeholder="Filter by skill"
          className="w-48 rounded-md border border-border bg-surface px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-md border border-border px-3 py-2 text-sm hover:bg-surface"
        >
          Filter
        </button>
      </form>

      {candidates.length === 0 ? (
        <p className="text-sm text-muted">No matching candidate profiles.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="py-2">Student</th>
              <th className="py-2">Headline</th>
              <th className="py-2">Skills</th>
              <th className="py-2">CV</th>
              <th className="py-2">Premium</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((candidate) => (
              <tr key={candidate.id} className="border-b border-border align-top">
                <td className="py-2">
                  <div className="font-medium">{candidate.student_name}</div>
                  <div className="text-xs text-muted">{candidate.student_email}</div>
                </td>
                <td className="py-2">{candidate.headline ?? "—"}</td>
                <td className="py-2">
                  <TagChips tags={candidate.skills} />
                </td>
                <td className="py-2">
                  {candidate.resume_url ? (
                    <a
                      href={candidate.resume_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-accent hover:underline"
                    >
                      View CV
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      candidate.has_premium_access
                        ? "bg-green-100 text-green-800"
                        : "bg-background text-muted"
                    }`}
                  >
                    {candidate.has_premium_access ? "Active" : "Lapsed"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
