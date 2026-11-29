import { CloudIcon, YoutubeIcon } from "@/components/ui/icons";
import { HomepageSettings, instructorYoutubeHref } from "@/lib/homepage-settings";

/**
 * The brand instructor (P5-03): every course is taught by the
 * "WebMagic Informatica team", never a personal name or the "Admin" account.
 * Logo, bio and YouTube link come from Admin > Settings > Website & SEO >
 * Homepage.
 *
 * - `byline`: mark + name + "Instructor", for the course hero (on colour)
 * - `card`: the full profile with bio and YouTube link (course sidebar)
 * - `compact`: a short block for the lesson sidebar
 */
export function BrandMark({
  settings,
  size = "md",
  onColor = false,
}: {
  settings: HomepageSettings;
  size?: "sm" | "md";
  onColor?: boolean;
}) {
  const box = size === "sm" ? "h-8 w-8 rounded-lg" : "h-10 w-10 rounded-xl";
  if (settings.instructor_logo_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={settings.instructor_logo_url}
        alt=""
        className={`${box} shrink-0 bg-white object-contain p-1 ring-1 ring-border`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${box} flex shrink-0 items-center justify-center ${
        onColor ? "bg-white/20 text-white" : "bg-accent/10 text-accent"
      }`}
    >
      <CloudIcon className={size === "sm" ? "h-4 w-4" : "h-5 w-5"} />
    </span>
  );
}

function YoutubeLink({ settings, placement, className }: { settings: HomepageSettings; placement: string; className: string }) {
  const { href } = instructorYoutubeHref(settings, placement);
  return (
    <a href={href} target="_blank" rel="noopener" className={className}>
      <YoutubeIcon className="h-4 w-4 shrink-0" />
      <span>
        Free videos on YouTube<span className="sr-only"> (opens in a new tab)</span>
      </span>
    </a>
  );
}

export function InstructorCard({
  settings,
  variant,
  placement = "course",
}: {
  settings: HomepageSettings;
  variant: "byline" | "card" | "compact";
  /** /yt click placement (backend routes/youtube.py PLACEMENTS). */
  placement?: string;
}) {
  if (variant === "byline") {
    return (
      <div className="flex items-center gap-3">
        <BrandMark settings={settings} onColor />
        <div className="min-w-0">
          <p className="text-sm font-medium">{settings.instructor_name}</p>
          <p className="text-xs text-white/70">Instructor</p>
        </div>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <section aria-label="Your instructor" className="flex flex-col gap-2 px-4 py-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Your instructor</p>
        <div className="flex items-center gap-2.5">
          <BrandMark settings={settings} size="sm" />
          <p className="min-w-0 text-[13px] font-semibold leading-snug text-foreground">{settings.instructor_name}</p>
        </div>
        {settings.instructor_bio && <p className="text-xs leading-relaxed text-muted">{settings.instructor_bio}</p>}
        <YoutubeLink
          settings={settings}
          placement={placement}
          className="inline-flex min-h-9 w-fit items-center gap-1.5 text-xs font-semibold text-foreground hover:underline [&_svg]:text-[#FF0000]"
        />
      </section>
    );
  }

  return (
    <section aria-label="Your instructor" className="flex flex-col gap-3 border-t border-border pt-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Your instructor</p>
      <div className="flex items-center gap-3">
        <BrandMark settings={settings} />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{settings.instructor_name}</p>
          <p className="text-xs text-muted">Cloud · DevOps · AI</p>
        </div>
      </div>
      {settings.instructor_bio && <p className="text-sm leading-relaxed text-muted">{settings.instructor_bio}</p>}
      <YoutubeLink
        settings={settings}
        placement={placement}
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-background [&_svg]:text-[#FF0000]"
      />
    </section>
  );
}
