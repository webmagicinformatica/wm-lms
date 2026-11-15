import { CheckCircleIcon, LockIcon, TrophyIcon } from "@/components/ui/icons";

/** One achievement or milestone on the student's badge grids. A locked
 * badge keeps its text at full contrast -- only the icon is dimmed
 * (grayscale) -- and says "Locked" in words rather than relying on the
 * dimming alone. */
export function BadgeCard({
  title,
  description,
  iconUrl,
  points,
  earned,
  earnedAt,
  requirement,
}: {
  title: string;
  description: string | null;
  iconUrl: string | null;
  points: number;
  earned: boolean;
  earnedAt: string | null;
  /** What it takes to earn it -- shown while locked. */
  requirement?: string;
}) {
  return (
    <li className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
            earned ? "bg-accent/15" : "bg-background grayscale opacity-50"
          }`}
        >
          {iconUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={iconUrl} alt="" className="h-9 w-9 object-contain" />
          ) : (
            <TrophyIcon className={`h-7 w-7 ${earned ? "text-accent" : "text-muted"}`} />
          )}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-base font-semibold leading-snug">{title}</h2>
          {description && <p className="text-sm text-muted">{description}</p>}
        </div>
      </div>

      {!earned && requirement && <p className="text-sm text-muted">{requirement}</p>}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
        {earned ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <CheckCircleIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Earned{earnedAt ? ` ${new Date(earnedAt).toLocaleDateString()}` : ""}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold text-muted">
            <LockIcon className="h-3.5 w-3.5" />
            Locked
          </span>
        )}
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            earned ? "bg-accent/15 text-foreground" : "bg-background text-muted"
          }`}
        >
          {earned ? `+${points} points` : `${points} points`}
        </span>
      </div>
    </li>
  );
}
