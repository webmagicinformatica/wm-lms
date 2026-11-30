"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { AuthHeroPanel } from "@/components/auth/auth-hero-panel";
import { AuthTrustBadges } from "@/components/auth/auth-trust-badges";
import { AuthInput } from "@/components/auth/auth-input";
import { LockIcon, MailIcon } from "@/components/ui/icons";
import { nextPathFromLocation, verifyHref } from "@/lib/next-path";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email");
    const password = formData.get("password");

    const loginResponse = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!loginResponse.ok) {
      const data = await loginResponse.json().catch(() => ({}));
      setError(data.detail ?? "Login failed");
      setPending(false);
      return;
    }

    const result = await loginResponse.json().catch(() => ({}));
    if (result.mfa_required) {
      // Two-step sign-in: the code page finishes signing in.
      router.push(verifyHref(nextPathFromLocation()));
      return;
    }

    try {
      const meResponse = await fetch("/api/auth/me");
      if (!meResponse.ok) throw new Error("Could not load account after sign-in");
      const me = await meResponse.json();
      const roleHome: Record<string, string> = {
        ADMIN: "/admin",
        INSTRUCTOR: "/instructor",
        STUDENT: "/student",
      };
      router.push(nextPathFromLocation() ?? roleHome[me.role] ?? "/login");
      router.refresh();
    } catch {
      setError("Signed in, but couldn't load your account. Please try again.");
    } finally {
      setPending(false);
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
          title="Learn. Build. Advance Your Career."
          subtitle="Sign in to pick up where you left off — courses, hands-on labs, and certificates."
        />

        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 sm:p-10">
          <form
            onSubmit={handleSubmit}
            className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-surface p-8"
          >
            <div className="text-center">
              <h1 className="text-2xl font-bold text-foreground">Welcome Back!</h1>
              <p className="mt-1 text-sm text-muted">Sign in to continue your learning journey</p>
            </div>

            <GoogleSignInButton />

            <div className="flex items-center gap-3 text-xs font-medium text-muted">
              <div className="h-px flex-1 bg-border" />
              <span>OR</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <AuthInput
              name="email"
              type="email"
              label="Email Address"
              placeholder="Enter your email"
              icon={<MailIcon className="h-4 w-4" />}
              required
            />
            <AuthInput
              name="password"
              type="password"
              label="Password"
              placeholder="Enter your password"
              icon={<LockIcon className="h-4 w-4" />}
              required
            />
            <Link
              href="/forgot-password"
              className="-mt-3 self-end text-sm font-medium text-accent hover:underline"
            >
              Forgot password?
            </Link>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-accent px-3 py-2.5 font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              {pending ? "Signing in..." : "Sign In"}
            </button>

            <p className="text-center text-sm text-muted">
              Don&apos;t have an account?{" "}
              <Link href="/signup" className="font-medium text-accent hover:underline">
                Sign Up
              </Link>
            </p>
          </form>

          <div className="w-full max-w-md">
            <AuthTrustBadges />
          </div>
        </div>
      </div>
    </main>
  );
}
