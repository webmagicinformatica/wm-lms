import Link from "next/link";

import { UpgradeNudge } from "@/components/premium/upgrade-nudge";
import { BriefcaseIcon, ChatIcon, FileTextIcon, SparkleIcon, SendIcon } from "@/components/ui/icons";
import type { CareerMatches } from "@/lib/career";
import { APP_STATUS, type Applications, type InterviewListItem } from "@/lib/career-tools";

import { CARD, FOCUS, ICON_TILE, ProgressRing, SeeAllLink, plural } from "./ui";

// Phones: each tile is a compact row (icon, label and number on one line,
// detail underneath) so the three don't stack into a tall column.
const TILE = `group flex h-full min-w-0 flex-col gap-3 rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-accent/70 max-sm:flex-row max-sm:flex-wrap max-sm:items-center max-sm:gap-x-3 max-sm:gap-y-2 max-sm:p-3.5 ${FOCUS}`;

function TileHead({ icon: Icon, label, tone }: { icon: typeof BriefcaseIcon; label: string; tone: string }) {
  return (
    <span className="flex items-center gap-2.5 max-sm:flex-1">
      <span className={`${ICON_TILE} h-8 w-8 ${tone}`}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-sm font-semibold text-foreground">{label}</span>
    </span>
  );
}

function JobsTile({ matches }: { matches: CareerMatches | null }) {
  const best = matches?.matches.find((m) => m.score > 0);
  const count = matches ? (matches.good_matches > 0 ? matches.good_matches : matches.total_jobs) : null;
  return (
    <Link href="/student/career" className={TILE}>
      <TileHead icon={BriefcaseIcon} label="Jobs for you" tone="bg-sky-500/15 text-sky-700 dark:text-sky-300" />
      {count === null ? (
        <span className="text-sm text-muted">Couldn&apos;t load your matches right now.</span>
      ) : (
        <>
          <span className="flex items-baseline gap-1.5">
            <strong className="text-2xl font-bold tabular-nums tracking-tight sm:text-3xl text-foreground">{count}</strong>
            <span className="text-sm text-muted">
              {matches && matches.good_matches > 0 ? "match your skills" : "open jobs"}
            </span>
          </span>
          {best ? (
            <span className="mt-auto max-sm:basis-full flex items-center gap-2 text-xs text-muted">
              <span className="shrink-0 rounded-full bg-sky-500/15 px-2 py-0.5 font-semibold text-sky-700 dark:text-sky-300">
                {best.score}%
              </span>
              <span className="truncate">
                Best: <span className="font-medium text-foreground">{best.title}</span> · {best.company_name}
              </span>
            </span>
          ) : (
            <span className="mt-auto max-sm:basis-full text-xs text-muted">Finish courses to unlock better matches.</span>
          )}
        </>
      )}
    </Link>
  );
}

