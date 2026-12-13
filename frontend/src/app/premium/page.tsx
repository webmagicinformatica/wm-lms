import type { Metadata } from "next";
import { requireStoreOpenOrMember } from "@/lib/site-features";
import Link from "next/link";
import { notFound } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { loginHref } from "@/lib/next-path";
import { pageMetadata } from "@/lib/seo";
import { PremiumCheckout } from "@/components/premium/premium-checkout";
import { CheckCircleIcon, ClockIcon, QuizIcon, SparkleIcon } from "@/components/ui/icons";
import type { MockPack } from "@/lib/mock-tests";
import type { AutopayStatus } from "@/lib/premium-status";
import { formatMoney } from "@/lib/format-money";

type PremiumStatus = {
  enabled: boolean;
  monthly_price: string;
  yearly_price: string;
  active: boolean;
  active_until: string | null;
  is_admin: boolean;
  onboarding_completed: boolean;
  name: string;
  features: string[];
  autopay_available?: boolean;
  autopay?: AutopayStatus | null;
  course_count?: number;
};

export const metadata: Metadata = pageMetadata({
  title: "Premium",
  description:
    "Every course, every certification mock test, and career tools for job matching, CV building and interview prep, in one plan.",
  path: "/premium",
  // Its own link preview (opengraph-image.tsx), not the site-wide photo.
  image: "/premium/opengraph-image",
});

/** Plan features come from Admin > Subscriptions & Plans > Plans, one per
 * line as "Title: description", optionally ending in "(coming soon)". */
function parseFeature(line: string) {
  const soon = /\(coming soon\)\s*$/i.test(line);
  const clean = line.replace(/\(coming soon\)\s*$/i, "").trim();
  const cut = clean.indexOf(": ");
  return cut > 0
    ? { title: clean.slice(0, cut), text: clean.slice(cut + 2), soon }
    : { title: clean, text: "", soon };
}

