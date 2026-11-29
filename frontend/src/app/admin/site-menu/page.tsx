import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { SiteMenu } from "@/lib/types";
import { MAX_TOP_LINKS, hiddenMenuLabels, splitSiteMenu, visibleMenuItems } from "@/lib/site-menu";
import { getSiteFeatures, hiddenPathPrefixes } from "@/lib/site-features";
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
  const [menu, features] = await Promise.all([apiFetch<SiteMenu>("/api/admin/site-menu"), getSiteFeatures()]);
  // Same filtering as the header and footer, so this box shows what visitors see.
  const hidden = hiddenPathPrefixes(features);
  const split = splitSiteMenu(visibleMenuItems(menu.items, hidden));
  const hiddenLabels = hiddenMenuLabels(menu.items, hidden);

  return (
    <main className="flex w-full flex-1 flex-col gap-4 p-8">
      <AdminPageTabs tabs={SITE_CONTENT_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Site Menu</h1>
        <p className="mt-1 text-sm text-muted">
          Controls the links in the header shown on every page. Give an item sub-items to turn it
          into a dropdown.
        </p>
      </div>

      <section aria-labelledby="menu-map" className="rounded-lg border border-border bg-surface p-4 text-sm">
        <h2 id="menu-map" className="font-semibold text-foreground">
          Where these items appear
        </h2>
        <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-muted">
          <li>
            <span className="font-medium text-foreground">Learn</span> is built automatically from the
            catalog: course categories, career tracks, certifications by vendor, mock tests and learning
            paths, plus a Premium offer (or career tools for members).
            {split.learnReplaced && " Your “Learn” dropdown below is replaced by it; its catalog links are covered there."}
          </li>
          <li>
            <span className="font-medium text-foreground">Jobs</span> and{" "}
            <span className="font-medium text-foreground">Premium</span> are always in the top bar (Premium only
            for visitors and free learners). Jobs takes logged-out visitors to the public page that explains
            the Premium jobs feed, and signed-in learners to their jobs. An item pointing at /jobs sets the
            Jobs label.
          </li>
          <li>
            <span className="font-medium text-foreground">Top bar now:</span>{" "}
            {split.topLinks.length > 0 ? split.topLinks.map((i) => i.label).join(", ") : "no extra links"}
            {` (up to ${MAX_TOP_LINKS} links, in the order below).`}
          </li>
          <li>
            <span className="font-medium text-foreground">Footer and phone menu:</span>{" "}
            {split.moved.length > 0 ? split.moved.map((i) => i.label).join(", ") : "nothing"}. Company and pricing
            pages (About, Contact, Pricing) and links past the limit are listed there instead (the footer skips
            any it already links to). Home isn&rsquo;t shown: the logo links home.
          </li>
          {hiddenLabels.length > 0 && (
            <li>
              <span className="font-medium text-foreground">Not shown:</span> {hiddenLabels.join(", ")} (hidden
              while that area is switched off in Site features).
            </li>
          )}
        </ul>
      </section>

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
