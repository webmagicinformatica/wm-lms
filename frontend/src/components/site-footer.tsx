import Link from "next/link";

import { publicFetch } from "@/lib/public-fetch";
import { FooterSettings, SiteMenu } from "@/lib/types";
import { splitSiteMenu, visibleMenuItems } from "@/lib/site-menu";
import { HIGHLIGHT_STAT_ICON_MAP, SOCIAL_ICON_MAP } from "@/lib/footer-icons";
import { ChevronDownIcon, CloudIcon } from "@/components/ui/icons";
import { getSiteFeatures, hiddenPathPrefixes, isHiddenHref } from "@/lib/site-features";
import { getNavCatalog, type NavCatalog } from "@/lib/nav-catalog";
import { fillTrustTokens, getHomepageSettings, hasRating } from "@/lib/homepage-settings";

function HighlightIcon({ iconKey, className }: { iconKey: string | null; className: string }) {
  const Icon = iconKey ? HIGHLIGHT_STAT_ICON_MAP[iconKey] : undefined;
  return Icon ? <Icon className={className} /> : null;
}

// Self-paced mode (live training off): the admin-set highlights talk about
// instructor-led training, so show these instead, and drop stats about live
// sessions.
const ONLINE_HIGHLIGHTS = [
  { icon_key: "graduation-cap", label: "Self-paced video courses" },
  { icon_key: "code", label: "Hands-on labs and projects" },
  { icon_key: "shield-check", label: "Certificate on completion" },
];
const LIVE_ONLY = /\b(instructor|live|sessions?|batch(es)?|mentors?|workshops?|bootcamps?)\b/i;

/**
 * P5-04, no dead links. Top-level routes that exist in src/app. A stored
 * footer link to a site page ("/...") whose first segment isn't here is a
 * 404 (the old seeded /tutorials, /guides, /cheat-sheets, /ebooks,
 * /tools-templates, /faq, /instructors, /testimonials, /partner links), so
 * it's dropped. Keep this in step when a new top-level page is added.
 * External links (https://, mailto:, tel:) are never filtered here.
 */
const KNOWN_ROUTES = new Set([
  "",
  "about",
  "blog",
  "career-tracks",
  "cart",
  "certificates",
  "certifications",
  "classrooms",
  "community",
  "contact",
  "courses",
  "events",
  "jobs",
  "learning-paths",
  "login",
  "mock-tests",
  "practice",
  "premium",
  "pricing",
  "privacy-policy",
  "r",
  "refund-policy",
  "signup",
  "student",
  "talk-to-advisor",
  "terms-of-service",
  "yt",
]);

