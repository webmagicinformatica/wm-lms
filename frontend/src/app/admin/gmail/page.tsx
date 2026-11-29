import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { GmailOAuthStatus } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { AdminPageTabs, INTEGRATIONS_TABS } from "@/components/admin/admin-page-tabs";
import { connectGmailAction, disconnectGmailAction, toggleActiveAction } from "./actions";

export default async function AdminGmailPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, success } = await searchParams;

  const [status, provider] = await Promise.all([
    apiFetch<GmailOAuthStatus>("/api/admin/gmail"),
    apiFetch<{ provider: "azure" | null; sender: string | null }>("/api/admin/mail/provider").catch(() => ({
      provider: null,
      sender: null,
    })),
  ]);

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={INTEGRATIONS_TABS} />

      <div>
        <h1 className="text-xl font-semibold">Gmail</h1>
        <p className="text-sm text-muted">
          Connect a real Gmail account via OAuth to send every app email through it, using the Gmail
          API — no app password to generate or store. When connected and active, this takes priority
          over the raw SMTP credentials at{" "}
          <Link href="/admin/mail/smtp" className="underline">
            Settings → Email & notifications → Email sending
          </Link>
          . Triggers, logs, and the send-test button all live there and work with either channel. If Azure
          Communication Services is set up (on the Email sending page or on the server), it takes priority over both.
        </p>
      </div>

      {/* Show what actually sends mail: with Azure set up (admin or server),
          a Gmail connection here is never used. */}
      {provider.provider === "azure" && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-foreground">
          <p className="flex items-center gap-2 text-base font-semibold">
            <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Email is sent by Azure Communication Services, not Gmail
          </p>
          <p className="mt-1 text-muted">
            All site email goes from <strong className="text-foreground">{provider.sender}</strong> via Azure. Any Gmail
            account connected below is not used while Azure is set up.
          </p>
        </div>
      )}

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}
      {success && (
        <div className="rounded border border-success/40 bg-success/10 p-3 text-sm text-success">
          {success}
        </div>
      )}

      <section className="flex max-w-3xl flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
        {!status.connected ? (
          <>
            <p className="text-sm text-muted">
              No Gmail account connected yet. Connecting requires an admin to authorize this app to
              send mail as a Google account (the <code className="rounded bg-background px-1">gmail.send</code>{" "}
              scope).
            </p>
            <form action={connectGmailAction}>
              <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                Connect Google Account
              </SubmitButton>
            </form>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1 text-sm">
              <span className="text-muted">Connected account</span>
              <span className="font-medium">{status.connected_email}</span>
            </div>

            <form action={toggleActiveAction} className="flex flex-col gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="is_active" defaultChecked={status.is_active} />
                Active — send app emails through this account
              </label>

              <label className="flex flex-col gap-1 text-sm">
                From name (optional)
                <input
                  type="text"
                  name="from_name"
                  defaultValue={status.from_name}
                  placeholder="e.g. WebMagic Informatica"
                  className="rounded-md border border-border bg-background px-3 py-2"
                />
                <span className="text-xs text-muted">
                  Display name shown to recipients. The from address is always{" "}
                  {status.connected_email || "the connected account"} — Gmail rejects any other address.
                </span>
              </label>

              <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                Save
              </SubmitButton>
            </form>

            <form action={disconnectGmailAction} className="border-t border-border pt-4">
              <SubmitButton className="self-start rounded-md border border-danger/40 px-3 py-2 text-sm text-danger hover:bg-danger/10">
                Disconnect
              </SubmitButton>
            </form>

            {status.updated_at && (
              <div className="border-t border-border pt-4 text-xs text-muted">
                Last updated {new Date(status.updated_at).toLocaleString()}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
