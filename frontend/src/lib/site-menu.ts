import type { MenuItem } from "@/lib/types";

/**
 * How the admin Site Menu (Admin > Website > Site Menu) maps onto the site
 * header since the P2-22 redesign. Admin data is never deleted; each item is
 * either shown in the top bar or moved to the footer:
 *
 * - **Learn** is generated from the catalog (the mega menu, lib/nav-catalog.ts).
 *   An admin dropdown whose links all point into the catalog (courses,
 *   learning paths, career tracks, certifications, mock tests) is replaced by
 *   it, as is any catalog link at the top level.
 * - **Jobs** and **Premium** are built in (Premium only for visitors and free
 *   learners). An admin item pointing at /jobs gives the Jobs link its label.
 * - **Top links**: every other admin item stays in the top bar, in the
 *   admin's order (Blog, Community...), up to MAX_TOP_LINKS, plus other
 *   admin dropdowns.
 * - **Moved to the footer**: Home (the logo goes home), company and pricing
 *   pages (About, Contact, Pricing...) and anything past MAX_TOP_LINKS. The
 *   footer lists them unless one of its own columns already links there.
 */

export const MAX_TOP_LINKS = 4;

/** One row in a Learn mega menu column. */
export type LearnLink = {
  label: string;
  href: string;
  /** Small trailing count ("12"), or a one-line description under the label. */
  count?: number;
  summary?: string | null;
  image?: string | null;
};

export type LearnColumn = {
  id: "courses" | "career-tracks" | "certifications" | "learning-paths";
  title: string;
  /** One line under the column title. */
  blurb: string;
  links: LearnLink[];
  /** Highlighted extra row (mock tests in the certifications column). */
  feature?: LearnLink;
  all: { label: string; href: string };
};

/** Panel at the end of the mega menu: upsell for visitors/free learners, tools for members. */
export type LearnPanel =
  | { kind: "upsell"; price: string | null; href: string }
  | { kind: "member" }
  | null;

export type LearnMenu = { columns: LearnColumn[]; panel: LearnPanel };

const CATALOG_PREFIXES = ["/courses", "/learning-paths", "/career-tracks", "/certifications", "/mock-tests"];
const FOOTER_PREFIXES = [
  "/about",
  "/contact",
  "/pricing",
  "/privacy-policy",
  "/terms-of-service",
  "/refund-policy",
  "/talk-to-advisor",
];
const BUILT_IN_PREFIXES = ["/premium"];

function pathOf(href: string | null): string | null {
  if (!href || !href.startsWith("/")) return null;
  return href.split(/[?#]/)[0] || "/";
}

function under(href: string | null, prefixes: string[]): boolean {
  const path = pathOf(href);
  return path !== null && prefixes.some((p) => path === p || path.startsWith(`${p}/`));
}

export function isCatalogHref(href: string | null): boolean {
  return under(href, CATALOG_PREFIXES);
}

export type SplitSiteMenu = {
  /** Plain links and non-catalog dropdowns shown in the top bar, admin order. */
  topLinks: MenuItem[];
  /** Label the admin gave the /jobs item, if any. */
  jobsLabel: string | null;
  /** Admin items that now live in the footer (flattened, without dropdowns). */
  moved: MenuItem[];
  /** True when an admin "Learn"-style dropdown was replaced by the mega menu. */
  learnReplaced: boolean;
};

export function splitSiteMenu(items: MenuItem[]): SplitSiteMenu {
  const topLinks: MenuItem[] = [];
  const moved: MenuItem[] = [];
  let jobsLabel: string | null = null;
  let learnReplaced = false;

  for (const item of items) {
    if (item.children.length > 0) {
      const catalogOnly = item.children.every((c) => isCatalogHref(c.href));
      if (catalogOnly || /^learn$/i.test(item.label.trim())) {
        learnReplaced = true;
        // Non-catalog links inside a Learn dropdown still need a home.
        moved.push(...item.children.filter((c) => !isCatalogHref(c.href)));
      } else {
        topLinks.push(item);
      }
      continue;
    }
    const path = pathOf(item.href);
    if (path === "/") continue;
    if (path === "/jobs") {
      jobsLabel = item.label;
      continue;
    }
    if (isCatalogHref(item.href)) {
      learnReplaced = true;
      continue;
    }
    if (under(item.href, BUILT_IN_PREFIXES)) continue;
    if (under(item.href, FOOTER_PREFIXES)) {
      moved.push(item);
      continue;
    }
    topLinks.push(item);
  }

  // Keep the bar to a fixed width: plain links past the cap go to the footer.
  let plain = 0;
  const kept = topLinks.filter((item) => {
    if (item.children.length > 0) return true;
    plain += 1;
    if (plain <= MAX_TOP_LINKS) return true;
    moved.push(item);
    return false;
  });

  return { topLinks: kept, jobsLabel, moved, learnReplaced };
}
