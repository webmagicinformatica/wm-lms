import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { getSiteUrl } from "@/lib/site-url";
import { ReferralShare } from "@/components/student/referral-share";
import { HubTabs, REWARDS_TABS } from "@/components/student/hub-tabs";

type Referrals = {
  code: string;
  signups: number;
  qualified: number;
  credits_earned: number;
  credits_used: number;
  credits_available: number;
  next_credit_in: number;
  per_credit: number;
};

export default async function ReferralsPage() {
  await requireRole("ADMIN", "STUDENT");
  const r = await apiFetch<Referrals>("/api/student/referrals");
  const link = `${getSiteUrl()}/?ref=${r.code}`;
  const progress = r.per_credit - r.next_credit_in;

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <HubTabs tabs={REWARDS_TABS} label="Rewards" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Refer friends</h1>
        <p className="mt-1 text-sm text-muted">
          Every {r.per_credit} friends who sign up with your link earn you a free credit. Each credit unlocks every
          full-length mock exam for one certification, for good.
          Your friends get every course free.
        </p>
      </div>

      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-sm font-semibold text-foreground">Your link</h2>
        <ReferralShare link={link} />
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-3xl font-bold text-foreground">{r.signups}</p>
          <p className="text-sm text-muted">Friends signed up</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-3xl font-bold text-foreground">{r.credits_available}</p>
          <p className="text-sm text-muted">
            Free mock-test credit{r.credits_available === 1 ? "" : "s"} to use
            {r.credits_used > 0 && ` (${r.credits_used} used)`}
          </p>
        </div>
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-foreground">
            {r.next_credit_in === r.per_credit && r.qualified > 0
              ? `${r.per_credit} more sign-ups for your next credit`
              : `${r.next_credit_in} more sign-up${r.next_credit_in === 1 ? "" : "s"} for your next credit`}
          </p>
          <div className="h-2.5 overflow-hidden rounded-full bg-background">
            <div className="h-full rounded-full bg-accent" style={{ width: `${(100 * progress) / r.per_credit}%` }} />
          </div>
        </div>
      </section>

      <p className="text-xs text-muted">
        A sign-up counts once your friend has finished creating their account (with a mobile number). Use a credit
        on any certification&apos;s mock-test page. The AI tutor and study plan come with Premium.
      </p>
    </main>
  );
}
