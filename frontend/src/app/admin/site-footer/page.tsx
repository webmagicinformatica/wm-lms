import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { FooterSettings } from "@/lib/types";
import { FooterEditor } from "@/components/admin/footer-editor";
import { FooterHighlightsEditor } from "@/components/admin/footer-highlights-editor";
import { FooterStatsEditor } from "@/components/admin/footer-stats-editor";
import { FooterLegalLinksEditor } from "@/components/admin/footer-legal-links-editor";
import { FooterSocialLinksEditor } from "@/components/admin/footer-social-links-editor";
import { SubmitButton } from "@/components/ui/submit-button";
import { updateSiteFooterAction } from "./actions";
import { AdminPageTabs, SITE_CONTENT_TABS } from "@/components/admin/admin-page-tabs";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {children}
    </section>
  );
}

export default async function AdminSiteFooterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, success } = await searchParams;
  const footer = await apiFetch<FooterSettings>("/api/admin/site-footer");

  return (
    <main className="flex w-full flex-1 flex-col gap-4 p-8">
      <AdminPageTabs tabs={SITE_CONTENT_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Site Footer</h1>
        <p className="mt-1 text-sm text-muted">
          Controls every part of the footer shown on every page: the brand block, link columns,
          newsletter signup, trust-signal stats, and the bottom legal/social bar.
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

      <form action={updateSiteFooterAction} className="flex flex-col gap-4">
        <Section title="Brand">
          <label className="flex flex-col gap-1 text-sm">
            Tagline (under the logo)
            <input
              name="tagline"
              defaultValue={footer.tagline}
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
        </Section>

        <Section title="Feature highlights (under the tagline)">
          <FooterHighlightsEditor defaultValue={footer.highlights} />
        </Section>

        <Section title="Link columns">
          <FooterEditor defaultValue={footer.columns} />
        </Section>

        {/* Newsletter box is temporarily removed from the footer -- these
            hidden fields just round-trip the existing values so they aren't
            wiped out on save, in case it comes back later. */}
        <input type="hidden" name="newsletter_title" value={footer.newsletter_title} />
        <input type="hidden" name="newsletter_description" value={footer.newsletter_description} />

        <Section title="Trust-signal stats bar">
          <FooterStatsEditor defaultValue={footer.stats} />
        </Section>

        <Section title="Legal links (bottom bar)">
          <FooterLegalLinksEditor defaultValue={footer.legal_links} />
        </Section>

        <Section title="Social links (bottom bar)">
          <FooterSocialLinksEditor defaultValue={footer.social_links} />
        </Section>

        <Section title="Copyright">
          <label className="flex flex-col gap-1 text-sm">
            Copyright text
            <input
              name="copyright_text"
              defaultValue={footer.copyright_text}
              placeholder="Org name. All rights reserved."
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
            <span className="text-xs text-muted">
              Shown as &ldquo;&copy; {new Date().getFullYear()} {footer.copyright_text || "..."}
              &rdquo; -- the year and &copy; symbol are added automatically.
            </span>
          </label>
        </Section>

        <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Save
        </SubmitButton>
      </form>
    </main>
  );
}
