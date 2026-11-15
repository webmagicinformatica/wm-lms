import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetchOrNotFound } from "@/lib/api-client";
import { AdminUserDetail } from "@/lib/types";
import { deleteUserAndRedirectAction, resetUserPasswordAction } from "@/app/admin/users/actions";
import { UserDetailTabs, Badge, ProfileLinks, SectionCard } from "@/components/admin/user-detail-tabs";
import { AdminResetPasswordForm } from "@/components/admin/admin-reset-password-form";
import { AdminUserAccountControls, AdminUserDangerZone } from "@/components/admin/admin-user-controls";
import { RoleBadge } from "@/components/admin/admin-users-table";
import { formatDate, initials } from "@/components/admin/user-format";
import { StatTile } from "@/components/admin/stat-tile";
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
    <main className="flex flex-1 flex-col gap-5 p-4 sm:p-6 lg:p-8">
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

      {error && (
        <div role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-800 dark:text-red-300">
          {error}
        </div>
      )}
      {flash && (
        <div role="status" className="rounded-md border border-green-500/40 bg-green-500/10 px-3 py-2 text-sm text-green-800 dark:text-green-300">
          {flash}
        </div>
      )}

      <header className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-surface p-5">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent/20 text-lg font-semibold">
            {initials(user.name)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{user.name}</h1>
              <RoleBadge role={user.role} />
              {user.has_premium_access && (
                <Badge tone="green">
                  <ShieldCheckIcon className="h-3 w-3" />
                  Premium
                </Badge>
              )}
              {user.community_banned && <Badge tone="red">Community banned</Badge>}
              {isSelf && <Badge>You</Badge>}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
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
            </div>
          </div>
        </div>
        <AdminResetPasswordForm action={resetUserPasswordAction.bind(null, user.id)} />
      </header>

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
            <Link href="/admin/subscriptions" className="w-fit text-sm font-medium underline underline-offset-2 hover:text-accent">
              Manage subscriptions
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

          {!isSelf && (
            <AdminUserDangerZone email={user.email} action={deleteUserAndRedirectAction.bind(null, user.id)} />
          )}
        </aside>
      </div>
    </main>
  );
}
