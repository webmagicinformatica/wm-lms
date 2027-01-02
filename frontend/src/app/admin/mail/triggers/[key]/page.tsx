import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { EmailTrigger } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { FieldGroup } from "@/components/ui/field-group";
import { updateTriggerAction, testTriggerAction } from "../actions";

const TRIGGER_VARIABLES: Record<string, string[]> = {
  user_welcome: ["user_name", "user_email"],
  owned_course_opened: ["user_name", "course_title", "course_url"],
  purchase_confirmation: ["user_name", "item_title", "amount", "currency", "order_id"],
  subscription_started: ["user_name", "plan_name", "amount", "currency"],
  subscription_cancelled: ["user_name", "plan_name"],
  enrollment_confirmation: ["user_name", "course_title"],
  contact_form_received: ["sender_name", "sender_email", "message"],
  certificate_issued: ["user_name", "title", "certificate_number", "verify_url"],
  event_registration_confirmation: ["user_name", "event_title", "event_starts_at", "meeting_url"],
};

export default async function AdminEmailTriggerEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole("ADMIN");
  const { key } = await params;
  const { error, success } = await searchParams;

  const trigger = await apiFetch<EmailTrigger>(`/api/admin/mail/triggers/${key}`);
  const variables = TRIGGER_VARIABLES[trigger.key] ?? [];

  const updateWithKey = updateTriggerAction.bind(null, trigger.key);
  const testWithKey = testTriggerAction.bind(null, trigger.key);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 p-8">
      <div>
        <h1 className="text-xl font-semibold">{trigger.label}</h1>
        <p className="text-sm text-muted">{trigger.description}</p>
      </div>

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}
      {success && (
        <div className="rounded border border-success/40 bg-success/10 p-3 text-sm text-success">
          {success}
        </div>
      )}

      <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
        <form action={updateWithKey} className="flex flex-col gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_enabled" defaultChecked={trigger.is_enabled} />
            Enabled — send this email when the event happens
          </label>

          <FieldGroup title="Content">
            <label className="flex flex-col gap-1 text-sm">
              Subject
              <input
                name="subject"
                defaultValue={trigger.subject}
                required
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Body
              <RichTextEditor name="body_html" defaultValue={trigger.body_html} />
            </label>
            {variables.length > 0 && (
              <p className="text-xs text-muted">
                Available variables:{" "}
                {variables.map((v) => (
                  <code key={v} className="mr-1 rounded bg-background px-1 py-0.5">
                    {`{{${v}}}`}
                  </code>
                ))}
              </p>
            )}
          </FieldGroup>

          <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
            Save
          </SubmitButton>
        </form>
      </section>

      <section className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Send a test email</h2>
        <p className="text-sm text-muted">
          Sends this trigger&rsquo;s subject/body with sample placeholder values, using whatever SMTP
          settings are currently saved (even if not yet marked Active).
        </p>
        <form action={testWithKey} className="flex items-end gap-3">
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
