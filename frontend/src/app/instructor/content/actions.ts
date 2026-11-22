"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { readReturnTo, withErrorParam, withoutErrorParam } from "@/lib/editor-return";
import {
  Lab,
  LabResource,
  Lesson,
  LessonResource,
  LessonResourceType,
  LessonType,
  Quiz,
  QuizQuestion,
  QuizQuestionType,
  QuizResource,
  ReferenceDocument,
} from "@/lib/types";

const LIBRARY_PATH = "/instructor/content";

function lessonEditPath(id: string) {
  return `/instructor/content/lessons/${id}/edit`;
}
function labEditPath(id: string) {
  return `/instructor/content/labs/${id}/edit`;
}
function docEditPath(id: string) {
  return `/instructor/content/reference-docs/${id}/edit`;
}
function quizEditPath(id: string) {
  return `/instructor/content/quizzes/${id}/edit`;
}

/**
 * Same rationale as instructor/courses/actions.ts's handleActionError: routes
 * backend validation/ownership/409 errors back to the given page with a
 * friendly message instead of letting them crash the Server Action.
 */
function handleLibraryError(returnPath: string, err: unknown, formData?: FormData): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(withErrorParam(readReturnTo(formData, returnPath), message));
}

/**
 * The same edit/resource/question forms are also rendered inside the course
 * editor's Curriculum pane, with a hidden `return_to` pointing back at it --
 * honour that (course-editor paths only, see lib/editor-return.ts) so the
 * editor keeps the item selected instead of jumping to the library page.
 */
function libraryBack(defaultPath: string, formData?: FormData) {
  return withoutErrorParam(readReturnTo(formData, defaultPath));
}

// --- Lessons ---

export async function createLibraryLessonAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  const videoUrl = String(formData.get("video_url") ?? "").trim() || null;
  const bodyContent = String(formData.get("body_content") ?? "").trim() || null;
  const durationMinutes = String(formData.get("duration_minutes") ?? "").trim();
  const type: LessonType = videoUrl ? "VIDEO" : "TEXT";

  const payload: Record<string, unknown> = { title, type };
  if (videoUrl) {
    payload.video_url = videoUrl;
    payload.video_provider = "YOUTUBE";
  }
  if (bodyContent) payload.body_content = bodyContent;
  // Manual entry -- only takes effect if the backend can't auto-fill it from
  // the YouTube video itself (see _autofill_lesson_duration on the backend).
  if (durationMinutes) payload.duration_seconds = Math.round(Number(durationMinutes) * 60);
  payload.is_preview = formData.get("is_preview") === "on";

  let lesson: Lesson;
  try {
    lesson = await apiFetch<Lesson>("/api/content/lessons", { method: "POST", body: JSON.stringify(payload) });
  } catch (err) {
    handleLibraryError(LIBRARY_PATH, err);
  }
  redirect(lessonEditPath(lesson.id));
}

export async function updateLibraryLessonAction(lessonId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  const videoUrl = String(formData.get("video_url") ?? "").trim() || null;
  const bodyContent = String(formData.get("body_content") ?? "").trim() || null;
  const durationMinutes = String(formData.get("duration_minutes") ?? "").trim();
  const type: LessonType = videoUrl ? "VIDEO" : "TEXT";

  try {
    await apiFetch<Lesson>(`/api/content/lessons/${lessonId}`, {
      method: "PATCH",
      body: JSON.stringify({
        title,
        type,
        video_url: videoUrl,
        video_provider: videoUrl ? "YOUTUBE" : null,
        body_content: bodyContent,
        // Manual entry -- for a VIDEO lesson the backend overwrites this with
        // the real YouTube duration right after (see _autofill_lesson_duration).
        duration_seconds: durationMinutes ? Math.round(Number(durationMinutes) * 60) : null,
        is_preview: formData.get("is_preview") === "on",
      }),
    });
  } catch (err) {
    handleLibraryError(lessonEditPath(lessonId), err, formData);
  }
  redirect(libraryBack(lessonEditPath(lessonId), formData));
}

