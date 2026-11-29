import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { SmtpSettings } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldGroup } from "@/components/ui/field-group";
import { SmtpProviderFields } from "@/components/admin/smtp-provider-fields";
import { updateSmtpSettingsAction, testSmtpAction } from "./actions";
import { AdminPageTabs, MAIL_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminSmtpSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, success } = await searchParams;

  const [settings, provider] = await Promise.all([
    apiFetch<SmtpSettings>("/api/admin/mail/smtp"),
    apiFetch<{ provider: "azure" | null; sender: string | null }>("/api/admin/mail/provider").catch(() => ({
      provider: null,
      sender: null,
    })),
  ]);

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={MAIL_TABS} />
      <div>
        <h1 className="text-xl font-semibold">{provider.provider === "azure" ? "Email sending" : "Email (SMTP)"}</h1>
        <p className="text-sm text-muted">
          {provider.provider === "azure"
            ? "How the site sends every email. Azure is set up on the server, so it is used for all mail; the SMTP and Gmail settings are only a backup."
            : null}
          {provider.provider === "azure" ? null : <>
          Configure the outbound mail server used for every email the app sends. Works with Gmail,
          SendGrid, and AWS SES via their SMTP relay endpoints, or any custom SMTP server. If a Gmail
          account is connected and active under{" "}
          <Link href="/admin/gmail" className="underline">
            Integrations → Gmail
          </Link>
          , that OAuth connection takes priority over these settings.
          </>}
        </p>
      </div>

      {provider.provider === "azure" && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-foreground">
          <p className="flex items-center gap-2 text-base font-semibold">
            <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Active: Azure Communication Services
          </p>
          <p className="mt-1 text-muted">
            Every email the site sends goes from <strong className="text-foreground">{provider.sender}</strong> via
            Azure, which takes priority over the SMTP settings below and the Gmail connection. Replies go to your
            notification address. Use “Send test email” below to check it.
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

      {/* With Azure configured on the server, these SMTP settings are a backup
          only (they are not used), so they start folded away. */}
      {provider.provider === "azure" ? (
        <details className="rounded-lg border border-border bg-surface p-4 shadow-sm">
          <summary className="cursor-pointer text-sm font-semibold text-foreground">
            Backup SMTP settings <span className="font-normal text-muted">(not used while Azure is set up)</span>
          </summary>
          <div className="mt-4">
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
                Where internal notifications (e.g. contact form submissions) are sent.
              </span>
            </label>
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
          </div>
        </details>
      ) : (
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
                Where internal notifications (e.g. contact form submissions) are sent.
              </span>
            </label>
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
      )}

      <section className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Send a test email</h2>
        <p className="text-sm text-muted">
          Uses whatever is currently saved above, even if &ldquo;Active&rdquo; is off — save your
          settings first, then test them here before turning triggers on.{" "}
          {provider.provider === "azure" && "While Azure is set up, the test goes through Azure, exactly like real emails."}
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
