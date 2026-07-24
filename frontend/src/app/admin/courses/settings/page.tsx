import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CatalogSettings } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { updateCatalogSettingsAction } from "./actions";
import { AdminPageTabs, COURSES_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminCourseCatalogSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, success } = await searchParams;
  const settings = await apiFetch<CatalogSettings>("/api/admin/catalog-settings");

  return (
    <main className="flex w-full flex-1 flex-col gap-4 p-8">
      <AdminPageTabs tabs={COURSES_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Catalog Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Controls how the public course catalog at /courses is paginated.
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

      <form
        action={updateCatalogSettingsAction}
        className="flex max-w-sm flex-col gap-3 rounded-lg border border-border bg-surface p-4"
      >
        <label className="flex flex-col gap-1 text-sm">
          Courses per page
          <input
            type="number"
            name="courses_page_size"
            min={1}
            max={100}
            defaultValue={settings.courses_page_size}
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
          <span className="text-xs text-muted">
            Number of courses shown per page on the public /courses listing.
          </span>
        </label>

        <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Save
        </SubmitButton>
      </form>
    </main>
  );
}
