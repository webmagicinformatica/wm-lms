"use client";

import { useState } from "react";

/** Copies `url` (an absolute link built from the site URL on the server). */
export function CopyLinkButton({ url, className }: { url: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (insecure context / permissions): leave the label as is.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={
        className ??
        "inline-flex min-h-[34px] shrink-0 items-center rounded-[10px] bg-accent px-3 text-[13px] font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
      }
    >
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}