export async function deleteLibraryLessonAction(lessonId: string) {
  try {
    await apiFetch<void>(`/api/content/lessons/${lessonId}`, { method: "DELETE" });
  } catch (err) {
    handleLibraryError(lessonEditPath(lessonId), err);
  }
  redirect(LIBRARY_PATH);
}

// --- Lesson resources ---
// Unlike Lab/ReferenceDocument, a resource is authored for exactly one
// lesson -- there's no separate library-item + attach step.

export async function addLessonResourceAction(lessonId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const type = String(formData.get("type") ?? "EXTERNAL_LINK") as LessonResourceType;
  if (!title || !url) return;

  try {
    await apiFetch<LessonResource>(`/api/content/lessons/${lessonId}/resources`, {
      method: "POST",
      body: JSON.stringify({ title, type, url }),
    });
  } catch (err) {
    handleLibraryError(lessonEditPath(lessonId), err, formData);
  }
  redirect(libraryBack(lessonEditPath(lessonId), formData));
}

export async function deleteLessonResourceAction(lessonId: string, resourceId: string, formData?: FormData) {
  try {
    await apiFetch<void>(`/api/content/lessons/${lessonId}/resources/${resourceId}`, {
      method: "DELETE",
    });
  } catch (err) {
    handleLibraryError(lessonEditPath(lessonId), err, formData);
  }
  redirect(libraryBack(lessonEditPath(lessonId), formData));
}

// --- Labs ---

export async function createLibraryLabAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  const videoUrl = String(formData.get("video_url") ?? "").trim() || null;
  const durationMinutes = String(formData.get("duration_minutes") ?? "").trim();

  const payload: Record<string, unknown> = {
    title,
    description: String(formData.get("description") ?? "").trim() || null,
  };
  if (videoUrl) {
    payload.video_url = videoUrl;
    payload.video_provider = "YOUTUBE";
  }
  // Manual entry -- only takes effect if the backend can't auto-fill it from
  // the YouTube video itself (see _autofill_lab_duration on the backend).
  if (durationMinutes) payload.duration_seconds = Math.round(Number(durationMinutes) * 60);

  let lab: Lab;
  try {
    lab = await apiFetch<Lab>("/api/content/labs", { method: "POST", body: JSON.stringify(payload) });
  } catch (err) {
    handleLibraryError(LIBRARY_PATH, err);
  }
  redirect(labEditPath(lab.id));
}

export async function updateLibraryLabAction(labId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  const videoUrl = String(formData.get("video_url") ?? "").trim() || null;
  const durationMinutes = String(formData.get("duration_minutes") ?? "").trim();

  try {
    await apiFetch<Lab>(`/api/content/labs/${labId}`, {
      method: "PATCH",
      body: JSON.stringify({
        title,
        description: String(formData.get("description") ?? "").trim() || null,
        video_url: videoUrl,
        video_provider: videoUrl ? "YOUTUBE" : null,
        // Manual entry -- for a video lab the backend overwrites this with the
        // real YouTube duration right after (see _autofill_lab_duration).
        duration_seconds: durationMinutes ? Math.round(Number(durationMinutes) * 60) : null,
        is_preview: formData.get("is_preview") === "on",
        simulator: String(formData.get("simulator") ?? "") || null,
      }),
    });
  } catch (err) {
    handleLibraryError(labEditPath(labId), err, formData);
  }
  redirect(libraryBack(labEditPath(labId), formData));
}

export async function deleteLibraryLabAction(labId: string) {
  try {
    await apiFetch<void>(`/api/content/labs/${labId}`, { method: "DELETE" });
  } catch (err) {
    handleLibraryError(labEditPath(labId), err);
  }
  redirect(LIBRARY_PATH);
}

// --- Lab resources ---

