import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetchOrNotFound } from "@/lib/api-client";
import { AdminUserDetail } from "@/lib/types";
import { deleteUserAndRedirectAction, resetUserPasswordAction, resetUserTwoFactorAction } from "@/app/admin/users/actions";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { UserDetailTabs, Badge, ProfileLinks, SectionCard } from "@/components/admin/user-detail-tabs";
import { AdminResetPasswordForm } from "@/components/admin/admin-reset-password-form";
import { AdminUserAccountControls, AdminUserDangerZone } from "@/components/admin/admin-user-controls";
import { RoleBadge } from "@/components/admin/admin-users-table";
import { formatDate, initials } from "@/components/admin/user-format";
import { StatTile } from "@/components/admin/stat-tile";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminNotice } from "@/components/admin/admin-notice";
import { CalendarIcon, ClockIcon, MailIcon, PhoneIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format-money";

export default async function AdminUserDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; success?: string; notice?: string }>;
}) {
  const session = await requireRole("ADMIN");
  const { id } = await params;
  const { error, success, notice } = await searchParams;

  const user = await apiFetchOrNotFound<AdminUserDetail>(`/api/admin/users/${id}`);
  const isSelf = user.id === session.userId;
  const sub = user.active_subscription;
  const flash = success ?? notice;

  return (
    <AdminPage
      tabs={
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>People</li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/admin/users" className="underline-offset-2 hover:text-foreground hover:underline">
                Users
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span aria-current="page" className="font-medium text-foreground">
                {user.name}
              </span>
            </li>
          </ol>
        </nav>
      }
      title={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent/20 text-base font-semibold"
          >
            {initials(user.name)}
          </span>
          <span className="min-w-0 break-words">{user.name}</span>
          <span className="flex flex-wrap items-center gap-2 text-sm font-normal tracking-normal">
            <RoleBadge role={user.role} />
            {user.is_premium && (
              <Badge tone="green">
                <ShieldCheckIcon className="h-3 w-3" />
                Premium
              </Badge>
            )}
            {user.community_banned && <Badge tone="red">Community banned</Badge>}
            {isSelf && <Badge>You</Badge>}
          </span>
        </span>
      }
      description={
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          <span className="flex min-w-0 items-center gap-1.5">
            <MailIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="break-all">{user.email}</span>
          </span>
          {user.phone_number && (
            <span className="flex items-center gap-1.5">
              <PhoneIcon className="h-3.5 w-3.5" />
              {user.phone_number}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <CalendarIcon className="h-3.5 w-3.5" />
            Joined {formatDate(user.created_at)}
          </span>
          <span className="flex items-center gap-1.5">
            <ClockIcon className="h-3.5 w-3.5" />
            {user.last_active_at ? `Last active ${formatDate(user.last_active_at)}` : "Never active"}
          </span>
          <span>{user.auth_provider === "google" ? "Google sign-in" : "Password sign-in"}</span>
        </span>
      }
      actions={<AdminResetPasswordForm action={resetUserPasswordAction.bind(null, user.id)} />}
    >
      {error && <AdminNotice tone="error">{error}</AdminNotice>}
      {flash && <AdminNotice tone="success">{flash}</AdminNotice>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Active enrollments" value={String(user.enrollments_count)} />
        <StatTile label="Certificates" value={String(user.certificates_count)} />
        <StatTile label="Paid orders" value={String(user.orders_count)} />
        <StatTile label="Lifetime spend" value={formatMoney(user.total_spent)} />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <UserDetailTabs user={user} />
        </div>

        <aside aria-label="Account" className="flex flex-col gap-4">
          <SectionCard title="Subscription">
            {sub ? (
              <div className="flex flex-col gap-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{sub.plan}</span>
                  <Badge tone={sub.status === "ACTIVE" ? "green" : "amber"}>
                    {sub.status === "ACTIVE" ? "Active" : "Unpaid"}
                  </Badge>
                </div>
                <span className="text-muted">
                  {sub.source}
                  {sub.current_period_end && ` · until ${formatDate(sub.current_period_end)}`}
                </span>
              </div>
            ) : (
              <p className="text-sm text-muted">No live subscription.</p>
            )}
            <Link
              href={`/admin/premium?q=${encodeURIComponent(user.email)}`}
              className="w-fit text-sm font-medium underline underline-offset-2 hover:text-accent"
            >
              Manage Premium
            </Link>
          </SectionCard>

          {user.student_profile && (
            <SectionCard title="Profile">
              <p className="text-sm">{user.student_profile.headline ?? <span className="text-muted">No headline</span>}</p>
              <ProfileLinks
                resumeUrl={user.student_profile.resume_url}
                linkedinUrl={user.student_profile.linkedin_url}
                portfolioUrl={user.student_profile.portfolio_url}
              />
            </SectionCard>
          )}

          <SectionCard title="Account">
            <AdminUserAccountControls user={user} isSelf={isSelf} returnTo={`/admin/users/${user.id}`} />
          </SectionCard>

          {(user.role === "ADMIN" || user.role === "INSTRUCTOR" || user.two_factor_enabled) && (
            <SectionCard title="Two-step sign-in">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                {user.two_factor_enabled ? <Badge tone="green">On</Badge> : <Badge tone="amber">Off</Badge>}
                <span className="text-muted">
                  {user.two_factor_enabled
                    ? "Signs in with a code from an authenticator app."
                    : isSelf
                      ? "Set it up in Security."
                      : "They can set it up in their Security page."}
                </span>
              </div>
              {isSelf ? (
                <Link href="/admin/security" className="w-fit text-sm font-medium underline underline-offset-2 hover:text-accent">
                  Open Security
                </Link>
              ) : (
                user.two_factor_enabled && (
                  <form action={resetUserTwoFactorAction.bind(null, user.id)}>
                    <ConfirmSubmitButton
                      title={`Reset two-step sign-in for ${user.name}?`}
                      message="Only do this when you're sure it's really them (for example, they lost their phone and backup codes). Their next sign-in needs only their password; they should set two-step sign-in up again straight away."
                      confirmLabel="Reset two-step sign-in"
                      pendingLabel="Resetting..."
                    >
                      Reset two-step sign-in
                    </ConfirmSubmitButton>
                  </form>
                )
              )}
            </SectionCard>
          )}

          {!isSelf && (
            <AdminUserDangerZone name={user.name} email={user.email} action={deleteUserAndRedirectAction.bind(null, user.id)} />
          )}
        </aside>
      </div>
    </AdminPage>
  );
}
