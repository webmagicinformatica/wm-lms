"use client";

import { useActionState } from "react";

import { registerForEventAction, RegisterFormState } from "@/app/events/[id]/actions";
import { PhoneNumberInput } from "@/components/auth/phone-number-input";
import { SubmitButton } from "@/components/ui/submit-button";

const initialState: RegisterFormState = { success: false, error: null };

export function RegisterForm({ eventId }: { eventId: string }) {
  const [state, formAction] = useActionState(
    registerForEventAction.bind(null, eventId),
    initialState,
  );

  if (state.success) {
    return (
      <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-400">
        You&apos;re registered! We&apos;ll send details to your email.
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
      <h2 className="font-medium text-foreground">Register for this event</h2>
      <input
        name="name"
        placeholder="Your name"
        required
        className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted"
      />
      <input
        name="email"
        type="email"
        placeholder="Your email"
        required
        className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted"
      />
      <PhoneNumberInput name="phone" label={null} required />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <SubmitButton className="w-full rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover">
        Register
      </SubmitButton>
    </form>
  );
}
