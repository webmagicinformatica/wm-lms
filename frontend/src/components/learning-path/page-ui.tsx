import { LearningPathCourseCatalogItem, Tool } from "@/lib/types";
import {
  PROVIDER_TILE,
  Provider,
  certProvider,
  courseProvider,
  providerLabel,
} from "@/components/learning-path/path-helpers";

/**
 * Presentational pieces shared by the public learning path and certification
 * pages (mockups LearningPath.dc.html / Certification.dc.html).
 */


export const BTN =
  "inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold transition-colors whitespace-nowrap";
export const BTN_PRIMARY = `${BTN} bg-accent text-accent-foreground hover:bg-accent-hover`;
export const BTN_GHOST = `${BTN} border border-border bg-transparent text-foreground hover:border-slate-400 dark:hover:border-[#3a4766]`;
export const CARD = "rounded-[14px] border border-border bg-surface";
export const EYEBROW = "text-xs font-semibold uppercase tracking-[0.08em] text-amber-700 dark:text-accent";
export const SECTION = "flex scroll-mt-32 flex-col";

export function Svg({ children, className = "h-4 w-4", fill = "none" }: { children: React.ReactNode; className?: string; fill?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill={fill} stroke={fill === "none" ? "currentColor" : undefined} strokeWidth={2} aria-hidden="true" className={className}>
      {children}
    </svg>
  );
}
export const BookIcon = () => (
  <Svg className="h-4 w-4 text-accent">
    <path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2ZM22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8Z" />
  </Svg>
);
export const MedalIcon = () => (
  <Svg className="h-4 w-4 text-accent">
    <circle cx="12" cy="9" r="6" />
    <path d="m9 14-2 8 5-3 5 3-2-8" />
  </Svg>
);
export const ClockIcon = () => (
  <Svg className="h-4 w-4 text-accent">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Svg>
);
export const PlayIcon = () => (
  <Svg className="h-4 w-4" fill="currentColor">
    <path d="M7 4v16l13-8Z" />
  </Svg>
);
export function CheckIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true" className={className}>
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}

export function ProviderTile({ provider, label, className }: { provider: Provider; label: string; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-bold ${PROVIDER_TILE[provider]} ${className}`}
    >
      {label}
    </span>
  );
}

export function CertLogo({ cert, className }: { cert: Tool; className: string }) {
  const provider = certProvider(cert);
  return <ProviderTile provider={provider} label={providerLabel(provider, cert.name)} className={className} />;
}

export function CourseCover({ course, size }: { course: LearningPathCourseCatalogItem; size: "step" | "row" | "compact" }) {
  const box =
    size === "step" ? "h-16 w-24 text-[15px]" : size === "row" ? "h-14 w-[88px] text-[15px]" : "h-14 w-14 text-[13px]";
  if (course.thumbnail_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={course.thumbnail_url} alt="" className={`${box} shrink-0 rounded-[10px] object-cover`} />
    );
  }
  const provider = courseProvider(course);
  return (
    <ProviderTile
      provider={provider}
      label={providerLabel(provider, `${course.title} ${course.category?.name ?? ""}`)}
      className={`${box} rounded-[10px]`}
    />
  );
}
