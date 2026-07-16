import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { QuizAttemptAdmin } from "@/lib/types";
import { StatTile } from "@/components/admin/stat-tile";
import { AdminPageTabs, REFERENCE_DATA_TABS } from "@/components/admin/admin-page-tabs";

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

export default async function AdminQuizAttemptsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; passed?: string; mode?: string }>;
}) {
  await requireRole("ADMIN");
  const { q, passed, mode } = await searchParams;

  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (passed === "true" || passed === "false") query.set("passed", passed);
  if (mode === "practice") query.set("is_practice", "true");
  if (mode === "exam") query.set("is_practice", "false");
  const suffix = query.toString() ? `?${query.toString()}` : "";

  const attempts = await apiFetch<QuizAttemptAdmin[]>(`/api/admin/quiz-attempts${suffix}`);
  const passedCount = attempts.filter((a) => a.passed).length;
  const examCount = attempts.filter((a) => !a.is_practice).length;
  const courseGroups = groupByCourseThenStudent(attempts);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={REFERENCE_DATA_TABS} />
      <h1 className="text-xl font-semibold">Quiz Attempts</h1>

      <div className="flex flex-wrap gap-4">
        <StatTile label="Total attempts" value={String(attempts.length)} />
        <StatTile label="Passed" value={String(passedCount)} />
        <StatTile label="Official (exam) attempts" value={String(examCount)} />
        <StatTile label="Courses" value={String(courseGroups.length)} />
      </div>

      <form className="flex flex-wrap gap-3" method="get">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search student name, email, quiz, or course"
          className="flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm"
        />
        <select
          name="mode"
          defaultValue={mode ?? ""}
          className="w-40 rounded-md border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="">All modes</option>
          <option value="exam">Exam only</option>
          <option value="practice">Practice only</option>
        </select>
        <select
          name="passed"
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

      {courseGroups.length === 0 ? (
        <p className="text-sm text-muted">No quiz attempts yet.</p>
      ) : (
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
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border text-xs text-muted">
                          <th className="py-1.5 font-medium">Quiz</th>
                          <th className="py-1.5 font-medium">Mode</th>
                          <th className="py-1.5 font-medium">Score</th>
                          <th className="py-1.5 font-medium">Result</th>
                          <th className="py-1.5 font-medium">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {student.attempts.map((attempt) => (
                          <tr key={attempt.id} className="border-b border-border align-top last:border-0">
                            <td className="py-1.5">{attempt.quiz_title}</td>
                            <td className="py-1.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-xs ${
                                  attempt.is_practice ? "bg-background text-muted" : "bg-accent/10 text-accent"
                                }`}
                              >
                                {attempt.is_practice ? "Practice" : "Exam"}
                              </span>
                            </td>
                            <td className="py-1.5">
                              {attempt.score} / {attempt.total} (
                              {Math.round((attempt.score / Math.max(attempt.total, 1)) * 100)}%)
                            </td>
                            <td className="py-1.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-xs ${
                                  attempt.passed ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                                }`}
                              >
                                {attempt.passed ? "Passed" : "Failed"}
                              </span>
                            </td>
                            <td className="py-1.5 text-xs text-muted">
                              {new Date(attempt.created_at).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      )}
    </main>
  );
}
