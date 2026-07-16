import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { LibraryLab, LibraryLesson, LibraryQuiz } from "@/lib/types";
import { ContentLibraryTable, ContentRow } from "@/components/admin/content-library-table";
import { NewContentMenu } from "@/components/admin/new-content-menu";
import { AdminPageTabs, COURSES_TABS } from "@/components/admin/admin-page-tabs";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;

export default async function ContentLibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; page?: string; page_size?: string }>;
}) {
  const session = await requireRole("ADMIN", "INSTRUCTOR");
  const { error, page: pageParam, page_size: pageSizeParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;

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
      meta: lab.type.replaceAll("_", " "),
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
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);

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
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      {rows.length === 0 ? (
        <p className="text-sm text-muted">No content yet.</p>
      ) : (
        <>
          <div className="flex justify-end">
            <PageSizeSelect pageSize={pageSize} basePath="/instructor/content" searchParams={{}} />
          </div>
          <ContentLibraryTable items={pageRows} />
          <Pagination
            page={page}
            pageSize={pageSize}
            total={rows.length}
            basePath="/instructor/content"
            searchParams={{ page_size: String(pageSize) }}
          />
        </>
      )}
    </main>
  );
}
