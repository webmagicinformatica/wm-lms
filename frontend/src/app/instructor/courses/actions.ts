"use server";

import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import {
  AttachedLesson,
  AttachedQuiz,
  Course,
  Lab,
  Lesson,
  LessonType,
  Quiz,
  Section,
  UploadKind,
  UploadResponse,
} from "@/lib/types";
import { parseTagNames } from "@/lib/tags";
import { readCourseReturnTo, withErrorParam, withoutErrorParam } from "@/lib/editor-return";

function editPath(courseId: string) {
  return `/instructor/courses/${courseId}/edit`;
}

/**
 * Where to land after an action: the editor URL the submitting form put in
 * its hidden `return_to` field (so the current tab / selected curriculum item
 * survive the round-trip), or the bare editor. Bound actions used as a form
 * `action` receive the FormData as their last argument, which is why most
 * actions below take an optional trailing `formData`.
 */
function backTo(courseId: string, formData?: FormData) {
  return withoutErrorParam(readCourseReturnTo(formData, courseId));
}

/** The editor with one curriculum item selected (e.g. right after creating it). */
function curriculumItemPath(courseId: string, item: string) {
  return `${editPath(courseId)}?tab=curriculum&item=${encodeURIComponent(item)}`;
}

/**
 * Every mutating action below can hit a real backend validation error. Left
 * uncaught, that throws through the Server Action and Next renders its
 * generic "This page couldn't load" crash screen instead of the app. Route
 * failures back to the edit page with a friendly message via a redirect
 * instead of letting them propagate.
 */
function handleActionError(courseId: string, err: unknown, formData?: FormData): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(withErrorParam(readCourseReturnTo(formData, courseId), message));
}

// --- Course ---

export async function createCourseAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  const course = await apiFetch<Course>("/api/courses", {
    method: "POST",
    body: JSON.stringify({ title }),
  });

  redirect(editPath(course.id));
}

