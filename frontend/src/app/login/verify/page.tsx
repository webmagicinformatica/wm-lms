"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AuthHeroPanel } from "@/components/auth/auth-hero-panel";
import { ShieldCheckIcon } from "@/components/ui/icons";
import { nextPathFromLocation } from "@/lib/next-path";

const ROLE_HOME: Record<string, string> = {
  ADMIN: "/admin",
  INSTRUCTOR: "/instructor",
  STUDENT: "/student",
};

/** Second step of sign-in (P6-07): 6-digit authenticator code or a backup
 * code. The challenge lives in an httpOnly cookie set by the first step. */
export default function VerifySignInPage() {
  const router = useRouter();
  const [useBackup, setUseBackup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const code = String(new FormData(event.currentTarget).get("code") ?? "").trim();
    if (!code) return;
    setPending(true);

    const response = await fetch("/api/auth/2fa/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.detail ?? "That code didn't work. Please try again.");
      setExpired(Boolean(data.expired));
      setPending(false);
      return;
    }

    try {
      const me = await (await fetch("/api/auth/me")).json();
      router.push(nextPathFromLocation() ?? ROLE_HOME[me.role] ?? "/");
      router.refresh();
    } catch {
      router.push("/");
    }
  }

  return (
    <main className="relative flex flex-1 justify-center overflow-hidden bg-gradient-to-br from-accent/15 via-background to-background">
      <div
        className="pointer-events-none absolute inset-0 text-border opacity-60"
        style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)", backgroundSize: "24px 24px" }}
      />
      <div className="relative mx-auto flex w-full max-w-7xl">
        <AuthHeroPanel
          title="One more step."
          subtitle="Your account is protected with two-step sign-in, so a stolen password alone can't get in."
        />

        <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-6 p-4 sm:p-10">
          <form
            onSubmit={handleSubmit}
            className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-surface p-6 sm:p-8"
          >
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-accent">
                <ShieldCheckIcon className="h-6 w-6" />
              </span>
              <h1 className="text-2xl font-bold text-foreground">Two-step sign-in</h1>
              <p className="text-sm text-muted">
                {useBackup
                  ? "Enter one of the backup codes you saved when you set this up. Each code works once."
                  : "Open your authenticator app and enter the 6-digit code for WebMagic Informatica."}
              </p>
            </div>

            <label className="flex flex-col gap-1.5 text-sm font-medium text-foreground">
              {useBackup ? "Backup code" : "6-digit code"}
              {useBackup ? (
                <input
                  key="backup"
                  name="code"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="xxxxx-xxxxx"
                  required
                  autoFocus
                  maxLength={20}
                  className="min-h-12 rounded-lg border border-border bg-background px-3 text-center font-mono text-lg tracking-widest text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
                />
              ) : (
                <input
                  key="totp"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9 ]{6,7}"
                  placeholder="123456"
                  required
                  autoFocus
                  maxLength={7}
                  className="min-h-12 rounded-lg border border-border bg-background px-3 text-center font-mono text-2xl tracking-[0.4em] text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
                />
              )}
            </label>

            {error && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {error}{" "}
                {expired && (
                  <Link href="/login" className="font-semibold underline">
                    Sign in again
                  </Link>
                )}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="min-h-11 rounded-md bg-accent px-3 py-2.5 font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {pending ? "Checking..." : "Verify and sign in"}
            </button>

            <button
              type="button"
              onClick={() => {
                setUseBackup((v) => !v);
                setError(null);
              }}
              className="text-sm font-medium text-accent hover:underline"
            >
              {useBackup ? "Use my authenticator app instead" : "Lost your phone? Use a backup code"}
            </button>

            <p className="text-center text-xs text-muted">
              No phone and no backup codes? Ask another admin to reset your two-step sign-in from Admin → Users. If there is no other admin, the site owner can reset it with the reset_two_factor admin script.{" "}
              <Link href="/login" className="font-medium text-accent hover:underline">
                Back to sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
