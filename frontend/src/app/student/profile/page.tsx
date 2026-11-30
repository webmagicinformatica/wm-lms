import Link from "next/link";
import { Suspense } from "react";

import { requireRole } from "@/lib/dal";
import { hasOldPlanPremiumPerks } from "@/lib/access";
import { apiFetch, apiFetchOrNull } from "@/lib/api-client";
import { getPremiumStatus } from "@/lib/premium-status";
import { getMySubscription, isSubscriptionActive, isSubscriptionPending, PLAN_LABELS } from "@/lib/subscription";
import { Certificate, NotificationPreferences, StudentProfile, User } from "@/lib/types";
import { formatTagNames } from "@/lib/tags";
import {
  updateProfileAction,
  updatePersonalDetailsAction,
  getStudentUploadUrlAction,
  changePasswordAction,
  updateNotificationPreferencesAction,
  sendTestNotificationAction,
} from "@/app/student/profile/actions";
import { cancelSubscriptionAction } from "@/app/pricing/actions";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { PushOptIn } from "@/components/push-opt-in";
import { GoogleIcon, InfoIcon, MailIcon } from "@/components/ui/icons";
import { ProfileFlash, ProfileTabs } from "@/app/student/profile/profile-tabs";
import { CareerDetailsForm } from "@/components/onboarding/career-details-form";
import type { OnboardingState } from "@/lib/onboarding";
import { ProfileStrengthCard, StrengthItem } from "@/app/student/profile/profile-strength-card";
import { PremiumSection } from "@/app/student/profile/premium-section";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";
const fieldClass = `min-h-11 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted ${focusRing}`;
const labelClass = "flex flex-col gap-1.5 text-sm font-medium";
const hintClass = "text-xs font-normal text-muted";
const cardClass = "flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6";
const primaryButton = `inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50 ${focusRing}`;
const ghostButton = `inline-flex min-h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground transition-colors hover:bg-background disabled:opacity-50 ${focusRing}`;

