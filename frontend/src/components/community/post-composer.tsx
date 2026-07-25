"use client";

import { useState } from "react";

import { SendIcon } from "@/components/ui/icons";

export function PostComposer({
  onSubmit,
  placeholder = "Start a discussion...",
  autoFocus,
  onCancel,
}: {
  onSubmit: (body: string) => Promise<void>;
  placeholder?: string;
  autoFocus?: boolean;
  onCancel?: () => void;
}) {
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!body.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(body.trim());
      setBody("");
    } catch {
      setError("Couldn't post. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        rows={2}
        autoFocus={autoFocus}
        className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent/60 focus:ring-2 focus:ring-accent/25"
      />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting || !body.trim()}
          className="inline-flex items-center gap-1.5 self-start rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-accent-foreground shadow-sm transition-all hover:bg-accent-hover hover:shadow disabled:opacity-50 disabled:shadow-none"
        >
          <SendIcon className="h-3 w-3" />
          {submitting ? "Posting..." : "Post"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs text-muted transition-colors hover:text-foreground"
          >
            Cancel
          </button>
        )}
        {error && <span className="text-xs text-red-600">{error}</span>}
      </div>
    </div>
  );
}
