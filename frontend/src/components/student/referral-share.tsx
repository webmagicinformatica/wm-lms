"use client";

import { useState } from "react";

import { LinkedinIcon } from "@/components/ui/icons";

const MESSAGE = "I'm learning Cloud, DevOps and AI free on WebMagic Informatica: hands-on labs, quizzes and certificates. Join me:";

export function ReferralShare({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  const text = `${MESSAGE} ${link}`;
  const btn = "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          readOnly
          value={link}
          aria-label="Your referral link"
          onFocus={(e) => e.currentTarget.select()}
          className="min-h-11 flex-1 rounded-lg border border-border bg-background px-3 font-mono text-sm text-foreground"
        />
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              /* the input stays selectable */
            }
          }}
          className={`${btn} justify-center bg-accent text-accent-foreground hover:bg-accent-hover`}
        >
          {copied ? "Copied!" : "Copy link"}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btn} bg-[#25d366] text-white hover:bg-[#1ebe5b]`}
        >
          Share on WhatsApp
        </a>
        <a
          href={`https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btn} bg-[#0a66c2] text-white hover:bg-[#004182]`}
        >
          <LinkedinIcon className="h-4 w-4" />
          Share on LinkedIn
        </a>
      </div>
    </div>
  );
}
