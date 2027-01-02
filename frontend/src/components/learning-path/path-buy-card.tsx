import Link from "next/link";

import { BuyPathButton } from "@/components/checkout/buy-path-button";
import { BTN_PRIMARY, CARD, CheckIcon } from "@/components/learning-path/page-ui";
import { SUCCESS_TEXT, plural } from "@/components/learning-path/path-helpers";
import { formatMoney } from "@/lib/format-money";
import { loginHref } from "@/lib/next-path";
import type { LearningPathCatalogDetail, PathOffer } from "@/lib/types";

const BUY = `${BTN_PRIMARY} min-h-12 w-full text-[15px]`;

/** "10 courses now, 2 more when they open." */
function whatYouGet(offer: PathOffer): string {
  const now = `${plural(offer.open_count, "course")} now`;
  return offer.coming_soon_count > 0 ? `${now}, ${offer.coming_soon_count} more when they open.` : `${now}.`;
}

/**
 * The whole career path in one payment (CP-02): price, what earlier purchases
 * take off it, and the button. Also covers "nothing left to pay" and "already
 * yours". `children` goes under the button (the "includes" list).
 */
export function PathBuyCard({
  path,
  offer,
  canBuy,
  loggedIn,
  premiumOn,
  id,
  className = "",
  children,
}: {
  path: Pick<LearningPathCatalogDetail, "id" | "slug" | "title">;
  offer: PathOffer;
  /** Instructors can't buy. */
  canBuy: boolean;
  loggedIn: boolean;
  premiumOn: boolean;
  /** Anchor for the page's "Buy the whole path" links. */
  id?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const money = (v: string) => formatMoney(v, offer.currency);
  const shell = `${CARD} flex scroll-mt-32 flex-col gap-4 p-[22px] ${className}`;

  if (offer.state === "owned") {
    return (
      <div id={id} className={shell}>
        <div className="flex items-start gap-2.5">
          <CheckIcon className={`mt-0.5 h-5 w-5 shrink-0 ${SUCCESS_TEXT}`} />
          <div className="flex flex-col gap-1">
            <strong className="text-base text-foreground">Every open course here is yours</strong>
            <Link href="/student/my-courses" className="w-fit text-sm text-accent underline hover:text-accent-hover">
              Go to My Learning
            </Link>
          </div>
        </div>
        {children}
      </div>
    );
  }

  const claim = offer.state === "claim";
  const hasCredit = Number(offer.credit) > 0;
  const saves = Number(offer.courses_total) > Number(offer.price);
  const missingOpen = Number(offer.remaining_total);
  // Someone given most courses for nothing may do better with single courses: say so.
  const singlesCheaper = !claim && loggedIn && offer.owned_count > 0 && missingOpen <= Number(offer.payable);

  return (
    <div id={id} className={shell}>
      <div className="flex flex-col gap-1">
        <span className="text-[13px] text-muted">{claim ? "You've already paid for this path" : "The whole path, one payment"}</span>
        <span className="flex flex-wrap items-baseline gap-x-2.5">
          <strong className="text-[28px] leading-tight text-foreground">{money(offer.payable)}</strong>
          {!hasCredit && saves && (
            <span className="text-sm text-muted">
              <s aria-hidden="true">{money(offer.courses_total)}</s>
              <span className="sr-only">instead of {money(offer.courses_total)}</span> one at a time
            </span>
          )}
        </span>
        <span className="text-[13px] text-muted">
          {claim
            ? "What you paid for courses here covers the path price. Add the rest at no extra cost."
            : `${whatYouGet(offer)} Yours for good.`}
        </span>
      </div>

      {hasCredit && !claim && (
        <dl className="flex flex-col gap-1.5 rounded-xl border border-border bg-background px-3.5 py-3 text-sm">
          {[
            ["Path price", money(offer.price)],
            ["Already paid for courses here", `−${money(offer.credit)}`],
            ["You pay", money(offer.payable)],
          ].map(([term, value], i) => (
            <div key={term} className={`flex justify-between gap-3 ${i === 2 ? "border-t border-border pt-1.5 font-semibold text-foreground" : "text-muted"}`}>
              <dt>{term}</dt>
              <dd className="whitespace-nowrap">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {singlesCheaper && (
        <p className="text-[13px] text-muted">
          The open courses you don&apos;t have cost {money(offer.remaining_total)} one at a time.
        </p>
      )}

      {!loggedIn ? (
        <Link href={loginHref(`/learning-paths/${path.slug}`)} className={BUY}>
          Buy the whole path
        </Link>
      ) : (
        canBuy && (
          <BuyPathButton
            key={`${offer.state}:${offer.payable}`}
            pathId={path.id}
            pathTitle={path.title}
            payable={offer.payable}
            label={claim ? "Add the rest to My Learning" : "Buy the whole path"}
            className={BUY}
          />
        )
      )}
      {premiumOn && (
        <p className="text-[13px] leading-normal text-muted">
          Mock tests, jobs, the CV builder and mock interviews aren&apos;t part of it: they come with{" "}
          <Link href="/premium" className="text-accent underline hover:text-accent-hover">
            Premium
          </Link>
          .
        </p>
      )}
      {children}
    </div>
  );
}
