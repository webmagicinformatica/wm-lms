import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { BackupSettings, DbBackup, Paginated } from "@/lib/types";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldGroup } from "@/components/ui/field-group";
import { AdminBackupsTable } from "@/components/admin/admin-backups-table";
import { AdminPageTabs, SYSTEM_TABS } from "@/components/admin/admin-page-tabs";
import { updateBackupSettingsAction } from "./actions";

const FREQUENCIES: BackupSettings["frequency"][] = ["DAILY", "WEEKLY", "MONTHLY"];

export default async function AdminBackupsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string; page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const { error, success } = params;
  const { page, pageSize } = parsePageParams(params);

  const [settings, { items: backups, total }] = await Promise.all([
    apiFetch<BackupSettings>("/api/admin/backups/settings"),
    apiFetch<Paginated<DbBackup>>(`/api/admin/backups?page=${page}&page_size=${pageSize}`),
  ]);

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={SYSTEM_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Database Backups</h1>
        <p className="text-sm text-muted">
          Back up the app database on demand or on a schedule. Every backup is uploaded to Azure Blob
          Storage as a pg_dump file and can be downloaded from the history below.
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}
      {success && (
        <div className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          {success}
        </div>
      )}

      <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
        <form action={updateBackupSettingsAction} className="flex flex-col gap-6">
          <FieldGroup title="Schedule">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="is_enabled" defaultChecked={settings.is_enabled} />
              Enable scheduled backups
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Frequency
              <select
                name="frequency"
                defaultValue={settings.frequency}
                className="rounded-md border border-border bg-surface px-3 py-2"
              >
                {FREQUENCIES.map((freq) => (
                  <option key={freq} value={freq}>
                    {freq.charAt(0) + freq.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Hour of day (UTC)
              <input
                name="hour_utc"
                type="number"
                min={0}
                max={23}
                defaultValue={settings.hour_utc}
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
              <span className="text-xs text-muted">The backup runs once the server clock reaches this hour, UTC.</span>
            </label>
          </FieldGroup>

          <FieldGroup title="Retention">
            <label className="flex flex-col gap-1 text-sm">
              Backups to keep
              <input
                name="retention_count"
                type="number"
                min={1}
                max={100}
                defaultValue={settings.retention_count}
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
              <span className="text-xs text-muted">
                Older successful backups beyond this count are deleted from storage automatically.
              </span>
            </label>
          </FieldGroup>

          <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
            Save
          </SubmitButton>
        </form>

        <div className="border-t border-border pt-4 text-xs text-muted">
          Last updated {new Date(settings.updated_at).toLocaleString()}
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm">
        <AdminBackupsTable key={`${page}-${pageSize}-${total}`} backups={backups} />
        <AdminListFooter page={page} pageSize={pageSize} total={total} basePath="/admin/backups" />
      </section>
    </main>
  );
}
