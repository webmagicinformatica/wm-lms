import { youtubeHref } from "@/lib/youtube";

function YouTubeIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#FF0000" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8Z" />
      <path fill="#fff" d="m9.6 15.6 6.2-3.6-6.2-3.6v7.2Z" />
    </svg>
  );
}

/** "Subscribe on YouTube" invitation. `card` for the dashboard,
 * `inline` for one-line nudges (lesson completion, certificates). */
export function YouTubePrompt({
  from,
  variant = "inline",
  text = "Enjoying this? Get free weekly videos on Cloud, DevOps and AI.",
}: {
  from: string;
  variant?: "card" | "inline";
  text?: string;
}) {
  const link = (
    <a
      href={youtubeHref(from)}
      target="_blank"
      rel="noopener"
      className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#FF0000] px-3 text-sm font-semibold text-white hover:bg-[#d90000]"
    >
      <YouTubeIcon className="h-4 w-4 [&_path:first-child]:fill-white [&_path:last-child]:fill-[#FF0000]" />
      Subscribe
      <span className="sr-only"> on YouTube (opens in a new tab)</span>
    </a>
  );
  if (variant === "card") {
    return (
      <section aria-label="YouTube channel" className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <YouTubeIcon />
          <h2 className="text-base font-semibold text-foreground">Learn on YouTube too</h2>
        </div>
        <p className="text-sm text-muted">{text}</p>
        <div>{link}</div>
      </section>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <YouTubeIcon />
      <span className="text-muted">{text}</span>
      {link}
    </div>
  );
}
