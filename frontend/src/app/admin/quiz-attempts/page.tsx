import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { QuizAttemptAdmin, QuizAttemptAdminListResponse } from "@/lib/types";
import { buildQuery, parsePageParams, parseSort } from "@/lib/admin-list-params";
import { DownloadIcon } from "@/components/ui/icons";
import { StatTile } from "@/components/admin/stat-tile";
import { AdminPageTabs, REFERENCE_DATA_TABS } from "@/components/admin/admin-page-tabs";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";
import {
  AdminQuizAttemptsTable,
  QuizModeBadge,
  QuizResultBadge,
} from "@/components/admin/admin-quiz-attempts-table";

const BASE_PATH = "/admin/quiz-attempts";
const SORT_KEYS = ["date", "score", "student", "quiz", "course"] as const;

type StudentGroup = {
  userId: string;
  name: string;
  email: string;
  attempts: QuizAttemptAdmin[];
};

type CourseGroup = {
  courseId: string;
  courseTitle: string;
  attempts: QuizAttemptAdmin[];
  students: StudentGroup[];
};

function groupByCourseThenStudent(attempts: QuizAttemptAdmin[]): CourseGroup[] {
  const courseGroups = new Map<string, CourseGroup>();

  for (const attempt of attempts) {
    const courseId = attempt.course_id ?? "none";
    const courseTitle = attempt.course_title ?? "No course context (standalone/preview)";
    if (!courseGroups.has(courseId)) {
      courseGroups.set(courseId, { courseId, courseTitle, attempts: [], students: [] });
    }
    const courseGroup = courseGroups.get(courseId)!;
    courseGroup.attempts.push(attempt);

    let studentGroup = courseGroup.students.find((s) => s.userId === attempt.user_id);
    if (!studentGroup) {
      studentGroup = { userId: attempt.user_id, name: attempt.user_name, email: attempt.user_email, attempts: [] };
      courseGroup.students.push(studentGroup);
    }
    studentGroup.attempts.push(attempt);
  }

  const groups = [...courseGroups.values()];
  groups.sort((a, b) => a.courseTitle.localeCompare(b.courseTitle));
  for (const group of groups) {
    group.students.sort((a, b) => a.name.localeCompare(b.name));
  }
  return groups;
}