export async function addLabResourceAction(labId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const type = String(formData.get("type") ?? "EXTERNAL_LINK") as LessonResourceType;
  if (!title || !url) return;

  try {
    await apiFetch<LabResource>(`/api/content/labs/${labId}/resources`, {
      method: "POST",
      body: JSON.stringify({ title, type, url }),
    });
  } catch (err) {
    handleLibraryError(labEditPath(labId), err, formData);
  }
  redirect(libraryBack(labEditPath(labId), formData));
}

export async function deleteLabResourceAction(labId: string, resourceId: string, formData?: FormData) {
  try {
    await apiFetch<void>(`/api/content/labs/${labId}/resources/${resourceId}`, {
      method: "DELETE",
    });
  } catch (err) {
    handleLibraryError(labEditPath(labId), err, formData);
  }
  redirect(libraryBack(labEditPath(labId), formData));
}

// --- Reference documents ---

export async function createLibraryReferenceDocAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const fileUrl = String(formData.get("file_url") ?? "").trim();
  if (!title || !fileUrl) return;

  let doc: ReferenceDocument;
  try {
    doc = await apiFetch<ReferenceDocument>("/api/content/reference-docs", {
      method: "POST",
      body: JSON.stringify({
        title,
        file_url: fileUrl,
        file_type: String(formData.get("file_type") ?? "pdf"),
      }),
    });
  } catch (err) {
    handleLibraryError(LIBRARY_PATH, err);
  }
  redirect(docEditPath(doc.id));
}

export async function updateLibraryReferenceDocAction(docId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const fileUrl = String(formData.get("file_url") ?? "").trim();
  if (!title || !fileUrl) return;

  try {
    await apiFetch<ReferenceDocument>(`/api/content/reference-docs/${docId}`, {
      method: "PATCH",
      body: JSON.stringify({
        title,
        file_url: fileUrl,
        file_type: String(formData.get("file_type") ?? "pdf"),
      }),
    });
  } catch (err) {
    handleLibraryError(docEditPath(docId), err, formData);
  }
  redirect(libraryBack(docEditPath(docId), formData));
}

export async function deleteLibraryReferenceDocAction(docId: string) {
  try {
    await apiFetch<void>(`/api/content/reference-docs/${docId}`, { method: "DELETE" });
  } catch (err) {
    handleLibraryError(docEditPath(docId), err);
  }
  redirect(LIBRARY_PATH);
}

// --- Quizzes ---
// A Quiz is a container of questions (MCQ / TRUE_FALSE / MATCH / FILL_BLANK).
// Creating the quiz itself just needs a title; questions get added one at a
// time from the edit page, same shape-per-type as the backend validates.

export async function createLibraryQuizAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const durationMinutes = String(formData.get("duration_minutes") ?? "").trim();

  let quiz: Quiz;
  try {
    quiz = await apiFetch<Quiz>("/api/content/quizzes", {
      method: "POST",
      body: JSON.stringify({
        title,
        description: String(formData.get("description") ?? "") || null,
        duration_seconds: durationMinutes ? Math.round(Number(durationMinutes) * 60) : null,
      }),
    });
  } catch (err) {
    handleLibraryError(LIBRARY_PATH, err);
  }
  redirect(quizEditPath(quiz.id));
}

export async function updateLibraryQuizAction(quizId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const durationMinutes = String(formData.get("duration_minutes") ?? "").trim();

  try {
    await apiFetch<Quiz>(`/api/content/quizzes/${quizId}`, {
      method: "PATCH",
      body: JSON.stringify({
        title,
        description: String(formData.get("description") ?? "") || null,
        is_preview: formData.get("is_preview") === "on",
        duration_seconds: durationMinutes ? Math.round(Number(durationMinutes) * 60) : null,
      }),
    });
  } catch (err) {
    handleLibraryError(quizEditPath(quizId), err, formData);
  }
  redirect(libraryBack(quizEditPath(quizId), formData));
}

export async function deleteLibraryQuizAction(quizId: string) {
  try {
    await apiFetch<void>(`/api/content/quizzes/${quizId}`, { method: "DELETE" });
  } catch (err) {
    handleLibraryError(quizEditPath(quizId), err);
  }
  redirect(LIBRARY_PATH);
}

