"use client";

import { useActionState } from "react";

import { joinWaitlistAction, WaitlistState } from "@/app/courses/[slug]/waitlist-actions";

const inputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent";

/**
 * "Notify me" sign-up for a coming-soon course. Logged-in visitors join in
 * one click with their account details; others give name, email and phone.
 */
export function NotifyMeForm({ slug, loggedIn }: { slug: string; loggedIn: boolean }) {
  const [state, formAction, pending] = useActionState<WaitlistState, FormData>(
    joinWaitlistAction.bind(null, slug),
    { status: "idle" },
  );

  if (state.status === "joined" || state.status === "already") {
    return (
      <p className="rounded-md bg-emerald-500/10 px-3 py-2.5 text-center text-sm font-medium text-emerald-600">
        {state.status === "joined"
          ? "You're on the list. We'll let you know when this course launches."
          : "You're already on the list for this course."}
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-2">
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
      {state.status === "error" && <p className="text-sm text-red-600">{state.message}</p>}
    </form>
  );
}
