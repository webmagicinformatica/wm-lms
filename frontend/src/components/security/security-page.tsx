import { apiFetch } from "@/lib/api-client";
import { AdminPage } from "@/components/admin/admin-page";
import { TwoFactorPanel, type TwoFactorStatus } from "@/components/security/two-factor-panel";

type Device = { label: string; first_seen_at: string; last_seen_at: string };

function when(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

/** Profile → Security for admins (/admin/security) and instructors
 * (/instructor/security): two-step sign-in and recent sign-in devices. */
export async function SecurityPage() {
  const [status, devices] = await Promise.all([
    apiFetch<TwoFactorStatus>("/api/auth/2fa"),
    apiFetch<Device[]>("/api/auth/devices").catch(() => [] as Device[]),
  ]);

  return (
    <AdminPage
      width="form"
      title="Security"
      description="Protect your staff account: two-step sign-in, and the browsers that have signed in to it."
    >
      <TwoFactorPanel status={status} />

      <section aria-labelledby="devices-heading" className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div>
          <h2 id="devices-heading" className="text-lg font-semibold text-foreground">
            Signed-in browsers
          </h2>
          <p className="text-sm text-muted">
            When your account signs in from a browser that isn&apos;t listed here, we email you straight away.
          </p>
        </div>
        {devices.length === 0 ? (
          <p className="rounded-xl bg-background p-4 text-sm text-muted">
            Browsers appear here from your next sign-in.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {devices.map((d) => (
              <li key={`${d.first_seen_at}-${d.label}`} className="flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span className="font-medium text-foreground">{d.label || "Unknown browser"}</span>
                <span className="text-xs text-muted">
                  Last sign-in {when(d.last_seen_at)} · first seen {when(d.first_seen_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted">
          Don&apos;t recognise one? Change your password from Forgot password on the sign-in page, and make sure
          two-step sign-in is on.
        </p>
      </section>
    </AdminPage>
  );
}
