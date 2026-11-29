import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { SmtpSettings } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldGroup } from "@/components/ui/field-group";
import { SmtpProviderFields } from "@/components/admin/smtp-provider-fields";
import { updateSmtpSettingsAction, updateNotifyEmailAction, testSmtpAction } from "./actions";
import { AdminPageTabs, MAIL_TABS } from "@/components/admin/admin-page-tabs";
import { AcsSettingsCard, type AcsSettings } from "@/components/admin/acs-settings-card";

type MailProvider = {
  provider: "azure" | "unknown" | null;
  sender: string | null;
  source?: "admin" | "server" | null;
  reply_to: string | null;
};

export default async function AdminSmtpSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, success } = await searchParams;

  const [settings, provider, acs] = await Promise.all([
    apiFetch<SmtpSettings>("/api/admin/mail/smtp"),
    apiFetch<MailProvider>("/api/admin/mail/provider").catch(
      // A failed check is "unknown", not "no Azure": falling back to the full
      // SMTP layout here would claim the old SMTP row is live when it may not be.
      (): MailProvider => ({ provider: "unknown", sender: null, reply_to: null }),
    ),
    apiFetch<AcsSettings>("/api/admin/mail/acs").catch(() => null),
  ]);

  const usingAzure = provider.provider === "azure";
  const unknown = provider.provider === "unknown" || acs === null;
  const replyTo = provider.reply_to;

  const smtpForm = (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
      <form action={updateSmtpSettingsAction} className="flex flex-col gap-6">
        <FieldGroup title="Server">
          <SmtpProviderFields settings={settings} />
        </FieldGroup>

        <FieldGroup title="Authentication">
          <label className="flex flex-col gap-1 text-sm">
            Username
            <input
              name="username"
              defaultValue={settings.username}
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Password {settings.has_password && <span className="text-xs text-muted">(currently set — leave blank to keep it)</span>}
            <input
              name="password"
              type="password"
              placeholder={settings.has_password ? "••••••••" : ""}
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
        </FieldGroup>

        <FieldGroup title="Sender identity">
          <label className="flex flex-col gap-1 text-sm">
            From name
            <input
              name="from_name"
              defaultValue={settings.from_name}
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            From email
            <input
              name="from_email"
              type="email"
              defaultValue={settings.from_email}
              required
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          {!usingAzure && (
          <label className="flex flex-col gap-1 text-sm">
            Notify email (optional)
            <input
              name="notify_email"
              type="email"
              defaultValue={settings.notify_email}
              placeholder={settings.from_email || "defaults to from email"}
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
            <span className="text-xs text-muted">
              Reply-to for all site emails, and where internal notifications (e.g. contact form submissions) go.
            </span>
          </label>
          )}
        </FieldGroup>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_active" defaultChecked={settings.is_active} />
          Active — send trigger emails using these settings
        </label>

        <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Save
        </SubmitButton>
      </form>

      <div className="border-t border-border pt-4 text-xs text-muted">
        Last updated {new Date(settings.updated_at).toLocaleString()}
      </div>
    </section>
  );

  return (
    <main className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-8">
      <AdminPageTabs tabs={MAIL_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Email sending</h1>
        <p className="text-sm text-muted">
          How the site sends every email (trigger emails, receipts, reminders, the daily report). Azure
          Communication Services is used whenever it is set up (here, or on the server); otherwise a Gmail account
          connected under{" "}
          <Link href="/admin/gmail" className="underline">
            Integrations → Gmail
          </Link>
          , and otherwise the SMTP server below.
        </p>
      </div>

      {acs && (
        <AcsSettingsCard settings={acs} replyTo={replyTo}>
          {usingAzure && (
            <form action={updateNotifyEmailAction} className="flex flex-wrap items-end gap-3 border-t border-border pt-4">
              <label className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
                Notify email
                <input
                  name="notify_email"
                  type="email"
                  defaultValue={settings.notify_email}
                  placeholder={replyTo || "you@example.com"}
                  className="rounded-md border border-border bg-surface px-3 py-2"
                />
                <span className="text-xs text-muted">
                  Reply-to for all site emails, and where internal notifications go. Leave blank to use the
                  from email of the backup settings.
                </span>
              </label>
              <SubmitButton className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                Save
              </SubmitButton>
            </form>
          )}
        </AcsSettingsCard>
      )}

      {unknown ? (
        <div className="rounded border border-warning/40 bg-warning/10 p-3 text-sm text-foreground">
          Couldn&rsquo;t check which sending channel is active; Azure may be in use. Reload the page to try
          again. The SMTP settings below are a backup and may not be what is sending mail.
        </div>
      ) : (
        !usingAzure && (
          <p className="text-sm text-muted">
            Works with Gmail, SendGrid, and AWS SES via their SMTP relay endpoints, or any custom SMTP server. If a
            Gmail account is connected and active, that connection takes priority over these settings.
          </p>
        )
      )}

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}
      {success && (
        <div className="rounded border border-success/40 bg-success/10 p-3 text-sm text-success">
          {success}
        </div>
      )}

      {usingAzure || unknown ? (
        <details className="rounded-lg border border-border bg-surface shadow-sm">
          <summary className="cursor-pointer p-4 text-sm font-medium">
            Backup SMTP settings{" "}
            <span className="font-normal text-muted">
              {usingAzure ? "(not used while Azure is on)" : "(may not be in use)"}
            </span>
          </summary>
          <div className="border-t border-border p-4">
            <p className="mb-4 text-sm text-muted">
              {usingAzure
                ? "Kept only as a fallback if Azure is ever switched off. Notify email (the reply-to) is set in the Azure card above."
                : "Used only when neither Azure nor a connected Gmail account is configured."}
            </p>
            {smtpForm}
          </div>
        </details>
      ) : (
        smtpForm
      )}

      <section className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Send a test email</h2>
        <p className="text-sm text-muted">
          {usingAzure
            ? "Sends a test message through Azure Communication Services, exactly like site emails go out."
            : unknown
            ? "Sends a test message through whichever channel is active, exactly like site emails go out."
            : "Uses whatever is currently saved above, even if “Active” is off — save your settings first, then test them here before turning triggers on."}
        </p>
        <form action={testSmtpAction} className="flex items-end gap-3">
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Send to
            <input
              name="to_email"
              type="email"
              required
              placeholder="you@example.com"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <SubmitButton className="rounded-md border border-border px-3 py-2 text-sm hover:bg-background">
            Send test email
          </SubmitButton>
        </form>
      </section>
    </main>
  );
}
