"use client";

import { useEffect, useRef, useState } from "react";

import { submitLeadAction } from "@/app/classrooms/[slug]/actions";
import { PhoneNumberInput } from "@/components/auth/phone-number-input";
import { LeadFormPublic } from "@/lib/types";

const inputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none";

function LeadFormFields({ leadForm }: { leadForm: LeadFormPublic }) {
  return (
    <>
      {leadForm.fields
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((field) => {
          const commonProps = {
            id: `lead-field-${field.id}`,
            name: field.field_key,
            required: field.required,
            className: inputClass,
          };

          if (field.field_type === "TEXTAREA") {
            return (
              <div key={field.id} className="flex flex-col gap-1.5">
                <label htmlFor={commonProps.id} className="text-sm font-medium text-foreground">
                  {field.label}
                </label>
                <textarea {...commonProps} rows={3} />
              </div>
            );
          }

          if (field.field_type === "SELECT") {
            return (
              <div key={field.id} className="flex flex-col gap-1.5">
                <label htmlFor={commonProps.id} className="text-sm font-medium text-foreground">
                  {field.label}
                </label>
                <select {...commonProps} defaultValue="">
                  <option value="" disabled>
                    Select...
                  </option>
                  {(field.options ?? []).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          if (field.field_type === "CHECKBOX") {
            return (
              <label key={field.id} className="flex items-center gap-2 text-sm text-foreground">
                <input type="checkbox" name={field.field_key} required={field.required} className="h-4 w-4 rounded border-border" />
                {field.label}
              </label>
            );
          }

          if (field.field_type === "PHONE") {
            return (
              <PhoneNumberInput
                key={field.id}
                name={field.field_key}
                label={field.label}
                required={field.required}
              />
            );
          }

          const inputType = field.field_type === "EMAIL" ? "email" : "text";

          return (
            <div key={field.id} className="flex flex-col gap-1.5">
              <label htmlFor={commonProps.id} className="text-sm font-medium text-foreground">
                {field.label}
              </label>
              <input {...commonProps} type={inputType} />
            </div>
          );
        })}
    </>
  );
}

function triggerDownload(fileUrl: string, fileName: string) {
  const link = document.createElement("a");
  link.href = fileUrl;
  link.download = fileName;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function BrochureDownloadModal({
  classroomId,
  leadForm,
  fileUrl,
  fileName,
  buttonLabel,
  buttonClassName,
  buttonIcon,
}: {
  classroomId: string;
  leadForm: LeadFormPublic;
  fileUrl: string;
  fileName: string;
  buttonLabel: string;
  buttonClassName: string;
  buttonIcon?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const fieldKeys = leadForm.fields.map((f) => f.field_key);
    const result = await submitLeadAction(
      leadForm.id,
      classroomId,
      fieldKeys,
      { success: false, error: null },
      formData,
    );

    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }

    triggerDownload(fileUrl, fileName);
    setOpen(false);
    formRef.current?.reset();
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonClassName}>
        {buttonIcon}
        {buttonLabel}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={buttonLabel}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-surface p-6 shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-lg font-semibold text-foreground">{buttonLabel}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="text-muted hover:text-foreground"
              >
                ✕
              </button>
            </div>
            <p className="text-sm text-muted">Fill this in to start your download.</p>

            <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-3">
              <LeadFormFields leadForm={leadForm} />
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={pending}
                className="self-start rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover disabled:opacity-50"
              >
                {pending ? "Submitting..." : "Submit & Download"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
