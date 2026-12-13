import Link from "next/link";

import { apiFetch, apiFetchOrNullOn401 } from "@/lib/api-client";
import { publicFetch } from "@/lib/public-fetch";
import { getOptionalSession } from "@/lib/dal";
import { Cart, SiteMenu, User } from "@/lib/types";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNav, SiteNav } from "@/components/site-nav";
import { SearchBox } from "@/components/search-box";
import { ProfileMenu } from "@/components/profile-menu";
import { CloudIcon, CartIcon } from "@/components/ui/icons";
import { getPremiumStatus, rupees, shouldUpsell } from "@/lib/premium-status";
import { getSiteFeatures, hiddenPathPrefixes } from "@/lib/site-features";
import { getNavCatalog, learnColumns } from "@/lib/nav-catalog";
import { LearnMenu, splitSiteMenu, visibleMenuItems } from "@/lib/site-menu";

const ROLE_HOME: Record<string, string> = {
  ADMIN: "/admin",
  INSTRUCTOR: "/instructor",
  STUDENT: "/student",
};

export async function SiteHeader() {
  const session = await getOptionalSession();
  const me = session ? await apiFetchOrNullOn401<User>("/api/auth/me") : null;
  const cart =
    me && (me.role === "STUDENT" || me.role === "ADMIN") ? await apiFetch<Cart>("/api/cart") : null;
  // Premium status only matters to learners and logged-out visitors; admins
  // and instructors never see plan pills or upgrade links.
  const isStudent = me?.role === "STUDENT";
  const [rawMenu, features, premium, catalog] = await Promise.all([
    publicFetch<SiteMenu>("/api/public/site-menu"),
    getSiteFeatures(),
    !me || isStudent ? getPremiumStatus() : Promise.resolve(null),
    getNavCatalog(),
  ]);
  const plan =
    isStudent && premium?.enabled
      ? {
          enabled: true,
          active: premium.active,
          activeUntil: premium.active_until,
          price: `${rupees(premium.monthly_price)} / 30 days`,
        }
      : null;
  // Upgrade prompts in the menu only when Premium is on and the visitor is
  // logged out or a learner without it; members get their career tools
  // instead; admins and instructors get neither.
  // P6-22 / P6-26: store closed -> no Jobs or Pricing links (admins still see them).
  const storeOpen = features.courses_visible || me?.role === "ADMIN";
  const upsell = storeOpen && (!me || isStudent) && shouldUpsell(premium);
  const member = isStudent && Boolean(premium?.enabled && premium.active);
  // Drop links into switched-off areas (Admin > Site features).
  const items = visibleMenuItems(rawMenu.items, hiddenPathPrefixes(features));
  // The admin Site Menu supplies the top links; Learn is generated from the
  // catalog (mapping documented in lib/site-menu.ts).
  const { topLinks, jobsLabel, moved } = splitSiteMenu(items);
  const learn: LearnMenu = {
    // P6-22: no Learn menu while courses are hidden from the site.
    columns: features.courses_visible ? learnColumns(catalog, { premiumEnabled: features.premium_enabled }) : [],
    panel: upsell
      ? {
          kind: "upsell",
          price: premium ? `${rupees(premium.monthly_price)} / 30 days` : null,
          href: "/premium?from=nav-mega",
        }
      : member
        ? { kind: "member" }
        : null,
  };
  // /jobs needs an account; visitors go to the public page that explains the
  // Premium jobs feed (free learners are redirected there by /jobs itself).
  const jobsHref = storeOpen ? (me ? "/jobs" : "/jobs/locked") : null;
  // "Pricing" is a plain menu item for everyone while Premium is sold (owner, 13 Dec:
  // renamed from "Premium", no highlight; Mock tests left the menu).
  const pricingHref = storeOpen && features.premium_enabled && me?.role !== "INSTRUCTOR" ? "/premium?from=nav" : null;
  const nav = {
    learn,
    topLinks,
    jobsLabel: jobsLabel ?? "Jobs",
    jobsHref,
    pricingHref,
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-foreground">
          <CloudIcon className="h-8 w-8 text-accent" />
          <span className="flex flex-col leading-none">
            <span className="text-lg font-bold tracking-tight">WebMagic</span>
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted">
              Informatica
            </span>
          </span>
        </Link>

        <SiteNav {...nav} />

        <div className="flex items-center gap-1 sm:gap-1.5">
          <SearchBox />
          {/* P5-04: nothing paid is sold through the cart any more (Premium
              has its own checkout), so the icon only appears while a cart
              still holds something, letting that learner finish or empty it. */}
          {cart && cart.item_count > 0 && (
            <Link
              href="/cart"
              aria-label={`Cart, ${cart.item_count} item${cart.item_count === 1 ? "" : "s"}`}
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-background hover:text-foreground"
            >
              <CartIcon className="h-4 w-4" />
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">
                {cart.item_count}
              </span>
            </Link>
          )}
          {/* On phones the theme switch lives in the ☰ menu to keep the header on one line. */}
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          {me ? (
            <>
              {isStudent && (
                <Link
                  href="/student/my-courses"
                  className="hidden whitespace-nowrap rounded-md border border-accent/50 px-3 py-1.5 text-sm font-semibold text-accent transition-colors hover:bg-accent/10 sm:block"
                >
                  My Learning
                </Link>
              )}
              <ProfileMenu
                name={me.name}
                dashboardHref={ROLE_HOME[me.role] ?? "/courses"}
                isStudent={isStudent}
                plan={plan}
                securityHref={
                  me.role === "ADMIN" ? "/admin/security" : me.role === "INSTRUCTOR" ? "/instructor/security" : undefined
                }
              />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden whitespace-nowrap rounded-md px-3 py-2 text-sm text-muted transition-colors hover:text-foreground sm:block"
              >
                Log in
              </Link>
              {features.signups_enabled && (
                <Link
                  href="/signup"
                  className="hidden whitespace-nowrap rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground sm:block transition-colors hover:bg-accent-hover"
                >
                  Sign up
                </Link>
              )}
            </>
          )}
          <MobileNav {...nav} moved={moved} loggedIn={!!me} isStudent={isStudent} signupsOpen={features.signups_enabled} />
        </div>
      </div>
    </header>
  );
}
