import { apiFetch } from "@/lib/api-client";
import type { AdminNavBadges } from "@/lib/types";
import { AdminCommandPalette } from "@/components/admin/admin-command-palette";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { DashboardShell } from "@/components/dashboard-shell";
import { ToastProvider } from "@/components/ui/toast";
import { getSiteFeatures } from "@/lib/site-features";
import { TwoFactorBanner } from "@/components/admin/two-factor-banner";

/** True when this admin hasn't turned on two-step sign-in (P6-07). */
async function needsTwoFactor(): Promise<boolean> {
  try {
    const status = await apiFetch<{ enabled: boolean }>("/api/auth/2fa");
    return !status.enabled;
  } catch {
    return false;
  }
}

async function getNavBadges(): Promise<AdminNavBadges | null> {
  try {
    return await apiFetch<AdminNavBadges>("/api/admin/dashboard/badges");
  } catch {
    // Badges are a nicety -- never take the whole admin console down for them.
    return null;
  }
}

/**
 * Chrome for every admin-facing page (app/admin and, for admins, the
 * instructor course tools): grouped sidebar with attention badges, a top
 * bar holding the command palette (Cmd/Ctrl+K), and the toast region that
 * admin actions report into. Callers must already have checked the ADMIN role.
 */
export async function AdminShell({ children }: { children: React.ReactNode }) {
  const [badges, features, showTwoFactorBanner] = await Promise.all([
    getNavBadges(),
    getSiteFeatures(),
    needsTwoFactor(),
  ]);

  return (
    <ToastProvider>
      <DashboardShell label="Admin menu" sidebar={<AdminSidebar badges={badges} liveTraining={features.live_training_enabled} />}>
        <div className="z-20 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface px-4 sm:px-8 lg:sticky lg:top-0">
          <AdminCommandPalette liveTraining={features.live_training_enabled} />
        </div>
        {showTwoFactorBanner && <TwoFactorBanner />}
        {children}
      </DashboardShell>
    </ToastProvider>
  );
}