function parseLines(raw: FormDataEntryValue | null): string[] {
  return String(raw ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export async function updateCourseAction(courseId: string, formData: FormData) {
  const categoryId = String(formData.get("category_id") ?? "");
  const payload = {
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? "") || null,
    price: String(formData.get("price") ?? "0"),
    currency: String(formData.get("currency") ?? "INR"),
    thumbnail_url: String(formData.get("thumbnail_url") ?? "") || null,
    category_id: categoryId || null,
    tag_names: parseTagNames(String(formData.get("tags") ?? "")),
    tool_names: parseTagNames(String(formData.get("tools") ?? "")),
    cert_names: parseTagNames(String(formData.get("certs") ?? "")),
    included_in_subscription: formData.get("included_in_subscription") === "on",
    certificate_enabled: formData.get("certificate_enabled") === "on",
    highlights: parseLines(formData.get("highlights")),
    // Only sent when the form has the field, so other forms don't wipe it.
    ...(formData.has("includes") ? { includes: parseLines(formData.get("includes")) } : {}),
    who_this_is_for: parseLines(formData.get("who_this_is_for")),
    prerequisites: parseLines(formData.get("prerequisites")),
    learning_outcomes: parseLines(formData.get("learning_outcomes")),
    // SEO tab. Only sent when the form has the fields, so an older/partial
    // form can't blank them out.
    ...(formData.has("seo_title")
      ? { seo_title: String(formData.get("seo_title") ?? "").trim() || null }
      : {}),
    ...(formData.has("seo_description")
      ? { seo_description: String(formData.get("seo_description") ?? "").trim() || null }
      : {}),
  };

  try {
    await apiFetch<Course>(`/api/courses/${courseId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }

  redirect(backTo(courseId, formData));
}

export async function publishCourseAction(
  courseId: string,
  status: "DRAFT" | "PUBLISHED" | "COMING_SOON",
  formData?: FormData,
) {
  try {
    await apiFetch<Course>(`/api/courses/${courseId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }
  // redirect (not revalidatePath) so a stale ?error= from a prior failed
  // attempt is cleared once this one succeeds.
  redirect(backTo(courseId, formData));
}

export async function deleteCourseAction(courseId: string) {
  try {
    await apiFetch<void>(`/api/courses/${courseId}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(courseId, err);
  }
  redirect("/instructor/courses");
}

// --- Sections ---

export async function createSectionAction(courseId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  try {
    await apiFetch<Section>(`/api/courses/${courseId}/sections`, {
      method: "POST",
      body: JSON.stringify({ title }),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }

  redirect(backTo(courseId, formData));
}

export async function renameSectionAction(courseId: string, sectionId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  try {
    await apiFetch<Section>(`/api/sections/${sectionId}`, {
      method: "PATCH",
      body: JSON.stringify({ title }),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }

  redirect(backTo(courseId, formData));
}

export async function deleteSectionAction(courseId: string, sectionId: string, formData?: FormData) {
  try {
    await apiFetch<void>(`/api/sections/${sectionId}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }
  redirect(backTo(courseId, formData));
}

/**
 * Drag-and-drop reorder of whole sections: same endpoint moveSectionAction
 * uses, but with the complete new order instead of a one-step swap.
 */
export async function reorderSectionsAction(courseId: string, sectionIds: string[], returnTo?: string) {
  const formData = new FormData();
  if (returnTo) formData.set("return_to", returnTo);
  try {
    await apiFetch<void>(`/api/courses/${courseId}/sections/reorder`, {
      method: "PATCH",
      body: JSON.stringify(sectionIds.map((id, i) => ({ id, order: i }))),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }
  redirect(backTo(courseId, formData));
}

export async function moveSectionAction(
  courseId: string,
  sections: Section[],
  sectionId: string,
  direction: "up" | "down",
  formData?: FormData,
) {
  const index = sections.findIndex((s) => s.id === sectionId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= sections.length) return;

  const items = [...sections];
  [items[index], items[swapWith]] = [items[swapWith], items[index]];

  try {
    await apiFetch<void>(`/api/courses/${courseId}/sections/reorder`, {
      method: "PATCH",
      body: JSON.stringify(items.map((s, i) => ({ id: s.id, order: i }))),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }

  redirect(backTo(courseId, formData));
}

// --- Lessons ---

export async function createLessonAction(courseId: string, sectionId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  const videoUrl = String(formData.get("video_url") ?? "").trim() || null;
  const bodyContent = String(formData.get("body_content") ?? "").trim() || null;
  // `type` still records the primary format for badges/legacy consumers, but
  // a lesson can carry both fields at once — video plus written notes.
  const type: LessonType = videoUrl ? "VIDEO" : "TEXT";

  const payload: Record<string, unknown> = { title, type };
  if (videoUrl) {
    payload.video_url = videoUrl;
    payload.video_provider = "YOUTUBE";
  }
  if (bodyContent) {
    payload.body_content = bodyContent;
  }
  payload.is_preview = formData.get("is_preview") === "on";

  let lesson: Lesson;
  try {
    lesson = await apiFetch<Lesson>(`/api/sections/${sectionId}/lessons`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }

  // Land on the new lesson in the editor's Curriculum pane.
  redirect(curriculumItemPath(courseId, `lesson:${lesson.id}`));
}

export async function attachLessonAction(courseId: string, sectionId: string, formData: FormData) {
  const lessonId = String(formData.get("lesson_id") ?? "");
  if (!lessonId) return;

  try {
    await apiFetch<Lesson>(`/api/sections/${sectionId}/lessons/attach`, {
      method: "POST",
      body: JSON.stringify({ lesson_id: lessonId, order: 0 }),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }

  redirect(curriculumItemPath(courseId, `lesson:${lessonId}`));
}

export async function deleteLessonAction(
  courseId: string,
  sectionId: string,
  lessonId: string,
  formData?: FormData,
) {
  try {
    await apiFetch<void>(`/api/sections/${sectionId}/lessons/${lessonId}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }
  redirect(backTo(courseId, formData));
}

export async function moveLessonAction(
  courseId: string,
  sectionId: string,
  lessons: AttachedLesson[],
  lessonId: string,
  direction: "up" | "down",
) {
  const index = lessons.findIndex((l) => l.id === lessonId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= lessons.length) return;

  const items = [...lessons];
  [items[index], items[swapWith]] = [items[swapWith], items[index]];

  try {
    await apiFetch<void>(`/api/sections/${sectionId}/lessons/reorder`, {
      method: "PATCH",
      body: JSON.stringify(items.map((l, i) => ({ id: l.id, order: i }))),
    });
  } catch (err) {
    handleActionError(courseId, err);
  }

  redirect(editPath(courseId));
}

// --- Quizzes ---
// Section-scoped, same standalone-content pattern as Lessons above. Creating
// one here just gives it a title and attaches it -- questions get authored
// in the course editor's Curriculum pane for the quiz (or on its
// content-library page), so create lands on that pane with the quiz selected.

export async function createQuizAction(courseId: string, sectionId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  let quiz: Quiz;
  try {
    quiz = await apiFetch<Quiz>(`/api/sections/${sectionId}/quizzes`, {
      method: "POST",
      body: JSON.stringify({ title, description: null, order: 0 }),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }

  // Questions are authored in the editor's Curriculum pane for the new quiz.
  redirect(curriculumItemPath(courseId, `quiz:${quiz.id}`));
}

export async function attachQuizAction(courseId: string, sectionId: string, formData: FormData) {
  const quizId = String(formData.get("quiz_id") ?? "");
  if (!quizId) return;

  try {
    await apiFetch<Quiz>(`/api/sections/${sectionId}/quizzes/attach`, {
      method: "POST",
      body: JSON.stringify({ quiz_id: quizId, order: 0 }),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }

  redirect(curriculumItemPath(courseId, `quiz:${quizId}`));
}

export async function deleteQuizAction(
  courseId: string,
  sectionId: string,
  quizId: string,
  formData?: FormData,
) {
  try {
    await apiFetch<void>(`/api/sections/${sectionId}/quizzes/${quizId}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }
  redirect(backTo(courseId, formData));
}

export async function moveQuizAction(
  courseId: string,
  sectionId: string,
  quizzes: AttachedQuiz[],
  quizId: string,
  direction: "up" | "down",
) {
  const index = quizzes.findIndex((q) => q.id === quizId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= quizzes.length) return;

  const items = [...quizzes];
  [items[index], items[swapWith]] = [items[swapWith], items[index]];

  try {
    await apiFetch<void>(`/api/sections/${sectionId}/quizzes/reorder`, {
      method: "PATCH",
      body: JSON.stringify(items.map((q, i) => ({ id: q.id, order: i }))),
    });
  } catch (err) {
    handleActionError(courseId, err);
  }

  redirect(editPath(courseId));
}

// --- Labs ---

export async function createLabAction(courseId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const sectionId = String(formData.get("section_id") ?? "");
  const videoUrl = String(formData.get("video_url") ?? "").trim() || null;

  const payload: Record<string, unknown> = {
    title,
    description: String(formData.get("description") ?? "").trim() || null,
    section_id: sectionId || null,
  };
  if (videoUrl) {
    payload.video_url = videoUrl;
    payload.video_provider = "YOUTUBE";
  }

  let lab: Lab;
  try {
    lab = await apiFetch<Lab>(`/api/courses/${courseId}/labs`, { method: "POST", body: JSON.stringify(payload) });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }

  redirect(curriculumItemPath(courseId, `lab:${lab.id}`));
}

export async function attachLabAction(courseId: string, formData: FormData) {
  const labId = String(formData.get("lab_id") ?? "");
  if (!labId) return;
  const sectionId = String(formData.get("section_id") ?? "");

  try {
    await apiFetch<Lab>(`/api/courses/${courseId}/labs/attach`, {
      method: "POST",
      body: JSON.stringify({ lab_id: labId, section_id: sectionId || null, order: 0 }),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }

  redirect(curriculumItemPath(courseId, `lab:${labId}`));
}

export async function deleteLabAction(courseId: string, labId: string, formData?: FormData) {
  try {
    await apiFetch<void>(`/api/courses/${courseId}/labs/${labId}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }
  redirect(backTo(courseId, formData));
}

// --- Reference documents ---
// Reference docs are no longer attachable to a section directly from the
// course editor (see AddContentControl) -- this only detaches ones that were
// already attached before that change, or via the content library.

export async function deleteReferenceDocAction(courseId: string, docId: string, formData?: FormData) {
  try {
    await apiFetch<void>(`/api/courses/${courseId}/reference-docs/${docId}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }
  redirect(backTo(courseId, formData));
}

// --- Uploads ---

export async function getUploadUrlAction(
  fileName: string,
  contentType: string,
  kind: UploadKind = "LAB_FILE",
) {
  return apiFetch<UploadResponse>("/api/uploads/presign", {
    method: "POST",
    body: JSON.stringify({ file_name: fileName, content_type: contentType, kind }),
  });
}

// --- Mixed section order ---
// Lessons, quizzes and labs share one order space within a section (see
// lib/curriculum.ts sectionEntries). Moving any item swaps it with its
// neighbour of whatever type, then renumbers the whole section 0..n-1 in one
// call, so the interleaving (lab after its lecture, quiz last) survives.

export type SectionContentRef = { kind: "lesson" | "quiz" | "lab"; id: string };

export async function moveSectionContentAction(
  courseId: string,
  sectionId: string,
  entries: SectionContentRef[],
  index: number,
  direction: "up" | "down",
  formData?: FormData,
) {
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || index >= entries.length || swapWith < 0 || swapWith >= entries.length) return;

  const items = [...entries];
  [items[index], items[swapWith]] = [items[swapWith], items[index]];

  try {
    await apiFetch<void>(`/api/sections/${sectionId}/contents/reorder`, {
      method: "PATCH",
      body: JSON.stringify(items.map((item, i) => ({ kind: item.kind, id: item.id, order: i }))),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }

  redirect(backTo(courseId, formData));
}

/**
 * Drag-and-drop reorder within one section: the complete new order of its
 * lessons/quizzes/labs, sent to the same endpoint moveSectionContentAction uses.
 */
export async function reorderSectionContentAction(
  courseId: string,
  sectionId: string,
  entries: SectionContentRef[],
  returnTo?: string,
) {
  const formData = new FormData();
  if (returnTo) formData.set("return_to", returnTo);
  try {
    await apiFetch<void>(`/api/sections/${sectionId}/contents/reorder`, {
      method: "PATCH",
      body: JSON.stringify(entries.map((item, i) => ({ kind: item.kind, id: item.id, order: i }))),
    });
  } catch (err) {
    handleActionError(courseId, err, formData);
  }
  redirect(backTo(courseId, formData));
}
