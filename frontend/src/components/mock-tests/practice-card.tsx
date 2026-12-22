import Link from "next/link";

import { formatMoney } from "@/lib/format-money";
import { signupHref } from "@/lib/next-path";
import { indiaDate, scoreTone, TONE_TEXT, type MockPracticeCard } from "@/lib/mock-tests";
import { StartReadinessButton } from "@/components/mock-tests/start-readiness-button";
import { ReadinessRing } from "@/components/mock-tests/readiness-result";
import { CheckCircleIcon, TrophyIcon } from "@/components/ui/icons";

/**
 * "Practice for <exam>" (course page, lesson Jobs tab), the course
 * completion "Are you exam-ready?" card, and the dashboard's "Get certified"
 * card. The free readiness check is the action; Premium is mentioned as
 * plain text (the page's one upgrade prompt lives elsewhere).
 *
 * `signedIn` false: the check links to sign-up and comes back here.
 */
export function PracticeCard({
  card,
  variant = "course",
  signedIn,
  returnTo,
}: {
  card: MockPracticeCard;
  variant?: "course" | "complete" | "dashboard" | "tab";
  signedIn: boolean;
  /** Where sign-up returns to (defaults to the mock test page). */
  returnTo?: string;
}) {
  const packHref = `/mock-tests/${card.certification_slug}`;
  const heading =
    variant === "dashboard"
      ? "Get certified"
      : variant === "complete"
        ? `You finished the course. Are you ${card.exam_code} exam-ready?`
        : `Practice for ${card.exam_code}`;
  const sub =
    variant === "complete"
      ? `Find out in 20 minutes with a free 15-question readiness check across every ${card.exam_code} domain.`
      : card.certification_title;
  const fullExams =
    card.access === "premium"
      ? `All ${card.exam_count} full exams are included in your Premium.`
      : card.access === "purchased" || card.access === "admin"
        ? `You have all ${card.exam_count} full exams.`
        : card.premium_enabled
          ? `${card.exam_count} full-length exams, an AI tutor and a study plan are included in Premium.`
          : `${card.exam_count} full-length exams with every answer explained.`;
  // MT-02: next to Premium, the pack is also sold on its own (a quiet link, not a second upgrade prompt).
  const buyAlone = !card.access && card.premium_enabled && card.sales_open && card.price ? card.price : null;
  const tone = card.latest_percent !== null ? scoreTone(card.latest_percent, card.pass_percent) : null;
  const Heading = variant === "tab" ? "h3" : "h2";

  return (
    <section
      className={`flex min-w-0 flex-col gap-4 rounded-2xl border p-4 sm:p-5 ${
        variant === "complete" ? "border-emerald-500/40 bg-emerald-500/5" : "border-border bg-surface"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
          <TrophyIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <Heading className="text-base font-semibold leading-snug text-foreground">{heading}</Heading>
          <p className="text-sm text-muted">{sub}</p>
        </div>
      </div>

      {card.latest_percent !== null && tone ? (
        <div className="flex items-center gap-4">
          <ReadinessRing percent={card.latest_percent} passPercent={card.pass_percent} size={84} />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">Your latest readiness</p>
            <p className={`text-lg font-bold ${TONE_TEXT[tone]}`}>{card.latest_label}</p>
            {card.latest_attempt_id && (
              <Link href={`/mock-tests/readiness/${card.latest_attempt_id}`} className="text-sm font-semibold text-accent hover:text-accent-hover">
                See your result →
              </Link>
            )}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {card.latest_percent === null &&
          (signedIn ? (
            <StartReadinessButton packId={card.pack_id} className="sm:w-auto sm:min-w-56" />
          ) : (
            <Link
              href={signupHref(returnTo ?? packHref)}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover"
            >
              Take the free readiness check
            </Link>
          ))}
        {card.latest_percent !== null && !card.next_available_at && signedIn && (
          <StartReadinessButton packId={card.pack_id} label="Retake the readiness check" variant="secondary" className="sm:w-auto sm:min-w-56" />
        )}
        <Link
          href={packHref}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-semibold text-foreground hover:bg-background"
        >
          {card.access ? "Open the mock tests" : "See the mock tests"}
        </Link>
      </div>

      <p className="flex items-start gap-2 text-xs text-muted">
        <CheckCircleIcon className="mt-px h-3.5 w-3.5 shrink-0 text-accent" />
        <span>
          {fullExams}
          {buyAlone && (
            <>
              {" "}
              <Link href={`${packHref}#buy`} className="font-semibold text-accent underline-offset-2 hover:text-accent-hover hover:underline">
                Or buy just this mock test for {formatMoney(buyAlone, card.currency ?? "INR")}
              </Link>
              .
            </>
          )}
          {card.next_available_at && ` Next readiness check: ${indiaDate(card.next_available_at)}.`}
        </span>
      </p>
    </section>
  );
}