const DEFAULT_PREFERENCES: NotificationPreferences = {
  reminders_push: true,
  reminders_email: true,
  new_courses_push: true,
  announcements_push: true,
  premium_tips_email: true,
  premium_value_alerts: true,
  premium_expiry_reminders: true,
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

function buildStrengthItems(
  profile: StudentProfile | null,
  me: User,
  certificateCount: number,
  canAddCv: boolean,
): StrengthItem[] {
  const items: StrengthItem[] = [
    { label: "Profile photo", done: Boolean(profile?.avatar_url), href: "/student/profile" },
    { label: "Phone number", done: Boolean(me.phone_number), href: "/student/profile" },
    { label: "Headline", done: Boolean(profile?.headline), href: "/student/profile?tab=career" },
    { label: "Skills", done: Boolean(profile?.skills.length), href: "/student/profile?tab=career" },
    { label: "LinkedIn profile", done: Boolean(profile?.linkedin_url), href: "/student/profile?tab=career" },
    { label: "Portfolio link", done: Boolean(profile?.portfolio_url), href: "/student/profile?tab=career" },
  ];
  // CV upload is an old-plan perk (open to all while old plans are off; else a
  // live PREMIUM subscription, Premium Career pass included) -- only
  // count it for students who can add one.
  if (canAddCv) {
    items.push({ label: "CV uploaded", done: Boolean(profile?.resume_url), href: "/student/profile?tab=career" });
  }
  items.push({ label: "First certificate", done: certificateCount > 0, href: "/student/my-courses" });
  return items;
}

export default async function StudentProfilePage() {
  await requireRole("ADMIN", "STUDENT");
  const [profile, canAddCv, me, subscription, preferences, certificates, premium] = await Promise.all([
    apiFetchOrNull<StudentProfile>("/api/student/profile"),
    hasOldPlanPremiumPerks(),
    apiFetch<User>("/api/auth/me"),
    getMySubscription(),
    apiFetch<NotificationPreferences>("/api/me/notification-preferences").catch(() => DEFAULT_PREFERENCES),
    apiFetch<Certificate[]>("/api/student/certificates").catch(() => [] as Certificate[]),
    getPremiumStatus(),
  ]);
  // Premium email choices are shown to members (and to anyone whose pass
  // ended, so they can stop the "renew" reminders); never to admins.
  // While Premium is on sale, Account & security shows the Premium Career card
  // (pass or monthly auto-pay, P7-04) instead of the old-plan Subscription card.
  const premiumCard = Boolean(premium?.enabled && !premium.is_admin);
  const showPremiumPrefs = Boolean(premium?.enabled && !premium.is_admin && (premium.active || subscription?.plan === "PREMIUM"));
  // Premium members edit their onboarding answers (P4-01) under Career profile.
  const onboarding =
    premium?.enabled && premium.active
      ? await apiFetch<OnboardingState>("/api/premium/onboarding").catch(() => null)
      : null;
  const issuedCertificates = certificates.filter((c) => c.status === "ISSUED").length;
  const planLabel = subscription ? (PLAN_LABELS[subscription.plan] ?? subscription.plan) : null;
  const activeSubscription = subscription && isSubscriptionActive(subscription) ? subscription : null;
  const memberSince = me.created_at
    ? new Date(me.created_at).toLocaleDateString(undefined, { month: "short", year: "numeric" })
    : null;
  const strengthItems = buildStrengthItems(profile, me, issuedCertificates, canAddCv);

  const avatar = (size: string) =>
    profile?.avatar_url ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={profile.avatar_url}
        alt=""
        referrerPolicy="no-referrer"
        className={`${size} shrink-0 rounded-full border border-border object-cover`}
      />
    ) : (
      <span
        aria-hidden="true"
        className={`${size} flex shrink-0 items-center justify-center rounded-full bg-accent font-bold text-accent-foreground`}
      >
        {initials(me.name)}
      </span>
    );

  const profilePanel = (
    <form action={updatePersonalDetailsAction} className={cardClass}>
      <div>
        <h2 className="text-lg font-semibold">Personal details</h2>
        <p className="mt-1 text-sm text-muted">Shown on your certificates and community posts.</p>
      </div>

      <div role="group" aria-labelledby="profile-photo-label" className="flex flex-wrap items-center gap-4">
        {avatar("h-16 w-16 text-lg")}
        <div className="flex min-w-0 flex-col gap-2">
          <span id="profile-photo-label" className="text-sm font-medium">
            Profile photo
          </span>
          <input id="profile-avatar-url" type="hidden" name="avatar_url" defaultValue={profile?.avatar_url ?? ""} />
          <FileUploadField targetInputId="profile-avatar-url" kind="AVATAR" uploadAction={getStudentUploadUrlAction} />
          <span className={hintClass}>Square image works best. Save to apply a new photo.</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Full name
          <input name="name" required maxLength={255} autoComplete="name" defaultValue={me.name} className={fieldClass} />
        </label>
        <label className={labelClass}>
          Email
          <input type="email" value={me.email} readOnly aria-describedby="profile-email-hint" className={`${fieldClass} cursor-not-allowed bg-surface text-muted`} />
          <span id="profile-email-hint" className={hintClass}>
            Your sign-in email can&apos;t be changed here.
          </span>
        </label>
        <label className={labelClass}>
          Phone
          <input
            type="tel"
            name="phone_number"
            required
            autoComplete="tel"
            defaultValue={me.phone_number ?? ""}
            className={fieldClass}
          />
          <span className={hintClass}>Include your country code, e.g. +91.</span>
        </label>
        <input type="hidden" name="current_phone_number" value={me.phone_number ?? ""} />
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <button type="reset" className={ghostButton}>
          Discard
        </button>
        <SubmitButton className={primaryButton}>Save changes</SubmitButton>
      </div>
    </form>
  );

  const careerPanel = (
    <div className="flex flex-col gap-6">
      <form action={updateProfileAction} className={cardClass}>
        <div>
          <h2 className="text-lg font-semibold">Career profile</h2>
          <p className="mt-1 text-sm text-muted">
            This is what we share with recruiters who reach out looking for candidates.
          </p>
        </div>
        <label className={labelClass}>
          Headline
          <input
            name="headline"
            maxLength={255}
            defaultValue={profile?.headline ?? ""}
            placeholder="e.g. Aspiring Backend Engineer"
            className={fieldClass}
          />
          <span className={hintClass}>One line about what you do or want to do.</span>
        </label>
        <label className={labelClass}>
          Skills
          <input
            name="skills"
            placeholder="AWS, Kubernetes, Python"
            defaultValue={profile ? formatTagNames(profile.skills) : ""}
            className={fieldClass}
          />
          <span className={hintClass}>Separate skills with commas.</span>
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            LinkedIn URL
            <input
              type="url"
              name="linkedin_url"
              inputMode="url"
              autoComplete="url"
              defaultValue={profile?.linkedin_url ?? ""}
              placeholder="https://linkedin.com/in/..."
              className={fieldClass}
            />
          </label>
          <label className={labelClass}>
            Portfolio / GitHub URL
            <input
              type="url"
              name="portfolio_url"
              inputMode="url"
              defaultValue={profile?.portfolio_url ?? ""}
              placeholder="https://..."
              className={fieldClass}
            />
          </label>
        </div>

        <div className="flex flex-col gap-2 rounded-xl border border-border bg-background p-4">
          <label htmlFor="profile-resume-url" className="flex items-center gap-2 text-sm font-medium">
            CV / résumé URL
            {!canAddCv && (
              <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-semibold text-foreground">Premium</span>
            )}
          </label>
          <input
            id="profile-resume-url"
            type="url"
            name="resume_url"
            inputMode="url"
            defaultValue={profile?.resume_url ?? ""}
            placeholder="https://..."
            disabled={!canAddCv}
            className={`${fieldClass} disabled:cursor-not-allowed disabled:opacity-60`}
          />
          <input
            id="profile-resume-file-name"
            type="hidden"
            name="resume_file_name"
            defaultValue={profile?.resume_file_name ?? ""}
            disabled={!canAddCv}
          />
          {canAddCv ? (
            <>
              <FileUploadField
                targetInputId="profile-resume-url"
                fileNameInputId="profile-resume-file-name"
                kind="CV"
                uploadAction={getStudentUploadUrlAction}
              />
              {profile?.resume_file_name && (
                <p className={hintClass}>
                  Current file:{" "}
                  {profile.resume_url ? (
                    <a
                      href={profile.resume_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-foreground underline underline-offset-2"
                    >
                      {profile.resume_file_name}
                    </a>
                  ) : (
                    profile.resume_file_name
                  )}
                </p>
              )}
            </>
          ) : (
            <p className={hintClass}>
              Resume upload is a Premium perk.{" "}
              <Link href="/pricing" className="font-medium text-foreground underline underline-offset-2">
                Upgrade to Premium
              </Link>{" "}
              to add your resume and get discovered by recruiters.
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <SubmitButton className={primaryButton}>Save career profile</SubmitButton>
        </div>
      </form>
      {onboarding && <CareerDetailsForm initial={onboarding} />}
    </div>
  );

  const securityPanel = (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="password-heading" className={cardClass}>
        <div>
          <h2 id="password-heading" className="text-lg font-semibold">
            {me.has_password ? "Change password" : "Set a password"}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {me.has_password
              ? "Change the password you use to sign in."
              : "Your account currently signs in with Google only. Set a password below to also enable email sign-in."}
          </p>
        </div>
        <form action={changePasswordAction} className="flex flex-col gap-4">
          {/* Lets password managers file the new password under this account.
              Visually hidden rather than `hidden`: most managers skip
              display:none fields. Kept out of the tab order and a11y tree. */}
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={me.email}
            readOnly
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
          />
          {me.has_password && (
            <label className={labelClass}>
              Current password
              <input
                type="password"
                name="current_password"
                required
                autoComplete="current-password"
                className={fieldClass}
              />
            </label>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              New password
              <input
                type="password"
                name="new_password"
                required
                minLength={8}
                autoComplete="new-password"
                aria-describedby="new-password-hint"
                className={fieldClass}
              />
              <span id="new-password-hint" className={hintClass}>
                At least 8 characters.
              </span>
            </label>
            <label className={labelClass}>
              Confirm new password
              <input
                type="password"
                name="confirm_password"
                required
                minLength={8}
                autoComplete="new-password"
                className={fieldClass}
              />
            </label>
          </div>
          <div className="flex justify-end">
            <SubmitButton className={primaryButton} pendingLabel="Saving...">
              {me.has_password ? "Update password" : "Set password"}
            </SubmitButton>
          </div>
        </form>
      </section>

      <section aria-labelledby="signin-heading" className={cardClass}>
        <h2 id="signin-heading" className="text-lg font-semibold">
          Sign-in methods
        </h2>
        <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
          <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <span className="flex items-center gap-2">
              <MailIcon className="h-4 w-4 text-muted" />
              Email &amp; password · {me.email}
            </span>
            <SignInStatus on={me.has_password} />
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <span className="flex items-center gap-2">
              <GoogleIcon className="h-4 w-4" />
              Google
            </span>
            <SignInStatus on={Boolean(me.has_google)} />
          </li>
        </ul>
      </section>

      {premiumCard && premium ? (
        <PremiumSection premium={premium} />
      ) : (
      <section aria-labelledby="plan-heading" className={cardClass}>
        <h2 id="plan-heading" className="text-lg font-semibold">
          Subscription
        </h2>
        {activeSubscription ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-foreground">
              {planLabel} plan
              {activeSubscription.current_period_end
                ? `, renews ${new Date(activeSubscription.current_period_end).toLocaleDateString()}`
                : ""}
              .
            </p>
            <form action={cancelSubscriptionAction.bind(null, activeSubscription.id)}>
              <SubmitButton
                className={`inline-flex min-h-11 items-center rounded-lg border border-danger/50 px-4 text-sm font-semibold text-danger transition-colors hover:bg-danger/10 ${focusRing}`}
              >
                Cancel subscription
              </SubmitButton>
            </form>
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">You&apos;re on the free plan.</p>
            <Link href="/pricing" className={ghostButton}>
              See plans
            </Link>
          </div>
        )}
      </section>
      )}
    </div>
  );

  const notificationRows: {
    title: string;
    description: string;
    options: { name: keyof NotificationPreferences; label: string }[];
  }[] = [
    {
      title: "Study reminders",
      description: "A nudge when you haven't opened a lesson for a while. Email is used only when push isn't on.",
      options: [
        { name: "reminders_push", label: "Push" },
        { name: "reminders_email", label: "Email" },
      ],
    },
    {
      title: "New courses",
      description: "When a new course is published.",
      options: [{ name: "new_courses_push", label: "Push" }],
    },
    {
      title: "Announcements",
      description: "Occasional news from the WebMagic team.",
      options: [{ name: "announcements_push", label: "Push" }],
    },
  ];
  const premiumRows: typeof notificationRows = [
    {
      title: "Premium tips",
      description: "Three short emails in your first week: finish setup, add your CV, try a mock interview. Only for steps you haven't done.",
      options: [{ name: "premium_tips_email", label: "Email" }],
    },
    {
      title: "Job matches and follow-ups",
      description:
        "A new job that's a strong match: 80% or more of your skills, or one of your target roles (push, or email if push is off), a nudge a week after you apply, and skills to add to your CV when you finish a course.",
      options: [{ name: "premium_value_alerts", label: "On" }],
    },
    {
      title: "Pass expiry reminders",
      description:
        "7, 3 and 1 days before your pass ends, and when it has ended. Passes never renew by themselves; nothing is sent while monthly auto-pay is on.",
      options: [{ name: "premium_expiry_reminders", label: "Email" }],
    },
  ];
  const renderRows = (rows: typeof notificationRows) => (
    <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
      {rows.map((row) => (
        <li key={row.title}>
          <fieldset className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <legend className="sr-only">{row.title}</legend>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-semibold" aria-hidden="true">
                {row.title}
              </span>
              <span className="text-sm text-muted">{row.description}</span>
            </div>
            <div className="flex shrink-0 gap-4">
              {row.options.map((option) => (
                <label key={option.name} className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name={option.name}
                    defaultChecked={preferences[option.name] ?? true}
                    className={`h-4 w-4 accent-[var(--accent)] ${focusRing}`}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
        </li>
      ))}
    </ul>
  );

  const notificationsPanel = (
    <div className="flex flex-col gap-6">
      <form action={updateNotificationPreferencesAction} className={cardClass}>
        <div>
          <h2 className="text-lg font-semibold">What we notify you about</h2>
          <p className="mt-1 text-sm text-muted">Choose which notifications reach you, and how.</p>
        </div>
        {renderRows(notificationRows)}
        {showPremiumPrefs && (
          <div className="flex flex-col gap-3">
            <input type="hidden" name="premium_section" value="1" />
            <div>
              <h3 className="text-base font-semibold">Premium Career</h3>
              <p className="mt-0.5 text-sm text-muted">
                Your welcome email and receipts always arrive. We never send more than one Premium email a day, and
                never between 9 pm and 8 am.
              </p>
            </div>
            {renderRows(premiumRows)}
          </div>
        )}
        <div className="flex justify-end">
          <SubmitButton className={primaryButton}>Save preferences</SubmitButton>
        </div>
      </form>

      <section aria-labelledby="browser-push-heading" className={cardClass}>
        <div>
          <h2 id="browser-push-heading" className="text-lg font-semibold">
            Push on this browser
          </h2>
          <p className="mt-1 text-sm text-muted">
            Push notifications arrive only on browsers where you turned them on.
          </p>
        </div>
        <PushOptIn audience="student" variant="inline" />
        <form action={sendTestNotificationAction} className="flex justify-end">
          <SubmitButton className={ghostButton} pendingLabel="Sending...">
            Send test notification
          </SubmitButton>
        </form>
      </section>
    </div>
  );

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-center gap-4">
        {avatar("h-16 w-16 text-xl")}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">{me.name}</h1>
            {premiumCard ? (
              premium?.active && (
                <span className="rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-foreground">
                  {premium.name || "Premium Career"}
                </span>
              )
            ) : (
              activeSubscription && (
                <span className="rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-foreground">
                  {planLabel} plan
                </span>
              )
            )}
          </div>
          <p className="break-words text-sm text-muted">
            {[profile?.headline, me.email, memberSince ? `Member since ${memberSince}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>

      {/* Old monthly plans only: an unpaid Premium auto-pay checkout needs no clean-up. */}
      {subscription && !(premiumCard && subscription.plan === "PREMIUM") && isSubscriptionPending(subscription) && !isSubscriptionActive(subscription) && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-accent/50 bg-accent/10 p-4 text-sm sm:flex-row sm:items-center"
        >
          <InfoIcon className="h-5 w-5 shrink-0 text-foreground" />
          <p className="flex-1 text-foreground">
            You have a {planLabel} checkout that was started but never paid for.
          </p>
          <form action={cancelSubscriptionAction.bind(null, subscription.id)}>
            <SubmitButton className={ghostButton}>Cancel it</SubmitButton>
          </form>
        </div>
      )}

      {/* Client-rendered from ?error= / ?success= so the banner clears as
          soon as a tab switch drops those params from the URL. */}
      <Suspense>
        <ProfileFlash />
      </Suspense>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,48rem)_20rem]">
        <div className="min-w-0 max-w-3xl">
          <Suspense>
            <ProfileTabs
              panels={{
                profile: profilePanel,
                career: careerPanel,
                security: securityPanel,
                notifications: notificationsPanel,
              }}
            />
          </Suspense>
        </div>
        <aside aria-label="Profile completeness" className="flex flex-col gap-6 xl:sticky xl:top-6">
          <ProfileStrengthCard items={strengthItems} />
        </aside>
      </div>
    </main>
  );
}

function SignInStatus({ on }: { on: boolean }) {
  return on ? (
    <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-foreground">Connected</span>
  ) : (
    <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold text-muted">Not set up</span>
  );
}
