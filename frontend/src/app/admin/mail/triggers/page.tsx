import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { EmailTrigger } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { toggleTriggerAction } from "./actions";
import { AdminPageTabs, MAIL_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminEmailTriggersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;

  const triggers = await apiFetch<EmailTrigger[]>("/api/admin/mail/triggers");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={MAIL_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Email Triggers</h1>
        <p className="text-sm text-muted">
          Control which app events send an email, and edit each one&rsquo;s subject and content.
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface shadow-sm">
        {triggers.map((trigger) => (
          <div key={trigger.key} className="flex items-center gap-4 p-4">
            <div className="flex flex-1 flex-col gap-0.5">
              <Link href={`/admin/mail/triggers/${trigger.key}`} className="text-sm font-medium hover:underline">
                {trigger.label}
              </Link>
              <span className="text-xs text-muted">{trigger.description}</span>
            </div>
            <form action={toggleTriggerAction.bind(null, trigger.key, !trigger.is_enabled)}>
              <SubmitButton
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  trigger.is_enabled
                    ? "bg-green-500/10 text-green-700 dark:text-green-400"
                    : "bg-background text-muted"
                }`}
              >
                {trigger.is_enabled ? "Enabled" : "Disabled"}
              </SubmitButton>
            </form>
            <Link
              href={`/admin/mail/triggers/${trigger.key}`}
              className="rounded-md border border-border px-3 py-2 text-sm hover:bg-background"
            >
              Edit
            </Link>
          </div>
        ))}
      </div>
    </main>
  );
}
