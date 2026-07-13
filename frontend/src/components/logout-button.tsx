"use client";

import { useRouter } from "next/navigation";

const DEFAULT_CLASS = "rounded-md border border-border px-3 py-2 text-sm text-foreground hover:bg-surface";

export function LogoutButton({ className = DEFAULT_CLASS }: { className?: string }) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <button onClick={handleLogout} className={className}>
      Log out
    </button>
  );
}
