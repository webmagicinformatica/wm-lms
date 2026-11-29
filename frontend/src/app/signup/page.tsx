"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { AuthHeroPanel } from "@/components/auth/auth-hero-panel";
import { AuthTrustBadges } from "@/components/auth/auth-trust-badges";
import { AuthInput } from "@/components/auth/auth-input";
import { PhoneNumberInput } from "@/components/auth/phone-number-input";
import { LockIcon, MailIcon, UserIcon } from "@/components/ui/icons";
import { loginHref, nextPathFromLocation } from "@/lib/next-path";

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const formData = new FormData(event.currentTarget);
    const payload = {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      phone_number: formData.get("phone_number"),
    };

    const registerResponse = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!registerResponse.ok) {
      const data = await registerResponse.json().catch(() => ({}));
      setError(data.detail ?? "Sign up failed");
      setPending(false);
      return;
    }

    router.push(nextPathFromLocation() ?? "/student");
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
          title="Start Your Learning Journey"
          subtitle="Join learners building real skills in Cloud, DevOps, and AI with hands-on courses and projects."
        />

        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 sm:p-10">
          <form
            onSubmit={handleSubmit}
            className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-surface p-8"
          >
            <div className="text-center">
              <h1 className="text-2xl font-bold text-foreground">Create Your Account</h1>
              <p className="mt-1 text-sm text-muted">Just a few details and you&apos;re in</p>
            </div>

            <GoogleSignInButton />

            <div className="flex items-center gap-3 text-xs font-medium text-muted">
              <div className="h-px flex-1 bg-border" />
              <span>OR</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <AuthInput
              name="name"
              type="text"
              label="Full Name"
              placeholder="Enter your full name"
              icon={<UserIcon className="h-4 w-4" />}
              required
            />
            <AuthInput
              name="email"
              type="email"
              label="Email Address"
              placeholder="Enter your email"
              icon={<MailIcon className="h-4 w-4" />}
              required
            />
            <PhoneNumberInput name="phone_number" label="Mobile Number" required />
            <AuthInput
              name="password"
              type="password"
              label="Password"
              placeholder="Create a password"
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
              {pending ? "Signing up..." : "Sign Up"}
            </button>

            <p className="text-center text-sm text-muted">
              Already have an account?{" "}
              <Link
                href="/login"
                onClick={(e) => {
                  // Keep "?next=" (e.g. a mock test readiness check) when switching to log in.
                  const next = nextPathFromLocation();
                  if (next) {
                    e.preventDefault();
                    router.push(loginHref(next));
                  }
                }}
                className="font-medium text-accent hover:underline"
              >
                Log In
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
