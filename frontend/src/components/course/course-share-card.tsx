import { CopyLinkButton } from "@/components/learning-path/copy-link-button";
import { courseShareText, WhatsAppShareButton } from "@/components/share/whatsapp-share";
import { getSiteUrl } from "@/lib/site-url";

/**
 * "Share this course" card (P5-07), placed low on the course page: WhatsApp
 * (most of our sharing happens there) and Copy link.
 */
export function CourseShareCard({
  slug,
  title,
  comingSoon = false,
  heading = "Know someone who'd like this course?",
  blurb = "Send it to a friend or your study group on WhatsApp.",
}: {
  slug: string;
  title: string;
  comingSoon?: boolean;
  heading?: string;
  blurb?: string;
}) {
  const url = `${getSiteUrl()}/courses/${slug}`;
  return (
    <section
      aria-label="Share this course"
      className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-6"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className="text-sm font-semibold text-foreground">{heading}</h2>
        <p className="text-sm text-muted">{blurb}</p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <WhatsAppShareButton text={courseShareText(title, comingSoon)} url={url} className="flex-1 sm:flex-none" />
        <CopyLinkButton
          url={url}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-[10px] border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-surface sm:flex-none"
        />
      </div>
    </section>
  );
}
