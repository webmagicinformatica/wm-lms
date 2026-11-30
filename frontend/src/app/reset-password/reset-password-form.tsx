"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { AuthHeroPanel } from "@/components/auth/auth-hero-panel";
import { AuthTrustBadges } from "@/components/auth/auth-trust-badges";
import { AuthInput } from "@/components/auth/auth-input";
import { LockIcon } from "@/components/ui/icons";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData(event.currentTarget);
    const password = formData.get("password");
    const confirmPassword = formData.get("confirm_password");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setPending(true);

    const response = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.detail ?? "This reset link is invalid or has expired.");
      setPending(false);
      return;
    }

    const result = await response.json().catch(() => ({}));
    // Two-step sign-in still asks for a code after a reset.
    router.push(result.mfa_required ? "/login/verify" : "/student");
    router.refresh();
  }

  return (
    <main className="relative flex flex-1 justify-center overflow-hidden bg-gradient-to-br from-accent/15 via-background to-background">
      <div
        className="pointer-events-none absolute inset-0 text-border opacity-60"
        style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)", backgroundSize: "24px 24px" }}
      />
      <div className="relative mx-auto flex w-full max-w-7xl">
        <AuthHeroPanel
          title="Set a New Password"
          subtitle="Choose a strong new password to get back into your account."
        />

        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 sm:p-10">
          <div className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-surface p-8">
            {!token ? (
              <div className="flex flex-col gap-4 text-center">
                <h1 className="text-2xl font-bold text-foreground">Invalid Link</h1>
                <p className="text-sm text-muted">
                  This password reset link is missing or malformed. Please request a new one.
                </p>
                <Link href="/forgot-password" className="text-sm font-medium text-accent hover:underline">
                  Request a new link
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="text-center">
                  <h1 className="text-2xl font-bold text-foreground">Set a New Password</h1>
                  <p className="mt-1 text-sm text-muted">Enter and confirm your new password below</p>
                </div>

                <AuthInput
                  name="password"
                  type="password"
                  label="New Password"
                  placeholder="Enter a new password"
                  icon={<LockIcon className="h-4 w-4" />}
                  required
                  minLength={8}
                />
                <AuthInput
                  name="confirm_password"
                  type="password"
                  label="Confirm New Password"
                  placeholder="Re-enter your new password"
                  icon={<LockIcon className="h-4 w-4" />}
                  required
                  minLength={8}
                />

                {error && <p className="text-sm text-red-600">{error}</p>}

                <button
                  type="submit"
                  disabled={pending}
                  className="rounded-md bg-accent px-3 py-2.5 font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
                >
                  {pending ? "Resetting..." : "Reset Password"}
                </button>

                <p className="text-center text-sm text-muted">
                  Remembered your password?{" "}
                  <Link href="/login" className="font-medium text-accent hover:underline">
                    Sign In
                  </Link>
                </p>
              </form>
            )}
          </div>

          <div className="w-full max-w-md">
            <AuthTrustBadges />
          </div>
        </div>
      </div>
    </main>
  );
}