function GroupedAttempts({ attempts }: { attempts: QuizAttemptAdmin[] }) {
  const courseGroups = groupByCourseThenStudent(attempts);
  return (
    <div className="flex flex-col gap-4">
      {courseGroups.map((course) => (
        <details key={course.courseId} open className="rounded-md border border-border bg-surface">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span className="text-base font-semibold text-foreground">{course.courseTitle}</span>
            <span className="text-xs text-muted">
              {course.students.length} student{course.students.length === 1 ? "" : "s"} &middot;{" "}
              {course.attempts.length} attempt{course.attempts.length === 1 ? "" : "s"}
            </span>
          </summary>

          <div className="flex flex-col gap-4 border-t border-border p-4">
            {course.students.map((student) => (
              <div key={student.userId} className="flex flex-col gap-2">
                <div>
                  <span className="text-sm font-medium text-foreground">{student.name}</span>
                  <span className="ml-2 text-xs text-muted">{student.email}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs text-muted">
                        <th scope="col" className="py-1.5 font-medium">Quiz</th>
                        <th scope="col" className="py-1.5 font-medium">Mode</th>
                        <th scope="col" className="py-1.5 font-medium">Score</th>
                        <th scope="col" className="py-1.5 font-medium">Result</th>
                        <th scope="col" className="py-1.5 font-medium">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {student.attempts.map((attempt) => (
                        <tr key={attempt.id} className="border-b border-border align-top last:border-0">
                          <td className="py-1.5">{attempt.quiz_title}</td>
                          <td className="py-1.5">
                            <QuizModeBadge isPractice={attempt.is_practice} />
                          </td>
                          <td className="py-1.5">
                            {attempt.score} / {attempt.total} (
                            {Math.round((attempt.score / Math.max(attempt.total, 1)) * 100)}%)
                          </td>
                          <td className="py-1.5">
                            <QuizResultBadge passed={attempt.passed} />
                          </td>
                          <td className="py-1.5 text-xs text-muted">{new Date(attempt.created_at).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}

export default async function AdminQuizAttemptsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    passed?: string;
    mode?: string;
    view?: string;
    sort?: string;
    dir?: string;
    page?: string;
    page_size?: string;
  }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const { q, mode } = params;
  const passed = params.passed === "true" || params.passed === "false" ? params.passed : undefined;
  const grouped = params.view === "grouped";
  const { page, pageSize } = parsePageParams(params);
  const sort = parseSort(params, SORT_KEYS, { key: "date", dir: "desc" });

  const filterQuery = {
    q,
    passed,
    is_practice: mode === "practice" ? "true" : mode === "exam" ? "false" : undefined,
  };
  // Grouped view reads best with a page ordered by course, then student.
  const apiSort = grouped ? { sort: "course", dir: "asc" } : { sort: sort.key, dir: sort.dir };
  const { items: attempts, total, summary } = await apiFetch<QuizAttemptAdminListResponse>(
    `/api/admin/quiz-attempts${buildQuery({ ...filterQuery, ...apiSort, page, page_size: pageSize })}`,
  );

  const urlState: Record<string, string | undefined> = {
    q,
    passed,
    mode,
    view: grouped ? "grouped" : undefined,
    sort: sort.key === "date" && sort.dir === "desc" ? undefined : sort.key,
    dir: sort.key === "date" && sort.dir === "desc" ? undefined : sort.dir,
    page_size: pageSize === 25 ? undefined : String(pageSize),
  };
  const viewHref = (view?: string) => `${BASE_PATH}${buildQuery({ ...urlState, view })}`;

  return (
    <main className="flex flex-1 flex-col gap-6 p-4 sm:p-8">
      <AdminPageTabs tabs={REFERENCE_DATA_TABS} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-xl font-semibold">Quiz Attempts</h1>
        <a
          href={`${BASE_PATH}/export${buildQuery(filterQuery)}`}
          download
          className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm hover:bg-surface"
        >
          <DownloadIcon className="h-4 w-4" />
          Download CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-4">
        <StatTile label="Total attempts" value={String(summary.total_attempts)} />
        <StatTile label="Passed" value={String(summary.passed)} />
        <StatTile label="Official (exam) attempts" value={String(summary.exam_attempts)} />
        <StatTile label="Courses" value={String(summary.courses)} />
      </div>

      <form className="flex flex-wrap gap-3" method="get">
        {grouped && <input type="hidden" name="view" value="grouped" />}
        {urlState.page_size && <input type="hidden" name="page_size" value={urlState.page_size} />}
        <input
          name="q"
          defaultValue={q ?? ""}
          aria-label="Search quiz attempts"
          placeholder="Search student name, email, quiz, or course"
          className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm"
        />
        <select
          name="mode"
          aria-label="Mode"
          defaultValue={mode ?? ""}
          className="w-40 rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All modes</option>
          <option value="exam">Exam only</option>
          <option value="practice">Practice only</option>
        </select>
        <select
          name="passed"
          aria-label="Result"
          defaultValue={passed ?? ""}
          className="w-36 rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">Any result</option>
          <option value="true">Passed</option>
          <option value="false">Failed</option>
        </select>
        <button type="submit" className="cursor-pointer rounded-md border border-border px-3 py-2 text-sm hover:bg-surface">
          Filter
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{total} matching</p>
        <nav aria-label="Layout" className="flex gap-1 rounded-lg border border-border bg-surface p-1 text-sm">
          <Link
            href={viewHref(undefined)}
            aria-current={!grouped ? "page" : undefined}
            className={`rounded-md px-3 py-1 ${!grouped ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground"}`}
          >
            Table
          </Link>
          <Link
            href={viewHref("grouped")}
            aria-current={grouped ? "page" : undefined}
            className={`rounded-md px-3 py-1 ${grouped ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground"}`}
          >
            Grouped by course
          </Link>
        </nav>
      </div>

      {attempts.length === 0 ? (
        <p className="text-sm text-muted">No quiz attempts yet.</p>
      ) : grouped ? (
        <GroupedAttempts attempts={attempts} />
      ) : (
        <AdminQuizAttemptsTable attempts={attempts} sort={sort} basePath={BASE_PATH} searchParams={urlState} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageSizeSelect pageSize={pageSize} basePath={BASE_PATH} searchParams={urlState} />
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          basePath={BASE_PATH}
          searchParams={{ ...urlState, page_size: String(pageSize) }}
        />
      </div>
    </main>
  );
}