export default async function PremiumPage({ searchParams }: { searchParams: Promise<{ from?: string | string[] }> }) {
  await requireStoreOpenOrMember(); // P6-26
  const { from } = await searchParams;
  // The source tag of the link that brought the visitor here (P6-03); the
  // page's own buttons report it, so a click is credited to that link.
  const rawFrom = typeof from === "string" ? from.toLowerCase().slice(0, 48) : "";
  const source = /^[a-z0-9][a-z0-9-]*$/.test(rawFrom) ? rawFrom : "premium-page";
  const [status, session, packs] = await Promise.all([
    apiFetch<PremiumStatus>("/api/premium"),
    getOptionalSession(),
    apiFetch<MockPack[]>("/api/mock-tests").catch(() => [] as MockPack[]),
  ]);
  // Hidden until launch (admins can preview).
  if (!status.enabled && !status.is_admin) notFound();

  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_380px] lg:py-14">
        <div className="flex flex-col gap-6">
          <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
            {status.name}
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">Every course, and everything that gets you hired.</h1>
          <p className="max-w-2xl text-lg text-muted">
            {(status.course_count ?? 0) > 1 ? `All ${status.course_count} courses` : "Every course"} on the site, exam-ready
            practice and career tools built around your verified skills. One plan, cancel or stop any time.
          </p>
          {!status.enabled && (
            <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-foreground">
              Admin preview: Premium is switched off in Site Features, so learners can&apos;t see this page yet.
            </p>
          )}
          <h2 id="premium-includes" className="text-xl font-bold text-foreground sm:text-2xl">Premium includes</h2>
          <ul aria-labelledby="premium-includes" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {status.features.map(parseFeature).map((f, i) => (
              <li
                key={f.title}
                className={`flex gap-3 rounded-2xl border p-4 ${
                  // The first item (every course, Phase 9a) leads, full width.
                  i === 0 ? "border-accent/50 bg-accent/10 sm:col-span-2" : "border-border bg-surface"
                }`}
              >
                <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
                    {f.title}
                    {f.soon && (
                      <span className="rounded-full bg-background px-2 py-0.5 text-[11px] font-medium text-muted">Coming soon</span>
                    )}
                  </p>
                  {f.text && <p className="text-sm text-muted">{f.text}</p>}
                </div>
              </li>
            ))}
          </ul>

          {packs.length > 0 && (
            <section aria-labelledby="premium-mock-tests" className="flex flex-col gap-4 rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/10 via-surface to-surface p-5 sm:p-6">
              <div className="flex flex-col gap-1">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                  <QuizIcon className="h-4 w-4" /> Get certified
                </p>
                <h2 id="premium-mock-tests" className="text-xl font-bold text-foreground sm:text-2xl">
                  Every certification mock test, with an AI tutor
                </h2>
                <p className="text-sm text-muted">
                  Full-length, timed exams at the real exam&apos;s length and domain weights. After each one, the AI tutor
                  explains your mistakes and a study plan points you to the lessons that fix them.
                </p>
              </div>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  { icon: <ClockIcon className="h-4 w-4" />, text: "Timed like the real exam, with results by domain" },
                  { icon: <SparkleIcon className="h-4 w-4" />, text: "Ask the AI tutor about any question" },
                  { icon: <CheckCircleIcon className="h-4 w-4" />, text: "A study plan after every exam" },
                ].map((p) => (
                  <li key={p.text} className="flex items-start gap-2 rounded-xl bg-background/70 p-3 text-sm text-foreground">
                    <span className="mt-0.5 text-accent">{p.icon}</span>
                    {p.text}
                  </li>
                ))}
              </ul>
              <ul className="flex flex-wrap gap-2">
                {packs.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/mock-tests/${p.certification_slug}`}
                      className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm hover:border-accent/60"
                    >
                      <span className="font-semibold text-accent">{p.exam_code}</span>
                      <span className="text-foreground">{p.certification_title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {!status.active && (
                <p className="text-sm text-muted">
                  Not sure yet?{" "}
                  <Link href="/mock-tests" className="font-semibold text-accent hover:text-accent-hover">
                    Take a free 15-question readiness check
                  </Link>{" "}
                  for any exam first.
                </p>
              )}
            </section>
          )}
        </div>

        <aside className="flex h-fit flex-col gap-4 rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-20">
          {status.active && !status.is_admin && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircleIcon className="h-5 w-5" />
              Premium until{" "}
              {status.active_until ? new Date(status.active_until).toLocaleDateString(undefined, { dateStyle: "medium" }) : "—"}
            </div>
          )}
          {session ? (
            <PremiumCheckout
              monthly={status.monthly_price}
              yearly={status.yearly_price}
              active={status.active}
              activeUntil={status.active_until}
              autopayAvailable={Boolean(status.autopay_available)}
              autopay={status.autopay ?? null}
              source={source}
            />
          ) : (
            <>
              <ul className="flex flex-col gap-2 text-sm" aria-label="Ways to pay">
                {[
                  ...(status.autopay_available
                    ? [{ title: "Monthly auto-pay", price: `${formatMoney(status.monthly_price, "INR")}/month`, note: "Cancel anytime" }]
                    : [{ title: "30-day pass", price: formatMoney(status.monthly_price, "INR"), note: "One-time payment" }]),
                  { title: "1-year pass", price: formatMoney(status.yearly_price, "INR"), note: "One-time payment" },
                ].map((o, i) => (
                  <li
                    key={o.title}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                      i === 0 && status.autopay_available ? "border-accent bg-accent/10" : "border-border bg-background"
                    }`}
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="font-semibold text-foreground">{o.title}</span>
                      <span className="text-xs text-muted">{o.note}</span>
                    </span>
                    <span className="shrink-0 font-bold text-foreground">{o.price}</span>
                  </li>
                ))}
              </ul>
            <Link
              href={loginHref(source === "premium-page" ? "/premium" : `/premium?from=${source}`)}
              data-premium-click={source}
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-5 text-base font-semibold text-accent-foreground hover:bg-accent-hover"
            >
              Log in to get Premium
            </Link>
            </>
          )}
          {status.active && !status.is_admin && !status.onboarding_completed && (
            <Link
              href="/student/onboarding"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-accent px-5 text-sm font-semibold text-accent hover:bg-accent/10"
            >
              Finish setting up Premium →
            </Link>
          )}
          {status.active && (
            <Link href="/mock-tests" className="text-center text-sm font-semibold text-accent hover:text-accent-hover">
              Go to your mock tests →
            </Link>
          )}
        </aside>
      </div>
    </main>
  );
}
