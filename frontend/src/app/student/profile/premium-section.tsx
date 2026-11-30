import Link from "next/link";

import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { formatMoney } from "@/lib/format-money";
import type { PremiumStatus } from "@/lib/premium-status";
import { cancelPremiumAutopayProfileAction } from "./actions";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";
const ghostButton = `inline-flex min-h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:bg-background ${focusRing}`;
const dangerButton = `inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-danger/50 px-4 text-sm font-semibold text-danger transition-colors hover:bg-danger/10 sm:w-auto ${focusRing}`;
const PILL = "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold";

function day(iso: string | null | undefined): string {
  return iso
    ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
    : "";
}

/** Account & security → Premium Career (P7-04): the member's plan, monthly
 * auto-pay (renewal date, amount, Cancel auto-pay) or their one-time pass. */
export function PremiumSection({ premium }: { premium: PremiumStatus }) {
  const autopay = premium.autopay ?? null;
  const upgrade = "/premium?from=profile-premium";
  const paidUntil = day(autopay?.paid_until ?? premium.active_until);

  let pill: { label: string; tone: string } | null = null;
  let body: React.ReactNode;
  let actions: React.ReactNode = null;

  const cancelForm = (
    <form action={cancelPremiumAutopayProfileAction}>
      <ConfirmSubmitButton
        className={dangerButton}
        title="Cancel monthly auto-pay?"
        message={
          <>
            Razorpay won&apos;t take any more payments. You keep Premium until <strong>{paidUntil}</strong>, and you can
            turn auto-pay on again any time.
          </>
        }
        confirmLabel="Cancel auto-pay"
        pendingLabel="Cancelling..."
      >
        Cancel auto-pay
      </ConfirmSubmitButton>
    </form>
  );

  if (autopay && autopay.state === "active") {
    pill = { label: "Auto-pay on", tone: "bg-success/15 text-foreground" };
    body = (
      <>
        <p className="text-sm font-medium text-foreground">
          Auto-pay on
          {autopay.next_charge_at ? ` · renews ${day(autopay.next_charge_at)}` : ""} ·{" "}
          {formatMoney(autopay.amount, autopay.currency)}/month
        </p>
        <p className="text-sm text-muted">
          Premium is paid until {paidUntil}. Payments go through Razorpay (UPI AutoPay, card or bank e-mandate), and
          Razorpay notifies you before each one.
        </p>
      </>
    );
    actions = cancelForm;
  } else if (autopay && (autopay.state === "pending" || autopay.state === "halted")) {
    pill = { label: "Payment failed", tone: "bg-amber-500/15 text-amber-800 dark:text-amber-300" };
    body = (
      <>
        <p className="text-sm font-medium text-foreground">Your last auto-pay payment didn&apos;t go through.</p>
        <p className="text-sm text-muted">
          You keep Premium until {paidUntil}.{" "}
          {autopay.state === "pending"
            ? "Razorpay will try again over the next few days; check your UPI app or bank."
            : "Turn auto-pay on again with another payment method to keep Premium without a gap."}
        </p>
      </>
    );
    actions = (
      <div className="flex flex-col gap-2 sm:flex-row">
        {autopay.state === "halted" && (
          <Link href={upgrade} className={ghostButton}>
            Update payment method
          </Link>
        )}
        {cancelForm}
      </div>
    );
  } else if (autopay) {
    pill = { label: "Auto-pay off", tone: "border border-border text-muted" };
    body = (
      <p className="text-sm text-foreground">
        Auto-pay is off, so nothing more will be charged. You have Premium until {paidUntil}.
      </p>
    );
    actions = premium.autopay_available ? (
      <Link href={upgrade} className={ghostButton}>
        Turn auto-pay back on
      </Link>
    ) : null;
  } else if (premium.active) {
    pill = { label: "One-time pass", tone: "border border-border text-muted" };
    body = (
      <>
        <p className="text-sm text-foreground">
          {premium.active_until ? `Premium until ${day(premium.active_until)}.` : "Premium with no end date."} Passes
          don&apos;t renew by themselves.
        </p>
        {premium.autopay_available && premium.active_until && (
          <p className="text-sm text-muted">
            With monthly auto-pay you&apos;re charged {formatMoney(premium.monthly_price, "INR")} the day you turn it on
            and every month after; those months are added after this pass ends on {day(premium.active_until)}.
          </p>
        )}
      </>
    );
    actions = premium.active_until ? (
      <Link href={upgrade} className={ghostButton}>
        {premium.autopay_available ? "Turn on monthly auto-pay" : "Extend Premium"}
      </Link>
    ) : null;
  } else {
    body = <p className="text-sm text-muted">You&apos;re on the free plan.</p>;
    actions = (
      <Link href={upgrade} className={ghostButton}>
        See Premium
      </Link>
    );
  }

  return (
    <section
      id="premium"
      aria-labelledby="premium-plan-heading"
      className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="premium-plan-heading" className="text-lg font-semibold">
          {premium.name || "Premium Career"}
        </h2>
        {pill && <span className={`${PILL} ${pill.tone}`}>{pill.label}</span>}
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">{body}</div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
    </section>
  );
}
