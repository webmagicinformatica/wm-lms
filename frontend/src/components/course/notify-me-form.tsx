"use client";

import { useActionState, useState } from "react";

import { joinWaitlistAction, WaitlistState } from "@/app/courses/[slug]/waitlist-actions";
import { enablePushFromGesture, pushSupported } from "@/lib/push-client";
import { courseShareText, WhatsAppShareButton } from "@/components/share/whatsapp-share";

const inputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent";

type PushOutcome = "pending" | "subscribed" | "denied" | "unsupported" | "failed";

/**
 * "Notify me" sign-up for a coming-soon course. Logged-in visitors join in
 * one click with their account details; others give name, email and phone.
 *
 * One press signs them up three ways: the course's launch list (email when
 * it goes live), our email updates (newsletter), and, if the browser
 * supports it and they allow it, push notifications. The permission prompt
 * is requested in the submit handler itself, because browsers only show it
 * in response to a click.
 */
export function NotifyMeForm({
  slug,
  loggedIn,
  title,
  shareUrl,
}: {
  slug: string;
  loggedIn: boolean;
  title?: string;
  /** Absolute course URL on the canonical site (getSiteUrl()), as the other share buttons use. */
  shareUrl: string;
}) {
  const [state, formAction, pending] = useActionState<WaitlistState, FormData>(
    joinWaitlistAction.bind(null, slug),
    { status: "idle" },
  );
  const [push, setPush] = useState<PushOutcome | null>(null);

  function onSubmit() {
    if (!pushSupported()) {
      setPush("unsupported");
      return;
    }
    setPush("pending");
    void enablePushFromGesture().then(setPush);
  }

  if (state.status === "joined" || state.status === "already") {
    return (
      <div className="flex flex-col gap-2">
        <p className="rounded-md bg-emerald-500/10 px-3 py-2.5 text-center text-sm font-medium text-emerald-600">
          {state.status === "joined"
            ? "You're on the list! Check your inbox for a confirmation."
            : "You're already on the list for this course."}
        </p>
        <ul className="flex flex-col gap-1 text-xs text-muted">
          <li>✓ We&apos;ll email you the moment it launches</li>
          <li>✓ You&apos;ll get our updates on new free courses</li>
          {push === "subscribed" && <li>✓ Browser notifications are on</li>}
          {push === "pending" && <li>… Allow notifications in your browser to get an alert at launch</li>}
          {(push === "denied" || push === "failed") && (
            <li>Notifications are off in this browser, so we&apos;ll keep you posted by email.</li>
          )}
        </ul>
        <div className="mt-1 flex flex-col gap-2 border-t border-border pt-3">
          <p className="text-xs font-medium text-foreground">Learning with friends? Let them know too.</p>
          <WhatsAppShareButton
            size="sm"
            text={courseShareText(title ?? "This course", true)}
            url={shareUrl}
            className="w-full"
          />
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-2">
      {!loggedIn && (
        <>
          <input name="name" required placeholder="Your name" autoComplete="name" className={inputClass} />
          <input name="email" type="email" required placeholder="Email" autoComplete="email" className={inputClass} />
          <input name="phone" type="tel" placeholder="Phone (optional)" autoComplete="tel" className={inputClass} />
        </>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
      >
        {pending ? "Saving..." : "Notify me when it launches"}
      </button>
      <p className="text-xs text-muted">
        We&apos;ll email you at launch and ask to send a browser notification too. Unsubscribe anytime.
      </p>
      {state.status === "error" && <p className="text-sm text-red-600">{state.message}</p>}
    </form>
  );
}
