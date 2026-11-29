import Link from "next/link";

import { apiFetch, apiFetchOrNullOn401 } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { Cart, SiteMenu, User } from "@/lib/types";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNav, SiteNav } from "@/components/site-nav";
import { SearchBox } from "@/components/search-box";
import { ProfileMenu } from "@/components/profile-menu";
import { CloudIcon, CartIcon, SparkleIcon } from "@/components/ui/icons";
import { getPremiumStatus, rupees, shouldUpsell } from "@/lib/premium-status";
import { getSiteFeatures, hiddenPathPrefixes, isHiddenHref } from "@/lib/site-features";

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
  const [rawMenu, features, premium] = await Promise.all([
    apiFetch<SiteMenu>("/api/public/site-menu"),
    getSiteFeatures(),
    !me || isStudent ? getPremiumStatus() : Promise.resolve(null),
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
  // "Go Premium" in the site menu: logged-out visitors, and learners without Premium.
  // Logged-out visitors get the "Go Premium" menu link; signed-in learners
  // already see the Free pill and the profile-menu upgrade, so the desktop
  // header doesn't overflow and there's one prompt, not two.
  const showGoPremium = !me && shouldUpsell(premium);
  const showGoPremiumMobile = (!me || isStudent) && shouldUpsell(premium);
  // Drop links into switched-off areas (Admin > Site features), and any
  // dropdown left with nothing in it.
  const hidden = hiddenPathPrefixes(features);
  const menu: SiteMenu = {
    items: rawMenu.items
      .filter((item) => !isHiddenHref(item.href, hidden))
      .map((item) => ({ ...item, children: item.children.filter((c) => !isHiddenHref(c.href, hidden)) }))
      .filter((item) => item.href || item.children.length > 0),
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

        <SiteNav items={menu.items} showGoPremium={showGoPremium} />

        <div className="flex items-center gap-1 sm:gap-1.5">
          <SearchBox />
          <Link
            href="/cart"
            aria-label="Cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-background hover:text-foreground"
          >
            <CartIcon className="h-4 w-4" />
            {cart && cart.item_count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">
                {cart.item_count}
              </span>
            )}
          </Link>
          {/* On phones the theme switch lives in the ☰ menu to keep the header on one line. */}
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          {me ? (
            <>
              {plan &&
                (plan.active ? (
                  <Link
                    href="/student/career"
                    aria-label="Premium plan: open Career and Jobs"
                    className="hidden items-center gap-1 whitespace-nowrap rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover sm:inline-flex"
                  >
                    <SparkleIcon className="h-3.5 w-3.5" />
                    Premium
                  </Link>
                ) : (
                  <Link
                    href="/premium?from=header-pill"
                    aria-label="Free plan: see Premium"
                    className="hidden whitespace-nowrap rounded-full border border-accent/60 px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-accent/10 sm:inline-flex"
                  >
                    Free
                  </Link>
                ))}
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
              <Link
                href="/signup"
                className="hidden whitespace-nowrap rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground sm:block transition-colors hover:bg-accent-hover"
              >
                Sign up
              </Link>
            </>
          )}
          <MobileNav items={menu.items} loggedIn={!!me} isStudent={isStudent} showGoPremium={showGoPremiumMobile} />
        </div>
      </div>
    </header>
  );
}
