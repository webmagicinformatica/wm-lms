import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { SiteMenu } from "@/lib/types";
import { MenuItemEditor } from "@/components/admin/menu-item-editor";
import { SubmitButton } from "@/components/ui/submit-button";
import { updateSiteMenuAction } from "./actions";
import { AdminPageTabs, SITE_CONTENT_TABS } from "@/components/admin/admin-page-tabs";

export default async function AdminSiteMenuPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, success } = await searchParams;
  const menu = await apiFetch<SiteMenu>("/api/admin/site-menu");

  return (
    <main className="flex w-full flex-1 flex-col gap-4 p-8">
      <AdminPageTabs tabs={SITE_CONTENT_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Site Menu</h1>
        <p className="mt-1 text-sm text-muted">
          Controls the header navigation shown on every page. Give an item sub-items to turn it
          into a dropdown, like &ldquo;Learn&rdquo;.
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

      <form action={updateSiteMenuAction} className="flex flex-col gap-4">
        <MenuItemEditor defaultValue={menu.items} />
        <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Save
        </SubmitButton>
      </form>
    </main>
  );
}
