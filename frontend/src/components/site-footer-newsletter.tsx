"use client";

import { useState } from "react";

import { subscribeNewsletterAction } from "@/app/blog/actions";
import { SendIcon } from "@/components/ui/icons";

export function SiteFooterNewsletter({ title, description }: { title: string; description: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "pending" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("pending");
    try {
      await subscribeNewsletterAction(email);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-foreground">{title}</span>
        <span className="block h-0.5 w-6 bg-accent" />
      </div>
      <p className="text-sm text-muted">{description}</p>

      {status === "done" ? (
        <p className="text-sm font-medium text-emerald-600">You&apos;re subscribed. Thanks!</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-2">
          <div className="flex items-center gap-1 rounded-md border border-border bg-background pr-1">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none"
            />
            <button
              type="submit"
              disabled={status === "pending"}
              aria-label="Subscribe"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-accent text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
            >
              <SendIcon className="h-3.5 w-3.5" />
            </button>
          </div>
          {status === "error" && <p className="text-xs text-red-600">Something went wrong. Please try again.</p>}
        </form>
      )}
    </div>
  );
}
