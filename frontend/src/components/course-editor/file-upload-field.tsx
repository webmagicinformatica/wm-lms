"use client";

import { useId, useRef, useState } from "react";

import { getUploadUrlAction } from "@/app/instructor/courses/actions";
import { UploadKind, UploadResponse } from "@/lib/types";
import { CheckCircleIcon, UploadIcon, XCircleIcon } from "@/components/ui/icons";

const MAX_MEDIA_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"]);
const IMAGE_TYPES_LABEL = "JPG, PNG, WEBP, GIF, SVG";

const DOCUMENT_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);
const DOCUMENT_TYPES_LABEL = "PDF, DOC, DOCX, PPT, PPTX";

// Kinds with a fixed, known purpose get a 10 MB size cap and a content-type
// allowlist matching that purpose. LAB_FILE and LESSON_RESOURCE stay
// unrestricted since they can legitimately be code archives, videos, or
// other arbitrary formats.
const IMAGE_KINDS = new Set<UploadKind>([
  "THUMBNAIL",
  "TOOL_ICON",
  "TESTIMONIAL_PHOTO",
  "MILESTONE_ICON",
  "ACHIEVEMENT_ICON",
  "AVATAR",
]);
const DOCUMENT_KINDS = new Set<UploadKind>(["CV", "REFERENCE_DOC", "CLASSROOM_BROCHURE"]);

function allowedTypesFor(kind: UploadKind): { types: Set<string>; label: string } | null {
  if (IMAGE_KINDS.has(kind)) return { types: IMAGE_TYPES, label: IMAGE_TYPES_LABEL };
  if (DOCUMENT_KINDS.has(kind)) return { types: DOCUMENT_TYPES, label: DOCUMENT_TYPES_LABEL };
  return null;
}

/**
 * Uploads a file directly to Azure Blob Storage via a backend-issued SAS
 * URL, then fills the given text input (by id) with the resulting public
 * blob URL. Manual entry into that same input remains available — this is
 * a progressive enhancement, not a replacement, since it depends on Azure
 * Storage credentials being configured (not available in local dev).
 */
export function FileUploadField({
  targetInputId,
  fileNameInputId,
  kind = "LAB_FILE",
  uploadAction = getUploadUrlAction,
}: {
  targetInputId: string;
  /** Optional second hidden input (by id) to fill with the original file name. */
  fileNameInputId?: string;
  kind?: UploadKind;
  /** Defaults to the instructor content-library presign action; pass a
   * role-scoped equivalent (e.g. the student profile's CV presign action)
   * so callers outside instructor/ don't have to import from that module. */
  uploadAction?: (fileName: string, contentType: string, kind: UploadKind) => Promise<UploadResponse>;
}) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "done" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const allowed = allowedTypesFor(kind);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (allowed) {
      if (!allowed.types.has(file.type)) {
        setStatus("error");
        setErrorMessage(`Unsupported file type. Allowed: ${allowed.label}.`);
        event.target.value = "";
        return;
      }
      if (file.size > MAX_MEDIA_FILE_SIZE) {
        setStatus("error");
        setErrorMessage("File exceeds the 10 MB size limit.");
        event.target.value = "";
        return;
      }
    }

    setStatus("uploading");
    setErrorMessage(null);
    try {
      const { upload_url, blob_url } = await uploadAction(file.name, file.type, kind);
      const putResponse = await fetch(upload_url, {
        method: "PUT",
        headers: {
          "x-ms-blob-type": "BlockBlob",
          "x-ms-blob-content-type": file.type,
        },
        body: file,
      });
      if (!putResponse.ok) throw new Error("Upload failed");

      const targetInput = document.getElementById(targetInputId) as HTMLInputElement | null;
      if (targetInput) targetInput.value = blob_url;
      if (fileNameInputId) {
        const fileNameInput = document.getElementById(fileNameInputId) as HTMLInputElement | null;
        if (fileNameInput) fileNameInput.value = file.name;
      }
      setStatus("done");
    } catch {
      setStatus("error");
      setErrorMessage("Upload failed.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const isUploading = status === "uploading";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept={allowed ? Array.from(allowed.types).join(",") : undefined}
        onChange={handleFileChange}
        disabled={isUploading}
        className="sr-only"
      />
      <label
        htmlFor={inputId}
        className={`inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-accent hover:text-foreground ${
          isUploading ? "pointer-events-none opacity-60" : "cursor-pointer"
        }`}
      >
        {isUploading ? (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          <UploadIcon />
        )}
        {isUploading ? "Uploading…" : "Upload file"}
      </label>
      {status === "done" && (
        <span className="inline-flex items-center gap-1 text-xs text-green-600">
          <CheckCircleIcon className="h-3.5 w-3.5" />
          Uploaded
        </span>
      )}
      {status === "error" && (
        <span className="inline-flex items-center gap-1 text-xs text-red-600">
          <XCircleIcon className="h-3.5 w-3.5" />
          {errorMessage ?? "Upload failed"}
        </span>
      )}
    </div>
  );
}
