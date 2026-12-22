import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { SeoSettings } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { updateSeoSettingsAction } from "./actions";
import { AdminPageTabs, SITE_CONTENT_TABS } from "@/components/admin/admin-page-tabs";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {children}
    </section>
  );
}

export default async function AdminSeoPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, success } = await searchParams;
  const seo = await apiFetch<SeoSettings>("/api/admin/seo-settings");

  return (
    <main className="flex w-full flex-1 flex-col gap-4 p-8">
      <AdminPageTabs tabs={SITE_CONTENT_TABS} />
      <div>
        <h1 className="text-xl font-semibold">SEO & Marketing</h1>
        <p className="mt-1 text-sm text-muted">
          Controls the site&rsquo;s robots.txt, which content types show up in sitemap.xml, and any
          tracking/verification scripts (Google Analytics, SEMrush, Search Console, etc.) injected on
          every page.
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

      <form action={updateSeoSettingsAction} className="flex flex-col gap-4">
        <Section title="robots.txt">
          <label className="flex flex-col gap-1 text-sm">
            Content served at /robots.txt
            <textarea
              name="robots_txt"
              rows={8}
              defaultValue={seo.robots_txt}
              spellCheck={false}
              className="rounded-md border border-border bg-surface px-3 py-2 font-mono text-xs"
            />
            <span className="text-xs text-muted">
              Plain text, served as written. If it has no &ldquo;Sitemap:&rdquo; line, the site adds
              one pointing at /sitemap.xml so crawlers always find it.
            </span>
          </label>
        </Section>

        <Section title="sitemap.xml">
          <p className="text-xs text-muted">
            Auto-generated from published content at{" "}
            <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="underline">
              /sitemap.xml
            </a>
            . Choose which content types to include.
          </p>
          <div className="flex flex-col gap-2">
            {(
              [
                ["sitemap_include_courses", "Courses"],
                ["sitemap_include_classrooms", "Classrooms"],
                ["sitemap_include_learning_paths", "Learning Paths"],
                ["sitemap_include_certifications", "Certifications"],
                ["sitemap_include_blog", "Blog posts"],
              ] as const
            ).map(([name, label]) => (
              <label key={name} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name={name}
                  defaultChecked={seo[name]}
                  className="h-4 w-4 rounded border-border"
                />
                {label}
              </label>
            ))}
          </div>
        </Section>

        <Section title="Custom scripts (Google Analytics, SEMrush, Search Console, etc.)">
          <label className="flex flex-col gap-1 text-sm">
            Injected into &lt;head&gt; on every page
            <textarea
              name="head_scripts"
              rows={10}
              defaultValue={seo.head_scripts}
              spellCheck={false}
              placeholder={'<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"></script>\n<script>...</script>\n<meta name="semrush-site-verification" content="..." />'}
              className="rounded-md border border-border bg-surface px-3 py-2 font-mono text-xs"
            />
            <span className="text-xs text-muted">
              Raw HTML/JS, rendered verbatim -- paste full &lt;script&gt;/&lt;meta&gt; tags exactly as
              given by Google Analytics, SEMrush, Search Console, etc. Only paste snippets from sources
              you trust: this runs on every visitor&rsquo;s browser, site-wide.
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
