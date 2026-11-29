/**
 * "Share on WhatsApp" (P5-07): a plain wa.me link that opens WhatsApp (app
 * on phones, WhatsApp Web on desktop) with the message filled in. No
 * WhatsApp script or tracking pixel is loaded; the shared link carries
 * utm_source=whatsapp so visits from shares show up in analytics.
 *
 * Works in Server and Client Components (no state).
 */

export function WhatsAppIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.66-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.01c0-5.2 4.23-9.43 9.44-9.43 2.52 0 4.89.99 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.24 9.43-9.44 9.43m8.03-17.46A11.27 11.27 0 0 0 12.05.7C5.8.7.7 5.79.7 12.05c0 2 .52 3.95 1.52 5.67L.6 23.6l6.02-1.58a11.33 11.33 0 0 0 5.43 1.38h.01c6.25 0 11.35-5.09 11.35-11.35 0-3.03-1.18-5.88-3.33-8.02" />
    </svg>
  );
}

/** The message that goes before the link in a course share. */
export function courseShareText(title: string, comingSoon = false): string {
  return comingSoon
    ? `"${title}" is coming soon on WebMagic Informatica. Get notified when it launches:`
    : `Check out "${title}" on WebMagic Informatica: a self-paced course with hands-on labs and a certificate.`;
}

/** Adds utm_source=whatsapp&utm_medium=share to an absolute URL. */
export function withShareUtm(url: string): string {
  try {
    const u = new URL(url);
    u.searchParams.set("utm_source", "whatsapp");
    u.searchParams.set("utm_medium", "share");
    return u.toString();
  } catch {
    return url;
  }
}

/** wa.me link with `text` followed by the (UTM-tagged) `url`. */
export function whatsAppShareHref(text: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text} ${withShareUtm(url)}`)}`;
}

export function WhatsAppShareButton({
  text,
  url,
  label = "Share on WhatsApp",
  size = "md",
  className = "",
}: {
  /** The message before the link, e.g. the course title and one line. */
  text: string;
  /** Absolute URL of the page being shared. */
  url: string;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const sizing = size === "sm" ? "min-h-9 px-3 text-[13px]" : "min-h-11 px-4 text-sm";
  return (
    <a
      href={whatsAppShareHref(text, url)}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] bg-[#25d366] font-semibold text-[#06301a] transition-colors hover:bg-[#1ebe5b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25d366] ${sizing} ${className}`}
    >
      <WhatsAppIcon className={size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]"} />
      {label}
    </a>
  );
}
