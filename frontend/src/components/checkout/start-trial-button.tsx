"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { startTrialAction } from "@/app/pricing/actions";

const DEFAULT_CLASSES =
  "bg-accent text-accent-foreground hover:bg-accent-hover";

export function StartTrialButton({
  isLoggedIn,
  disabled,
  colorClassName,
}: {
  isLoggedIn: boolean;
  disabled?: boolean;
  colorClassName?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }

    setPending(true);
    setError(null);
    try {
      await startTrialAction();
      router.push("/student/my-courses");
      router.refresh();
    } catch {
      setError("Something went wrong starting your trial. Please try again.");
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleClick}
        disabled={pending || disabled}
        className={`w-full rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${
          colorClassName ?? DEFAULT_CLASSES
        }`}
      >
        {pending ? "Starting..." : isLoggedIn ? "Start free trial" : "Log in to start trial"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
