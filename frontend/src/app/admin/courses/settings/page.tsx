import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CatalogSettings } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { updateCatalogSettingsAction } from "./actions";
import Link from "next/link";

export default async function AdminCourseCatalogSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, success } = await searchParams;
  const settings = await apiFetch<CatalogSettings>("/api/admin/catalog-settings");

  return (
    <main className="flex w-full flex-1 flex-col gap-4 p-4 sm:p-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex gap-1.5">
          <li>
            <Link href="/admin/settings" className="hover:text-foreground">
              Settings
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-foreground">
            Courses per page
          </li>
        </ol>
      </nav>
      <div>
        <h1 className="text-xl font-semibold">Courses per page</h1>
        <p className="mt-1 text-sm text-muted">
          How many courses each page of the public course catalog at /courses shows.
        </p>
      </div>

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}
      {success && (
        <div className="rounded border border-success/40 bg-success/10 p-3 text-sm text-success">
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
