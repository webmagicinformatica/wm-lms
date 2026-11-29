import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { SETTINGS_HUB, type SettingsHubCard, type SettingsHubLink } from "@/components/admin/admin-settings-hub";
import {
  ChevronRightIcon,
  GlobeIcon,
  GoogleIcon,
  LayersIcon,
  MailIcon,
  ShieldCheckIcon,
  SparkleIcon,
} from "@/components/ui/icons";
import { apiFetch } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import type { AdminNavBadges } from "@/lib/types";

export const metadata: Metadata = { title: "Settings" };

const CARD_ICONS: Record<SettingsHubCard["id"], (props: { className?: string }) => React.ReactNode> = {
  site: LayersIcon,
  ai: SparkleIcon,
  website: GlobeIcon,
  messaging: MailIcon,
  integrations: GoogleIcon,
  system: ShieldCheckIcon,
};

async function getBadges(): Promise<AdminNavBadges | null> {
  try {
    return await apiFetch<AdminNavBadges>("/api/admin/dashboard/badges");
  } catch {
    return null;
  }
}

/** "Last backup failed" / "3 errors in 24h" next to a link, or null when all is well. */
function attention(link: SettingsHubLink, badges: AdminNavBadges | null): string | null {
  if (!link.badge || !badges) return null;
  const value = badges[link.badge];
  if (!value) return null;
  if (link.badge === "backup_failed") return "Last backup failed";
  if (link.badge === "errors_24h") return `${value} error${value === 1 ? "" : "s"} in 24h`;
  return String(value);
}

/** The one home of every admin setting, grouped by what it controls (see admin-settings-hub.ts). */
export default async function AdminSettingsPage() {
  await requireRole("ADMIN");
  const badges = await getBadges();

  return (
    <AdminPage
      title="Settings"
      description={
        <>
          Every setting has one home here.
          <span className="hidden sm:inline">
            {" "}Tip: press <kbd className="rounded border border-border px-1 font-sans text-xs">Ctrl K</kbd>{" "}
            (<kbd className="rounded border border-border px-1 font-sans text-xs">⌘K</kbd> on Mac) to jump to any admin page by name.
          </span>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {SETTINGS_HUB.map((card) => {
          const Icon = CARD_ICONS[card.id] ?? LayersIcon;
          const headingId = `settings-card-${card.id}`;
          return (
            <section
              key={card.id}
              aria-labelledby={headingId}
              className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 id={headingId} className="font-semibold text-foreground">
                    {card.title}
                  </h2>
                  <p className="text-sm text-muted">{card.note}</p>
                </div>
              </div>
              <ul className="-mx-2 flex flex-col">
                {card.links.map((link) => {
                  const flag = attention(link, badges);
                  return (
                    <li key={link.href} className="border-t border-border first:border-t-0">
                      <Link
                        href={link.href}
                        className="group flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-sm font-medium text-foreground group-hover:text-accent">{link.label}</span>
                            {flag && (
                              <span className="rounded-full bg-danger/10 px-2 py-px text-[11px] font-semibold text-danger">
                                {flag}
                              </span>
                            )}
                          </span>
                          <span className="block text-xs text-muted">{link.text}</span>
                        </span>
                        <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted group-hover:text-accent" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </AdminPage>
  );
}
