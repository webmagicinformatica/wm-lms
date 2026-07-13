"use client";

import { useState } from "react";

import { subscribeNewsletterAction } from "@/app/blog/actions";
import { MailIcon } from "@/components/ui/icons";

export function NewsletterBox() {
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
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent">
        <MailIcon className="h-4 w-4" />
      </span>
      <h2 className="text-sm font-semibold text-foreground">Stay updated</h2>
      <p className="text-xs text-muted">Get the best cloud &amp; DevOps insights delivered to your inbox.</p>

      {status === "done" ? (
        <p className="text-xs font-medium text-emerald-600">You&apos;re subscribed. Thanks!</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-2">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={status === "pending"}
            className="rounded-md bg-accent px-3 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {status === "pending" ? "Subscribing..." : "Subscribe to Newsletter"}
          </button>
          {status === "error" && (
            <p className="text-xs text-red-600">Something went wrong. Please try again.</p>
          )}
        </form>
      )}
    </div>
  );
}