export function isKnownSiteHref(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return true;
  const first = href.slice(1).split(/[/?#]/)[0];
  return KNOWN_ROUTES.has(first);
}

type CategoryCount = { id: string; name: string; slug: string; course_count: number };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

/**
 * P5-04, only show what exists. A footer link into the course catalog that
 * names a topic ("Cloud", "Kubernetes", or ?category_id=...) is kept only
 * when that category has published courses, and then opens the catalog
 * filtered to it; a topic with no category or no courses is dropped.
 * "All courses" style links (label matching no topic) stay. Learning paths
 * and certifications links are dropped while there are none to show.
 * Returns the (possibly rewritten) href, or null to hide the link.
 */
function catalogLinkHref(
  link: { label: string; href: string },
  categories: CategoryCount[] | null,
  catalog: NavCatalog | null,
): string | null {
  const [path, query = ""] = link.href.split("?");
  if (path === "/learning-paths" && catalog && catalog.learning_path_count + catalog.career_track_count === 0) return null;
  if (path === "/certifications" && catalog && catalog.certifications.length === 0 && catalog.mock_test_count === 0) {
    return null;
  }
  if (path !== "/courses" || !categories) return link.href;
  const byId = new URLSearchParams(query).get("category_id");
  if (byId) {
    const cat = categories.find((c) => c.id === byId);
    return cat && cat.course_count > 0 ? link.href : null;
  }
  const label = norm(link.label);
  if (/^(all)?courses?$|^allcourses|^browse/.test(label)) return link.href;
  const cat = categories.find((c) => norm(c.name) === label || norm(c.slug) === label);
  if (!cat || cat.course_count === 0) return null;
  return `/courses?category_id=${cat.id}`;
}

export async function SiteFooter() {
  const [rawFooter, features, menu, categories, catalog, trust] = await Promise.all([
    publicFetch<FooterSettings>("/api/public/site-footer"),
    getSiteFeatures(),
    publicFetch<SiteMenu>("/api/public/site-menu").catch(() => ({ items: [] }) as SiteMenu),
    publicFetch<CategoryCount[]>("/api/public/category-course-counts").catch(() => null),
    getNavCatalog(),
    getHomepageSettings(),
  ]);
  // Drop links into switched-off areas (Admin > Site features).
  const hidden = hiddenPathPrefixes(features);
  const footer: FooterSettings = {
    ...rawFooter,
    columns: rawFooter.columns
      .map((column) => ({
        ...column,
        links: column.links.flatMap((link) => {
          if (isHiddenHref(link.href, hidden) || !isKnownSiteHref(link.href)) return [];
          if (!features.live_training_enabled && LIVE_ONLY.test(link.label)) return [];
          const href = catalogLinkHref(link, categories, catalog);
          return href ? [{ ...link, href }] : [];
        }),
      }))
      .filter((column) => column.links.length > 0),
    legal_links: rawFooter.legal_links.filter((link) => !isHiddenHref(link.href, hidden) && isKnownSiteHref(link.href)),
    highlights: features.live_training_enabled ? rawFooter.highlights : ONLINE_HIGHLIGHTS,
    // {learners} / {rating} come from Admin > Website & SEO > Homepage (P5-01),
    // so the footer always matches the homepage; the rating stat goes when
    // the rating line is switched off.
    stats: rawFooter.stats
      .filter((stat) => features.live_training_enabled || !LIVE_ONLY.test(stat.label))
      .filter((stat) => hasRating(trust) || !stat.value.includes("{rating}"))
      .map((stat) => ({ ...stat, value: fillTrustTokens(stat.value, trust) })),
  };

  // Admin Site Menu items that no longer sit in the header's top bar (About,
  // Contact, Pricing...; see lib/site-menu.ts) are listed in the bottom bar,
  // unless a footer link already goes to the same page.
  const pathOf = (href: string) => href.split(/[?#]/)[0];
  const footerPaths = new Set(
    [...footer.columns.flatMap((c) => c.links), ...footer.legal_links].map((l) => pathOf(l.href)),
  );
  // Split the same visible items as the header, so hidden links never take a top-bar slot.
  const movedLinks = splitSiteMenu(visibleMenuItems(menu.items, hidden))
    .moved.flatMap((item) => (item.href ? [{ label: item.label, href: item.href }] : []))
    .filter((link) => !footerPaths.has(pathOf(link.href)));
  const bottomLinks = [...movedLinks, ...footer.legal_links];

  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto w-full max-w-7xl px-6 py-8 lg:py-12">
        <div className="grid grid-cols-1 gap-y-6 lg:grid-cols-6 lg:gap-x-6 lg:gap-y-10">
          <div className="flex flex-col gap-3 lg:col-span-2 lg:gap-4">
            <Link href="/" className="flex items-center gap-2 text-foreground">
              <CloudIcon className="h-8 w-8 text-accent" />
              <span className="flex flex-col leading-none">
                <span className="text-lg font-bold tracking-tight">WebMagic</span>
                <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted">
                  Informatica
                </span>
              </span>
            </Link>
            {footer.tagline && <p className="max-w-xs text-sm text-muted">{footer.tagline}</p>}

            {/* Phones: highlights and stats are dropped to keep the footer short
                (the homepage shows the same trust signals); link columns collapse. */}
            {footer.highlights.length > 0 && (
              <div className="hidden flex-col gap-3 pt-2 lg:flex">
                {footer.highlights.map((highlight, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                      <HighlightIcon iconKey={highlight.icon_key} className="h-4 w-4" />
                    </span>
                    <span className="text-sm font-medium text-foreground">{highlight.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Phones: one tappable row per column. */}
          <div className="flex flex-col divide-y divide-border border-y border-border lg:hidden">
            {footer.columns.map((column) => (
              <details key={column.id} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-xs font-semibold uppercase tracking-wider text-foreground [&::-webkit-details-marker]:hidden">
                  {column.title}
                  <ChevronDownIcon className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
                </summary>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 pb-4">
                  {column.links.map((link) => (
                    <Link key={link.id} href={link.href} className="text-sm text-muted hover:text-foreground">
                      {link.label}
                    </Link>
                  ))}
                </div>
              </details>
            ))}
          </div>

          {footer.columns.map((column) => (
            <div key={column.id} className="hidden flex-col gap-3 lg:flex">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  {column.title}
                </span>
                <span className="block h-0.5 w-6 bg-accent" />
              </div>
              <div className="flex flex-col gap-2">
                {column.links.map((link) => (
                  <Link
                    key={link.id}
                    href={link.href}
                    className="text-sm text-muted transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {footer.stats.length > 0 && (
          <div className="mt-10 hidden gap-6 rounded-2xl border border-border bg-background p-6 sm:flex sm:flex-wrap sm:justify-around">
            {footer.stats.map((stat, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                  <HighlightIcon iconKey={stat.icon_key} className="h-5 w-5" />
                </span>
                <div className="flex flex-col leading-tight">
                  <span className="text-xs text-muted">{stat.label}</span>
                  <span className="text-sm font-semibold text-foreground">{stat.value}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-2.5 px-6 py-4 text-center text-xs text-muted sm:flex-row sm:justify-between sm:py-5 sm:text-left">
          <span>
            &copy; {new Date().getFullYear()} {footer.copyright_text}
          </span>

          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            {bottomLinks.map((link, i) => (
              <span key={link.href} className="flex items-center gap-2">
                {i > 0 && <span className="text-border">|</span>}
                <Link href={link.href} className="transition-colors hover:text-foreground">
                  {link.label}
                </Link>
              </span>
            ))}
          </div>

          {footer.social_links.length > 0 && (
            <div className="flex items-center gap-3">
              {footer.social_links.map((social) => {
                const Icon = SOCIAL_ICON_MAP[social.platform];
                if (!Icon) return null;
                return (
                  <a
                    key={social.platform}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.platform}
                    className="text-muted transition-colors hover:text-foreground"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
