"use client";

import { useState, useSyncExternalStore } from "react";

import { LinkedinIcon, XSocialIcon, ExternalLinkIcon } from "@/components/ui/icons";

const iconButtonClass =
  "flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted transition-colors hover:border-accent hover:text-accent";

const noSubscribe = () => () => {};

export function ShareButtons({ path, title }: { path: string; title: string }) {
  const [copied, setCopied] = useState(false);
  // Relative path is a valid fallback for SSR/first paint; the real origin
  // is added once hydrated so Twitter/LinkedIn get an absolute URL.
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");
  const shareUrl = `${origin}${path}`;

  async function copyLink() {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex items-center gap-2">
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on X"
        className={iconButtonClass}
      >
        <XSocialIcon className="h-3.5 w-3.5" />
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on LinkedIn"
        className={iconButtonClass}
      >
        <LinkedinIcon className="h-3.5 w-3.5" />
      </a>
      <button
        type="button"
        onClick={copyLink}
        aria-label="Copy link"
        className={iconButtonClass}
        title={copied ? "Copied!" : "Copy link"}
      >
        <ExternalLinkIcon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
