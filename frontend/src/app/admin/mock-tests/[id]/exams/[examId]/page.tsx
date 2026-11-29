import Link from "next/link";

import { QuestionBrowser } from "@/components/admin/mock-tests/question-browser";
import { apiFetchOrNotFound } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import type { MockQuestionAdmin } from "@/lib/mock-admin";

type ExamQuestions = { exam: { id: string; title: string; pack_id: string }; domains: string[]; questions: MockQuestionAdmin[] };

export default async function AdminMockExamPage({ params }: { params: Promise<{ id: string; examId: string }> }) {
  await requireRole("ADMIN");
  const { id, examId } = await params;
  const data = await apiFetchOrNotFound<ExamQuestions>(`/api/admin/mock-exams/${examId}/questions`);

  return (
    <main className="flex min-w-0 flex-1 flex-col gap-5 p-4 sm:p-8">
      <div>
        <Link href={`/admin/mock-tests/${id}`} className="text-sm text-muted hover:text-foreground">← Back to the pack</Link>
        <h1 className="mt-1 text-xl font-semibold">{data.exam.title}</h1>
        <p className="text-sm text-muted">
          {data.questions.length} questions. Click a question to see its options, answer and explanation. Changes are live for new attempts.
        </p>
      </div>
      <QuestionBrowser examId={examId} domains={data.domains} questions={data.questions} />
    </main>
  );
}