function ApplicationsTile({ applications }: { applications: Applications | null }) {
  const items = applications?.items ?? [];
  const counts = APP_STATUS.map((s) => ({ ...s, n: items.filter((a) => a.status === s.key).length })).filter((s) => s.n > 0);
  return (
    <Link href="/student/applications" className={TILE}>
      <TileHead icon={SendIcon} label="Applications" tone="bg-amber-500/15 text-amber-700 dark:text-amber-300" />
      {applications === null ? (
        <span className="text-sm text-muted">Couldn&apos;t load your applications right now.</span>
      ) : items.length === 0 ? (
        <>
          <strong className="text-2xl font-bold tabular-nums tracking-tight sm:text-3xl text-foreground">0</strong>
          <span className="mt-auto max-sm:basis-full text-xs text-muted">Save a job to start tracking it here.</span>
        </>
      ) : (
        <>
          <span className="flex items-baseline gap-1.5">
            <strong className="text-2xl font-bold tabular-nums tracking-tight sm:text-3xl text-foreground">{items.length}</strong>
            <span className="text-sm text-muted">tracked</span>
          </span>
          <span className="mt-auto max-sm:basis-full flex flex-wrap gap-1.5">
            {counts.map((s) => (
              <span key={s.key} className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.tone}`}>
                {s.n} {s.label}
              </span>
            ))}
          </span>
        </>
      )}
    </Link>
  );
}

function InterviewTile({ interviews }: { interviews: InterviewListItem[] | null }) {
  const latest = interviews?.find((iv) => iv.status === "completed" && iv.overall_score !== null);
  const open = interviews?.find((iv) => iv.status === "in_progress");
  return (
    <Link href={latest ? `/student/interviews/${latest.id}` : "/student/interviews"} className={TILE}>
      <TileHead icon={ChatIcon} label="Mock interviews" tone="bg-violet-500/15 text-violet-700 dark:text-violet-300" />
      {interviews === null ? (
        <span className="text-sm text-muted">Couldn&apos;t load your interviews right now.</span>
      ) : latest ? (
        <span className="flex items-center gap-3">
          <ProgressRing
            percent={latest.overall_score ?? 0}
            size={52}
            stroke={5}
            label="Latest interview score"
            strokeClass="stroke-violet-500"
          />
          <span className="flex min-w-0 flex-col">
            <span className="text-xs text-muted">Latest score</span>
            <span className="truncate text-sm font-semibold text-foreground">{latest.role_title}</span>
            {open && <span className="truncate text-xs text-muted">1 interview in progress</span>}
          </span>
        </span>
      ) : open ? (
        <>
          <strong className="text-base font-semibold text-foreground">{open.role_title}</strong>
          <span className="mt-auto max-sm:basis-full text-xs text-muted">
            {open.answered} of {plural(open.total, "question")} answered. Pick up where you left off.
          </span>
        </>
      ) : (
        <>
          <strong className="text-base font-semibold text-foreground">Practise with an AI interviewer</strong>
          <span className="mt-auto max-sm:basis-full text-xs text-muted">Six questions, each answer scored with feedback.</span>
        </>
      )}
    </Link>
  );
}

/** Blurred placeholder tiles behind the locked state. Fake numbers, hidden from assistive tech. */
function SampleTiles() {
  const box = "flex flex-col gap-3 rounded-xl border border-border bg-background/60 p-4";
  return (
    <div aria-hidden="true" className="pointer-events-none grid select-none gap-3 opacity-70 blur-[2px] sm:grid-cols-3 max-sm:[&>*:nth-child(n+2)]:hidden">
      <div className={box}>
        <TileHead icon={BriefcaseIcon} label="Jobs for you" tone="bg-sky-500/15 text-sky-700 dark:text-sky-300" />
        <strong className="text-3xl font-bold text-foreground">12</strong>
        <span className="text-xs text-muted">Best: Cloud Engineer · 86%</span>
      </div>
      <div className={box}>
        <TileHead icon={SendIcon} label="Applications" tone="bg-amber-500/15 text-amber-700 dark:text-amber-300" />
        <strong className="text-3xl font-bold text-foreground">5</strong>
        <span className="flex gap-1.5">
          {APP_STATUS.slice(1, 4).map((s) => (
            <span key={s.key} className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.tone}`}>
              2 {s.label}
            </span>
          ))}
        </span>
      </div>
      <div className={box}>
        <TileHead icon={ChatIcon} label="Mock interviews" tone="bg-violet-500/15 text-violet-700 dark:text-violet-300" />
        <strong className="text-3xl font-bold text-foreground">78%</strong>
        <span className="text-xs text-muted">DevOps Engineer</span>
      </div>
    </div>
  );
}

/**
 * The career payoff, in the first screen. Premium learners (and admins) see
 * their own numbers; free learners see the same card blurred with one Get
 * Premium button. This is the dashboard's only upgrade prompt.
 */
export function CareerSnapshot({
  mode,
  matches,
  applications,
  interviews,
  price,
}: {
  mode: "premium" | "locked";
  matches: CareerMatches | null;
  applications: Applications | null;
  interviews: InterviewListItem[] | null;
  price: string | null;
}) {
  return (
    <section aria-labelledby="career-heading" className={`${CARD} relative flex flex-col gap-4 overflow-hidden p-5 sm:p-6`}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl"
      />
      <div className="relative flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 id="career-heading" className="text-lg font-semibold tracking-tight text-foreground">
              Career snapshot
            </h2>
            <span
              aria-hidden="true"
              className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-foreground"
            >
              <SparkleIcon className="h-3 w-3 text-accent" />
              Premium
            </span>
          </div>
          <p className="text-sm text-muted">From what you&apos;ve learned to the jobs you can land.</p>
        </div>
        {mode === "premium" && (
          <span className="max-sm:hidden">
            <SeeAllLink href="/student/career/home">Career home</SeeAllLink>
          </span>
        )}
      </div>

      {mode === "premium" ? (
        <>
          <div className="relative grid gap-3 sm:grid-cols-3">
            <JobsTile matches={matches} />
            <ApplicationsTile applications={applications} />
            <InterviewTile interviews={interviews} />
          </div>
          <div className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <Link
              href="/student/cv"
              className={`inline-flex w-fit items-center gap-1.5 rounded-md text-sm font-medium text-muted hover:text-foreground ${FOCUS}`}
            >
              <FileTextIcon className="h-4 w-4" />
              Update your CV to sharpen your matches
            </Link>
            <span className="sm:hidden">
              <SeeAllLink href="/student/career/home">Career home</SeeAllLink>
            </span>
          </div>
        </>
      ) : (
        // The blurred sample stays fully visible; the one prompt sits under it.
        <div className="relative flex flex-col gap-3">
          <SampleTiles />
          <div className="[&>section]:bg-surface">
            <UpgradeNudge
              headingLevel="h3"
              title={
                matches && matches.good_matches > 0
                  ? `${plural(matches.good_matches, "job matches", "jobs match")} your skills`
                  : "Turn your learning into job offers"
              }
              text="See every match with your score, track applications and practise AI mock interviews."
              price={price ? `${price} / 30 days` : undefined}
              from="dashboard-career"
            />
          </div>
        </div>
      )}
    </section>
  );
}
