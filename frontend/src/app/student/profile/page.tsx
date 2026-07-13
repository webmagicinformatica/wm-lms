import { requirePremiumAccess } from "@/lib/access";
import { apiFetchOrNull } from "@/lib/api-client";
import { StudentProfile } from "@/lib/types";
import { formatTagNames } from "@/lib/tags";
import { updateProfileAction, getStudentUploadUrlAction } from "@/app/student/profile/actions";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { SubmitButton } from "@/components/ui/submit-button";

const fieldClass = "rounded-md border border-border bg-surface px-3 py-2";

export default async function StudentProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requirePremiumAccess();
  const { error } = await searchParams;
  const profile = await apiFetchOrNull<StudentProfile>("/api/student/profile");

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 p-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">My Profile</h1>
        <p className="text-sm text-muted">
          Keep your CV and skills up to date — this is what we share with recruiters who reach out
          looking for candidates.
        </p>
      </div>
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <form action={updateProfileAction} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Headline
          <input
            name="headline"
            defaultValue={profile?.headline ?? ""}
            placeholder="e.g. Aspiring Backend Engineer"
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Skills
          <input
            name="skills"
            placeholder="comma, separated, skills"
            defaultValue={profile ? formatTagNames(profile.skills) : ""}
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          LinkedIn URL
          <input
            name="linkedin_url"
            defaultValue={profile?.linkedin_url ?? ""}
            placeholder="https://linkedin.com/in/..."
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Portfolio URL
          <input
            name="portfolio_url"
            defaultValue={profile?.portfolio_url ?? ""}
            placeholder="https://..."
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          CV / Resume URL
          <input
            id="profile-resume-url"
            name="resume_url"
            defaultValue={profile?.resume_url ?? ""}
            placeholder="https://..."
            className={fieldClass}
          />
        </label>
        <input
          id="profile-resume-file-name"
          type="hidden"
          name="resume_file_name"
          defaultValue={profile?.resume_file_name ?? ""}
        />
        <FileUploadField
          targetInputId="profile-resume-url"
          fileNameInputId="profile-resume-file-name"
          kind="CV"
          uploadAction={getStudentUploadUrlAction}
        />
        {profile?.resume_file_name && (
          <p className="text-xs text-muted">Current file: {profile.resume_file_name}</p>
        )}
        <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Save
        </SubmitButton>
      </form>
    </main>
  );
}
