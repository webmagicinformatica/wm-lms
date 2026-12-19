import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { AdminPageTabs, INTEGRATIONS_TABS } from "@/components/admin/admin-page-tabs";
import { ContentTokenCard } from "@/components/admin/content-token-card";
import { CARD } from "@/components/admin/course-studio/ui";
import { apiFetch } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import type { ServiceToken } from "@/lib/service-tokens";

export const metadata: Metadata = { title: "Integrations" };

const EMPTY: ServiceToken = {
  scope: "content",
  label: "Content library (wm-content)",
  has_token: false,
  hint: null,
  created_at: null,
  created_by_name: null,
  last_used_at: null,
};

/** Settings → Integrations → Content import (P10-11): the token wm-content uses to load courses. */
export default async function IntegrationsPage() {
  await requireRole("ADMIN");
  const tokens = await apiFetch<ServiceToken[]>("/api/admin/service-tokens");
  const content = tokens.find((t) => t.scope === "content") ?? EMPTY;

  return (
    <AdminPage
      tabs={<AdminPageTabs tabs={INTEGRATIONS_TABS} />}
      title="Integrations"
      description={
        <p className="max-w-3xl">
          Outside systems that work with the site without anyone signing in. Each one gets its own token, which you can
          replace or switch off here at any time.{" "}
          <Link href="/admin/settings" className="text-accent hover:text-accent-hover">
            All settings
          </Link>
        </p>
      }
    >
      <div className="grid min-w-0 grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,48rem)_minmax(0,22rem)]">
        <ContentTokenCard initial={content} />

        <aside aria-labelledby="content-help" className={`${CARD} flex min-w-0 flex-col gap-3 text-sm`}>
          <h2 id="content-help" className="font-semibold">
            How course imports work
          </h2>
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-muted">
            <li>Someone changes a course in wm-content and the change is merged there.</li>
            <li>
              Its workflow builds the course and sends it here. A <strong className="text-foreground">dry run</strong>{" "}
              comes first: it reports what would change and changes nothing.
            </li>
            <li>
              The real import adds a new course as <strong className="text-foreground">Coming soon</strong>, or updates the
              lessons, labs and quizzes of a Coming soon or published course. A published course is only added to and
              edited: nothing in it is removed, and learner progress stays.
            </li>
          </ol>
          <h3 className="pt-1 font-semibold">What the token can&apos;t do</h3>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-muted">
            <li>Publish a course, or change its price, learners or payments.</li>
            <li>
              Remove anything from a published course, or change a draft or archived course: those are refused and
              stay exactly as they are.
            </li>
            <li>Delete a lesson or lab that has a video, or anything learners have records on.</li>
          </ul>
          <p className="text-muted">
            If the token may have leaked, generate a new one: the old one stops working at once. Then update{" "}
            <code className="font-mono text-xs text-foreground">LMS_CONTENT_TOKEN</code> in wm-content.
          </p>
        </aside>
      </div>
    </AdminPage>
  );
}
