"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { nextPathFromLocation, verifyHref } from "@/lib/next-path";

const ROLE_HOME: Record<string, string> = {
  ADMIN: "/admin",
  INSTRUCTOR: "/instructor",
  STUDENT: "/student",
};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export function GoogleSignInButton() {
  const router = useRouter();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId || !buttonRef.current) return;
    const cancelled = false;

    function render() {
      if (cancelled || !buttonRef.current || !window.google) return;

      window.google.accounts.id.initialize({
        client_id: clientId!,
        callback: async (response) => {
          setError(null);
          try {
            const googleResponse = await fetch("/api/auth/google", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id_token: response.credential }),
            });

            if (!googleResponse.ok) {
              const data = await googleResponse.json().catch(() => ({}));
              setError(data.detail ?? "Google sign-in failed");
              return;
            }

            const result = await googleResponse.json().catch(() => ({}));
            if (result.mfa_required) {
              // Admins/instructors with two-step sign-in: code page next.
              router.push(verifyHref(nextPathFromLocation()));
              return;
            }

            const meResponse = await fetch("/api/auth/me");
            if (!meResponse.ok) throw new Error("Could not load account after sign-in");
            const me = await meResponse.json();
            router.push(nextPathFromLocation() ?? ROLE_HOME[me.role] ?? "/");
            router.refresh();
          } catch {
            setError("Signed in, but couldn't load your account. Please try again.");
          }
        },
      });

      window.google.accounts.id.renderButton(buttonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        width: buttonRef.current.offsetWidth || 320,
      });
    }

    // The GIS script tag can already be loaded (cached, or left over from a
    // prior client-side navigation) by the time this mounts, in which case
    // next/script's onLoad never fires again — so check for window.google
    // directly first, and only fall back to polling while the script is
    // still in flight.
    if (window.google) {
      render();
      return () => {
        cancelled = true;
      };
    }
    const interval = setInterval(() => {
      if (window.google) {
        clearInterval(interval);
        render();
      }
    }, 100);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [clientId, router]);

  if (!clientId) return null;

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      <div ref={buttonRef} className="flex w-full justify-center [&>div]:!w-full" />
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
