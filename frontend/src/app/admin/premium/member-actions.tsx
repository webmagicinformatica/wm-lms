"use client";

import Link from "next/link";
import { useId, useRef } from "react";

import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { SubmitButton } from "@/components/ui/submit-button";
import { cancelAutopayAction, cancelPremiumAction, extendPremiumAction } from "./actions";
import { formatDay as day, summaryItems, type PremiumMember } from "./premium-shared";

const BUTTON =
  "inline-flex min-h-10 w-full items-center justify-center whitespace-nowrap rounded-md border border-border px-3 text-sm font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50";

/** "Manage" opens a small modal with the member's actions: extend by 30 days
 * or 1 year (renew if the pass has ended), edit the end date or note, cancel.
 * A native <dialog>: focus-trapped, Escape closes, never clipped by the
 * table's scroll box. */
export function MemberActions({ m, returnTo }: { m: PremiumMember; returnTo: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const live = m.status === "active" || m.status === "expiring";
  const openEnded = live && m.ends === null;
  const answers = summaryItems(m.summary);
  const hidden = (
    <>
      <input type="hidden" name="return_to" value={returnTo} />
      <input type="hidden" name="who" value={m.email} />
    </>
  );

  let state: string;
  if (!live) state = m.status === "cancelled" ? "This pass was cancelled." : `This pass ended${m.ends ? ` on ${day(m.ends)}` : ""}.`;
  else if (m.ends === null) state = "Premium with no end date.";
  else state = `Premium until ${day(m.ends)} (${m.days_left === 1 ? "1 day" : `${m.days_left} days`} left).`;
  const mandate = m.autopay === "active" || m.autopay === "pending" || m.autopay === "halted";
  if (m.autopay === "active") state += m.next_charge_at ? ` Auto-pay on: next charge ${day(m.next_charge_at)}.` : " Auto-pay on.";
  else if (m.autopay === "pending" || m.autopay === "halted") state += " Auto-pay: the last payment failed.";
  else if (m.autopay) state += " Auto-pay is off.";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-haspopup="dialog"
        aria-label={`Manage Premium for ${m.email}`}
        className="inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-md border border-border px-3 text-xs font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Manage
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-desc`}
        onClose={() => triggerRef.current?.focus()}
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close(); // backdrop click
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-border bg-surface p-0 text-left text-foreground shadow-2xl backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-4 p-5">
          <div>
            <h2 id={`${id}-title`} className="text-base font-semibold">
              {m.name}
            </h2>
            <p className="break-all text-xs text-muted">{m.email}</p>
            <p id={`${id}-desc`} className="mt-2 text-sm text-muted">
              {state}
            </p>
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 rounded-md bg-background px-3 py-2.5 text-sm">
            <dt className="text-muted">Phone</dt>
            <dd className="min-w-0 break-words">
              {m.phone ? (
                <a href={`tel:${m.phone}`} className="hover:text-accent hover:underline">
                  {m.phone}
                </a>
              ) : (
                <span className="text-muted">Not given</span>
              )}
            </dd>
            <dt className="text-muted">CV</dt>
            <dd>{m.has_cv ? "Has a CV" : <span className="text-muted">No CV yet</span>}</dd>
            {answers.length === 0 && (
              <>
                <dt className="text-muted">Onboarding</dt>
                <dd className="text-muted">No answers yet</dd>
              </>
            )}
          </dl>

          {answers.length > 0 && (
            <details className="group rounded-md border border-border">
              <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                Onboarding answers
                <span aria-hidden className="text-muted transition-transform group-open:rotate-180">
                  ▾
                </span>
              </summary>
              <dl className="flex max-h-56 flex-col gap-2 overflow-y-auto border-t border-border px-3 py-2.5 text-sm">
                {answers.map((a, i) => (
                  <div key={i}>
                    <dt className="text-xs text-muted">{a.label}</dt>
                    <dd className="break-words">{a.value}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}

          {!openEnded && (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-muted">
                {live ? "Add time (from the current end date)" : "Renew from today"}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <form action={extendPremiumAction.bind(null, m.user_id, 30)}>
                  {hidden}
                  <SubmitButton className={BUTTON} pendingLabel="Saving...">
                    +30 days
                  </SubmitButton>
                </form>
                <form action={extendPremiumAction.bind(null, m.user_id, 365)}>
                  {hidden}
                  <SubmitButton className={BUTTON} pendingLabel="Saving...">
                    +1 year
                  </SubmitButton>
                </form>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <Link href={`/admin/subscriptions/${m.subscription_id}/edit`} className={BUTTON}>
              Set end date or note
            </Link>
            {mandate && (
              <form action={cancelAutopayAction.bind(null, m.subscription_id)}>
                {hidden}
                <ConfirmSubmitButton
                  className={`${BUTTON} border-danger/40 text-danger hover:bg-danger/10`}
                  title="Cancel this member's auto-pay?"
                  message={
                    <>
                      Razorpay takes no more payments from {m.name}. They keep Premium until the date already paid for
                      {m.ends ? ` (${day(m.ends)})` : ""}, and get an email that auto-pay is off.
                    </>
                  }
                  confirmLabel="Cancel auto-pay"
                  pendingLabel="Cancelling..."
                >
                  Cancel auto-pay
                </ConfirmSubmitButton>
              </form>
            )}
            {live && (
              <form action={cancelPremiumAction.bind(null, m.subscription_id)}>
                {hidden}
                <ConfirmSubmitButton
                  className={`${BUTTON} border-danger/40 text-danger hover:bg-danger/10`}
                  title="Cancel this Premium pass?"
                  message={
                    <>
                      {m.name} loses Premium straight away{m.ends ? `, instead of on ${day(m.ends)}` : ""}. No money is refunded
                      here: refund in Razorpay if needed.
                    </>
                  }
                  confirmLabel="Cancel pass"
                  pendingLabel="Cancelling..."
                >
                  Cancel pass
                </ConfirmSubmitButton>
              </form>
            )}
          </div>
        </div>
        <div className="flex justify-end border-t border-border px-5 py-3">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-10 rounded-md px-4 text-sm font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-accent"
          >
            Close
          </button>
        </div>
      </dialog>
    </>
  );
}
