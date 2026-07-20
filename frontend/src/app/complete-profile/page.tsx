import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireRole } from "@/lib/dal";
import { apiFetch, ApiError } from "@/lib/api-client";
import { User } from "@/lib/types";
import { PhoneNumberInput } from "@/components/auth/phone-number-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { completeProfileAction } from "@/app/complete-profile/actions";

// Login-walled onboarding step -- no SEO value.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

function safeNext(next: string | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default async function CompleteProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const session = await requireRole("ADMIN", "INSTRUCTOR", "STUDENT");
  const { next, error } = await searchParams;
  const target = safeNext(next);

  if (session.role !== "STUDENT") {
    redirect(target);
  }

  // Belt-and-suspenders: proxy.ts already re-derives has_phone from the DB
  // (via a token refresh) before ever routing a request here, so this
  // should be unreachable in practice. Kept as a cheap defensive check —
  // Server Components can't rewrite cookies themselves (only Server
  // Actions/Route Handlers can), so this can only redirect, not self-heal;
  // proxy.ts is where that actually happens.
  // requireRole only verifies the access_token cookie locally, so a 401
  // here means the token no longer resolves to a real user (deleted
  // account, or a database restore reassigned ids) rather than the
  // has_phone claim being stale -- treat it as an invalid session.
  let me: User;
  try {
    me = await apiFetch<User>("/api/auth/me");
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirect("/login");
    }
    throw err;
  }
  if (me.phone_number) {
    redirect(target);
  }

  const boundAction = completeProfileAction.bind(null, target);

  return (
    <main className="flex flex-1 items-center justify-center bg-gradient-to-br from-accent/15 via-background to-background p-6">
      <form
        action={boundAction}
        className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-border bg-surface p-8"
      >
        <div>
          <h1 className="text-lg font-semibold text-foreground">Add your mobile number</h1>
          <p className="mt-1 text-sm text-muted">
            We need a mobile number on file before you can browse courses and other content.
          </p>
        </div>
        <PhoneNumberInput name="phone_number" required />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50">
          Continue
        </SubmitButton>
      </form>
    </main>
  );
}
