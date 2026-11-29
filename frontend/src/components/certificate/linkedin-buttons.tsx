import { LinkedinIcon, ShareIcon } from "@/components/ui/icons";
import { addToProfileUrl, sharePostUrl, type ShareableCertificate } from "@/lib/linkedin";

/** "Add to LinkedIn profile" + "Share on LinkedIn" for one certificate.
 * `origin` is the site's public URL (getSiteUrl() on the server,
 * window.location.origin in client components). */
export function LinkedInButtons({
  origin,
  certificate,
  size = "md",
}: {
  origin: string;
  certificate: ShareableCertificate;
  size?: "sm" | "md";
}) {
  const h = size === "sm" ? "min-h-9 px-3 text-xs" : "min-h-11 px-4 text-sm";
  const base = `inline-flex ${h} items-center gap-1.5 rounded-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={addToProfileUrl(origin, certificate)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${base} bg-[#0a66c2] text-white hover:bg-[#004182]`}
      >
        <LinkedinIcon className="h-4 w-4" />
        Add to LinkedIn profile
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <a
        href={sharePostUrl(origin, certificate)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${base} border border-[#0a66c2]/50 text-[#0a66c2] hover:bg-[#0a66c2]/10 dark:text-[#70b5f9]`}
      >
        <ShareIcon className="h-4 w-4" />
        Share on LinkedIn
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}

export const SHARE_NUDGE = "Share your certificate and inspire someone to start.";
