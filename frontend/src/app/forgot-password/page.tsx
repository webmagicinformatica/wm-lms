"use client";

import { useState } from "react";
import Link from "next/link";

import { AuthHeroPanel } from "@/components/auth/auth-hero-panel";
import { AuthTrustBadges } from "@/components/auth/auth-trust-badges";
import { AuthInput } from "@/components/auth/auth-input";
import { MailIcon } from "@/components/ui/icons";

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email");

    const response = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    setPending(false);

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.detail ?? "Something went wrong. Please try again.");
      return;
    }

    setSubmitted(true);
  }

  return (
    <main className="relative flex flex-1 justify-center overflow-hidden bg-gradient-to-br from-accent/15 via-background to-background">
      <div
        className="pointer-events-none absolute inset-0 text-border opacity-60"
        style={{ backgroundImage: "radial-gradient(currentColor 1px, transparent 1px)", backgroundSize: "24px 24px" }}
      />
      <div className="relative mx-auto flex w-full max-w-7xl">
        <AuthHeroPanel
          title="Forgot Your Password?"
          subtitle="No worries — enter your email and we'll send you a link to get back in."
        />

        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 sm:p-10">
          <div className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-surface p-8">
            {submitted ? (
              <div className="flex flex-col gap-4 text-center">
                <h1 className="text-2xl font-bold text-foreground">Check Your Email</h1>
                <p className="text-sm text-muted">
                  If an account exists for that email address, we&apos;ve sent a link to reset your
                  password. The link expires in 30 minutes.
                </p>
                <Link href="/login" className="text-sm font-medium text-accent hover:underline">
                  Back to Sign In
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div className="text-center">
                  <h1 className="text-2xl font-bold text-foreground">Reset Your Password</h1>
                  <p className="mt-1 text-sm text-muted">
                    Enter the email address on your account and we&apos;ll send you a reset link.
                  </p>
                </div>

                <AuthInput
                  name="email"
                  type="email"
                  label="Email Address"
                  placeholder="Enter your email"
                  icon={<MailIcon className="h-4 w-4" />}
                  required
                />

                {error && <p className="text-sm text-red-600">{error}</p>}

                <button
                  type="submit"
                  disabled={pending}
                  className="rounded-md bg-accent px-3 py-2.5 font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
                >
                  {pending ? "Sending..." : "Send Reset Link"}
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
