import { apiFetch } from "@/lib/api-client";
import { CommunityStats } from "@/lib/types";
import { BookOpenIcon, CalendarIcon, ChatIcon, SearchIcon, UsersIcon } from "@/components/ui/icons";

function StatPill({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
        {icon}
      </span>
      <div className="flex flex-col">
        <span className="text-lg font-bold leading-none">{value.toLocaleString()}+</span>
        <span className="text-xs text-white/70">{label}</span>
      </div>
    </div>
  );
}

/** Colorful gradient hero + stats bar for the Community feed, copying
 * classroom-hero.tsx's established visual pattern (gradient + blurred orbs +
 * translucent pill stats) rather than introducing a new one-off style --
 * this app has no illustration assets, so decoration stays gradient-based. */
export async function CommunityHero({ sort, q }: { sort: string; q?: string }) {
  const stats = await apiFetch<CommunityStats>("/api/community/stats");

  return (
    <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 right-1/4 h-72 w-72 rounded-full bg-black/10 blur-3xl"
      />
      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-12 text-white sm:py-16">
        <div className="flex flex-col gap-3">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
            <ChatIcon className="h-3.5 w-3.5" />
            Community
          </span>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
            Learn. Share. Grow. Together.
          </h1>
          <p className="max-w-xl text-white/85">
            Join a community of learners helping each other build real skills.
          </p>
        </div>

        <form method="GET" action="/community" className="flex w-full max-w-xl items-center gap-2">
          <input type="hidden" name="sort" value={sort} />
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60" />
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search discussions, tags..."
              className="w-full rounded-full bg-white/10 py-2.5 pl-9 pr-4 text-sm text-white placeholder:text-white/60 ring-1 ring-white/15 focus:outline-none focus:ring-white/40"
            />
          </div>
        </form>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatPill icon={<UsersIcon className="h-4 w-4" />} value={stats.member_count} label="Members" />
          <StatPill icon={<ChatIcon className="h-4 w-4" />} value={stats.discussion_count} label="Discussions" />
          <StatPill icon={<CalendarIcon className="h-4 w-4" />} value={stats.upcoming_event_count} label="Events" />
          <StatPill icon={<BookOpenIcon className="h-4 w-4" />} value={stats.course_count} label="Courses" />
        </div>
      </div>
    </div>
  );
}
