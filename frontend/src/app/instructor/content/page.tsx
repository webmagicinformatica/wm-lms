import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LibraryLab, LibraryLesson, LibraryQuiz } from "@/lib/types";
import { ContentLibraryTable, ContentRow } from "@/components/admin/content-library-table";
import { ContentLibraryFilters } from "@/components/admin/content-library-filters";
import { NewContentMenu } from "@/components/admin/new-content-menu";
import { AdminPageTabs, COURSES_TABS } from "@/components/admin/admin-page-tabs";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";
import type { ContentKind } from "@/app/instructor/content/actions";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;
const VALID_KINDS: ContentKind[] = ["LESSON", "LAB", "QUIZ"];

export default async function ContentLibraryPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    page?: string;
    page_size?: string;
    q?: string;
    kind?: string;
  }>;
}) {
  const session = await requireRole("ADMIN", "INSTRUCTOR");
  const { error, page: pageParam, page_size: pageSizeParam, q: qParam, kind: kindParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;
  const q = (qParam ?? "").trim();
  const kind = VALID_KINDS.includes(kindParam as ContentKind) ? (kindParam as ContentKind) : "";

  const [lessons, labs, quizzes] = await Promise.all([
    apiFetch<LibraryLesson[]>("/api/content/lessons"),
    apiFetch<LibraryLab[]>("/api/content/labs"),
    apiFetch<LibraryQuiz[]>("/api/content/quizzes"),
  ]);

  const rows: ContentRow[] = [
    ...lessons.map((lesson): ContentRow => ({
      id: lesson.id,
      kind: "LESSON",
      title: lesson.title,
      meta: [lesson.video_url && "Video", lesson.body_content && "Text"].filter(Boolean).join(" + ") || "Empty",
      attachmentCount: lesson.attachment_count,
      attachmentNoun: "section",
      editHref: `/instructor/content/lessons/${lesson.id}/edit`,
    })),
    ...labs.map((lab): ContentRow => ({
      id: lab.id,
      kind: "LAB",
      title: lab.title,
      meta: lab.description ? "Has instructions" : "Empty",
      attachmentCount: lab.attachment_count,
      attachmentNoun: "course",
      editHref: `/instructor/content/labs/${lab.id}/edit`,
    })),
    ...quizzes.map((quiz): ContentRow => ({
      id: quiz.id,
      kind: "QUIZ",
      title: quiz.title,
      meta: quiz.is_preview ? "Free preview" : "—",
      attachmentCount: quiz.attachment_count,
      attachmentNoun: "section",
      editHref: `/instructor/content/quizzes/${quiz.id}/edit`,
    })),
  ];

  // Filtering has to happen here, before pagination slices the list -- doing
  // it client-side on just the current page's rows (the old behavior) meant
  // filtering to Lab/Quiz could come back empty just because none of those
  // rows happened to land on the page you were viewing.
  const filteredRows = rows.filter((row) => {
    if (kind && row.kind !== kind) return false;
    if (q && !row.title.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });
  const pageRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);
  const activeParams = {
    page_size: String(pageSize),
    q: q || undefined,
    kind: kind || undefined,
  };

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-8">
      {session.role === "ADMIN" && <AdminPageTabs tabs={COURSES_TABS} />}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Content Library</h1>
          <p className="text-sm text-muted">
            {rows.length} total · Author lessons, labs, and quizzes once, then attach them to any
            course&apos;s section from that course&apos;s editor.
          </p>
          {session.role !== "ADMIN" && (
            <Link href="/instructor/courses" className="text-sm text-muted hover:underline">
              ← Back to courses
            </Link>
          )}
        </div>
        <NewContentMenu />
      </div>

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}

      {rows.length === 0 ? (
        <p className="text-sm text-muted">No content yet.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ContentLibraryFilters q={q} kind={kind} basePath="/instructor/content" searchParams={activeParams} />
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted">
                {filteredRows.length} of {rows.length}
              </span>
              <PageSizeSelect pageSize={pageSize} basePath="/instructor/content" searchParams={activeParams} />
            </div>
          </div>
          <ContentLibraryTable items={pageRows} />
          <Pagination
            page={page}
            pageSize={pageSize}
            total={filteredRows.length}
            basePath="/instructor/content"
            searchParams={activeParams}
          />
        </>
      )}
    </main>
  );
}