// --- Quiz resources ---

export async function addQuizResourceAction(quizId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const type = String(formData.get("type") ?? "EXTERNAL_LINK") as LessonResourceType;
  if (!title || !url) return;

  try {
    await apiFetch<QuizResource>(`/api/content/quizzes/${quizId}/resources`, {
      method: "POST",
      body: JSON.stringify({ title, type, url }),
    });
  } catch (err) {
    handleLibraryError(quizEditPath(quizId), err, formData);
  }
  redirect(libraryBack(quizEditPath(quizId), formData));
}

export async function deleteQuizResourceAction(quizId: string, resourceId: string, formData?: FormData) {
  try {
    await apiFetch<void>(`/api/content/quizzes/${quizId}/resources/${resourceId}`, {
      method: "DELETE",
    });
  } catch (err) {
    handleLibraryError(quizEditPath(quizId), err, formData);
  }
  redirect(libraryBack(quizEditPath(quizId), formData));
}

// --- Bulk delete (content library table) ---

export type ContentKind = "LESSON" | "LAB" | "QUIZ";

const DELETE_PATH_BY_KIND: Record<ContentKind, (id: string) => string> = {
  LESSON: (id) => `/api/content/lessons/${id}`,
  LAB: (id) => `/api/content/labs/${id}`,
  QUIZ: (id) => `/api/content/quizzes/${id}`,
};

export async function bulkDeleteContentAction(items: { id: string; kind: ContentKind }[]) {
  const results = await Promise.allSettled(
    items.map((item) => apiFetch<void>(DELETE_PATH_BY_KIND[item.kind](item.id), { method: "DELETE" })),
  );
  const failed = results.filter((r) => r.status === "rejected").length;
  revalidatePath(LIBRARY_PATH);
  return { succeeded: items.length - failed, failed };
}

export async function addQuizQuestionAction(quizId: string, formData: FormData) {
  const type = String(formData.get("type") ?? "MCQ") as QuizQuestionType;
  const prompt = String(formData.get("prompt") ?? "").trim();
  const dataJson = String(formData.get("data") ?? "{}");
  const explanation = String(formData.get("explanation") ?? "").trim() || null;
  if (!prompt) return;

  let data: unknown;
  try {
    data = JSON.parse(dataJson);
  } catch {
    handleLibraryError(quizEditPath(quizId), new Error("Malformed question data"), formData);
  }

  try {
    await apiFetch<QuizQuestion>(`/api/content/quizzes/${quizId}/questions`, {
      method: "POST",
      body: JSON.stringify({ type, prompt, data, order: Number(formData.get("order") ?? 0), explanation }),
    });
  } catch (err) {
    handleLibraryError(quizEditPath(quizId), err, formData);
  }
  redirect(libraryBack(quizEditPath(quizId), formData));
}

export async function deleteQuizQuestionAction(quizId: string, questionId: string, formData?: FormData) {
  try {
    await apiFetch<void>(`/api/content/quizzes/${quizId}/questions/${questionId}`, { method: "DELETE" });
  } catch (err) {
    handleLibraryError(quizEditPath(quizId), err, formData);
  }
  redirect(libraryBack(quizEditPath(quizId), formData));
}

export async function reorderQuizQuestionsAction(
  quizId: string,
  questions: QuizQuestion[],
  questionId: string,
  direction: "up" | "down",
  formData?: FormData,
) {
  const index = questions.findIndex((q) => q.id === questionId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= questions.length) return;

  const reordered = [...questions];
  [reordered[index], reordered[swapWith]] = [reordered[swapWith], reordered[index]];

  try {
    await apiFetch<void>(`/api/content/quizzes/${quizId}/questions/reorder`, {
      method: "PATCH",
      body: JSON.stringify(reordered.map((q, i) => ({ id: q.id, order: i }))),
    });
  } catch (err) {
    handleLibraryError(quizEditPath(quizId), err, formData);
  }
  redirect(libraryBack(quizEditPath(quizId), formData));
}
