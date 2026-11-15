import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { hasPremiumAccess } from "@/lib/access";
import { apiFetch, apiFetchOrNull } from "@/lib/api-client";
import { getMySubscription, isSubscriptionActive, isSubscriptionPending, PLAN_LABELS } from "@/lib/subscription";
import { StudentProfile, User } from "@/lib/types";
import { formatTagNames } from "@/lib/tags";
import {
  updateProfileAction,
  getStudentUploadUrlAction,
  changePasswordAction,
} from "@/app/student/profile/actions";
import { cancelSubscriptionAction } from "@/app/pricing/actions";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { ProfileTabs } from "@/app/student/profile/profile-tabs";

const fieldClass = "rounded-md border border-border bg-surface px-3 py-2";

export default async function StudentProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string; tab?: string }>;
}) {
  await requireRole("ADMIN", "STUDENT");
  const { error, success, tab } = await searchParams;
  const [profile, isPremium, me, subscription] = await Promise.all([
    apiFetchOrNull<StudentProfile>("/api/student/profile"),
    hasPremiumAccess(),
    apiFetch<User>("/api/auth/me"),
    getMySubscription(),
  ]);

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      {/* Readable cap inside the full-width dashboard page. */}
      <div className="flex w-full max-w-3xl flex-col gap-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold">My Profile</h1>
            {subscription && isSubscriptionActive(subscription) && (
              <span className="rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent">
                {PLAN_LABELS[subscription.plan] ?? subscription.plan} Plan
              </span>
            )}
          </div>
          <p className="text-sm text-muted">
            Keep your details up to date — this is what we share with recruiters who reach out
            looking for candidates.
          </p>
        </div>

        {subscription && isSubscriptionPending(subscription) && !isSubscriptionActive(subscription) && (
          <div className="flex flex-col gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-foreground">
              You have a {PLAN_LABELS[subscription.plan] ?? subscription.plan} checkout that was started
              but never paid for.
            </p>
            <form action={cancelSubscriptionAction.bind(null, subscription.id)}>
              <SubmitButton className="rounded-md border border-amber-600 px-3 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-500/10 dark:text-amber-400">
                Cancel it
              </SubmitButton>
            </form>
          </div>
        )}
        {subscription && isSubscriptionActive(subscription) && (
          <div className="flex flex-col gap-2 rounded-md border border-border bg-surface p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-foreground">
              {PLAN_LABELS[subscription.plan] ?? subscription.plan} plan, billed monthly.
            </p>
            <form action={cancelSubscriptionAction.bind(null, subscription.id)}>
              <SubmitButton className="rounded-md border border-red-300 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-500/10">
                Cancel subscription
              </SubmitButton>
            </form>
          </div>
        )}

        {error && (
          <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">
            {success}
          </div>
        )}

        <ProfileTabs
          initialTab={tab === "security" ? "security" : "profile"}
          profile={
            <form action={updateProfileAction} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2 text-sm">
                Profile Photo
                <div className="flex items-center gap-3">
                  {profile?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatar_url}
                      alt="Profile photo"
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 rounded-full border border-border object-cover"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-full border border-border bg-surface" />
                  )}
                  <input
                    id="profile-avatar-url"
                    type="hidden"
                    name="avatar_url"
                    defaultValue={profile?.avatar_url ?? ""}
                  />
                  <FileUploadField
                    targetInputId="profile-avatar-url"
                    kind="AVATAR"
                    uploadAction={getStudentUploadUrlAction}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                <div className="flex flex-col gap-1 text-sm sm:col-span-2">
                  <span className="flex items-center gap-2">
                    CV / Resume URL
                    {!isPremium && (
                      <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                        Premium
                      </span>
                    )}
                  </span>
                  <input
                    id="profile-resume-url"
                    name="resume_url"
                    defaultValue={profile?.resume_url ?? ""}
                    placeholder="https://..."
                    disabled={!isPremium}
                    className={`${fieldClass} disabled:cursor-not-allowed disabled:opacity-50`}
                  />
                </div>
              </div>
              <input
                id="profile-resume-file-name"
                type="hidden"
                name="resume_file_name"
                defaultValue={profile?.resume_file_name ?? ""}
              />
              {isPremium ? (
                <>
                  <FileUploadField
                    targetInputId="profile-resume-url"
                    fileNameInputId="profile-resume-file-name"
                    kind="CV"
                    uploadAction={getStudentUploadUrlAction}
                  />
                  {profile?.resume_file_name && (
                    <p className="text-xs text-muted">Current file: {profile.resume_file_name}</p>
                  )}
                </>
              ) : (
                <p className="text-xs text-muted">
                  Resume upload is a Premium perk.{" "}
                  <Link href="/pricing" className="text-accent hover:underline">
                    Upgrade to Premium
                  </Link>{" "}
                  to add your resume and get discovered by recruiters.
                </p>
              )}
              <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                Save
              </SubmitButton>
            </form>
          }
          security={
            <div className="max-w-xl">
              <p className="mb-4 text-sm text-muted">
                {me.has_password
                  ? "Change the password you use to sign in."
                  : "Your account currently signs in with Google only. Set a password below to also enable email sign-in."}
              </p>
              <form action={changePasswordAction} className="flex flex-col gap-3">
                {me.has_password && (
                  <label className="flex flex-col gap-1 text-sm">
                    Current Password
                    <input
                      type="password"
                      name="current_password"
                      required
                      className={fieldClass}
                    />
                  </label>
                )}
                <label className="flex flex-col gap-1 text-sm">
                  New Password
                  <input
                    type="password"
                    name="new_password"
                    required
                    minLength={8}
                    className={fieldClass}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Confirm New Password
                  <input
                    type="password"
                    name="confirm_password"
                    required
                    minLength={8}
                    className={fieldClass}
                  />
                </label>
                <SubmitButton
                  className="mt-2 w-fit rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
                  pendingLabel="Saving..."
                >
                  {me.has_password ? "Update Password" : "Set Password"}
                </SubmitButton>
              </form>
            </div>
          }
        />
      </div>
    </main>
  );
}
