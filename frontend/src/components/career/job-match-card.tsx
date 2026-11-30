import Link from "next/link";

import type { JobMatch } from "@/lib/career";

const LABEL: Record<string, string> = {
  REMOTE: "Remote",
  HYBRID: "Hybrid",
  ONSITE: "On-site",
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  FREELANCE: "Freelance",
};

function tone(score: number) {
  if (score >= 75) return { bar: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-400" };
  if (score >= 50) return { bar: "bg-accent", text: "text-accent" };
  return { bar: "bg-slate-400", text: "text-muted" };
}

/** One job with the learner's match score, matched skills, and the
 * course that closes each missing skill. */
export function JobMatchCard({ match, compact = false }: { match: JobMatch; compact?: boolean }) {
  const t = tone(match.score);
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <Link href={`/jobs/${match.slug}`} className="font-semibold text-foreground hover:text-accent">
            {match.title}
          </Link>
          {match.target_fit && (
            <span className="ml-2 rounded-full bg-accent/10 px-2 py-0.5 align-middle text-[11px] font-semibold text-accent">Your target role</span>
          )}
          <p className="text-sm text-muted">
            {match.company_name}
            {match.location && ` · ${match.location}`} · {LABEL[match.work_mode] ?? match.work_mode} ·{" "}
            {LABEL[match.employment_type] ?? match.employment_type}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className={`text-xl font-bold tabular-nums ${t.text}`}>{match.score}%</p>
          <p className="text-[11px] text-muted">match</p>
        </div>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-background" aria-hidden>
        <div className={`h-full rounded-full ${t.bar}`} style={{ width: `${Math.max(3, match.score)}%` }} />
      </div>
      {!compact && (
        <div className="flex flex-col gap-2 text-sm">
          {match.matched.length > 0 && (
            <p className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted">You have:</span>
              {match.matched.map((s) => (
                <span key={s} className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {s}
                </span>
              ))}
            </p>
          )}
          {match.missing.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="text-muted">To reach 100%:</span>
              <ul className="flex flex-col gap-1">
                {match.missing.map((s) => (
                  <li key={s} className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-foreground">{s}</span>
                    {match.gap_courses[s] ? (
                      <Link href={match.gap_courses[s].url} className="text-xs font-semibold text-accent hover:text-accent-hover">
                        Learn it: {match.gap_courses[s].title} →
                      </Link>
                    ) : (
                      <span className="text-xs text-muted">no course yet</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Shown instead of the list without Premium. */
export function MatchesTeaser({ goodMatches, totalJobs, bestScore }: { goodMatches: number; totalJobs: number; bestScore: number }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-accent/40 bg-accent/5 p-5">
      <p className="text-lg font-bold text-foreground">
        {goodMatches > 0
          ? `${goodMatches} job${goodMatches === 1 ? "" : "s"} match your skills`
          : `${totalJobs} open job${totalJobs === 1 ? "" : "s"} to explore`}
        {bestScore > 0 && <span className="text-muted">, best match {bestScore}%</span>}
      </p>
      <p className="text-sm text-muted">
        Premium shows every job ranked by how well you fit, the exact skills you&apos;re missing, and the course
        that closes each gap.
      </p>
      <Link
        href="/premium?from=job-match"
        className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
      >
        See my matches with Premium
      </Link>
    </div>
  );
}
