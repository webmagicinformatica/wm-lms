"use client";

import { useState } from "react";

export function PostComposer({
  onSubmit,
  placeholder = "Start a discussion...",
  autoFocus,
  onCancel,
  requireTitle = false,
}: {
  onSubmit: (input: { body: string; title?: string; tag_names?: string[] }) => Promise<void>;
  placeholder?: string;
  autoFocus?: boolean;
  onCancel?: () => void;
  requireTitle?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = body.trim() && (!requireTitle || title.trim());

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        body: body.trim(),
        title: requireTitle ? title.trim() : undefined,
        tag_names: requireTitle
          ? tagsInput
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
          : undefined,
      });
      setTitle("");
      setTagsInput("");
      setBody("");
    } catch {
      setError("Couldn't post. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {requireTitle && (
        <>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Give your discussion a title..."
            className="rounded-md border border-border bg-background px-2.5 py-1.5 text-sm font-medium text-foreground placeholder:font-normal placeholder:text-muted focus:border-accent/50 focus:outline-none"
          />
          <input
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="Add tags, comma separated (e.g. aws, kubernetes)"
            className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted focus:border-accent/50 focus:outline-none"
          />
        </>
      )}
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        rows={2}
        autoFocus={autoFocus}
        className="rounded-md border border-border bg-background px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted focus:border-accent/50 focus:outline-none"
      />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting || !canSubmit}
          className="self-start rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
        >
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
