import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetchOrNotFound } from "@/lib/api-client";
import { AdminUserDetail } from "@/lib/types";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { deleteUserAndRedirectAction, resetUserPasswordAction } from "@/app/admin/users/actions";
import { UserDetailTabs } from "@/components/admin/user-detail-tabs";
import { AdminResetPasswordForm } from "@/components/admin/admin-reset-password-form";
import { CalendarIcon, MailIcon, PhoneIcon, ShieldCheckIcon } from "@/components/ui/icons";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  const letters = parts.length > 1 ? [parts[0][0], parts[parts.length - 1][0]] : [parts[0]?.[0] ?? "?"];
  return letters.join("").toUpperCase();
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 rounded-md border border-border bg-surface p-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-0.5 text-xl font-semibold">{value}</div>
    </div>
  );
}

export default async function AdminUserDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireRole("ADMIN");
  const { id } = await params;
  const { error } = await searchParams;

  const user = await apiFetchOrNotFound<AdminUserDetail>(`/api/admin/users/${id}`);
  const isSelf = user.id === session.userId;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-8">
      <Link href="/admin/users" className="w-fit text-sm text-muted hover:underline">
        ← All users
      </Link>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-border bg-surface p-5">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent/15 text-lg font-semibold text-accent">
            {initials(user.name)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold">{user.name}</h1>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  user.role === "ADMIN"
                    ? "bg-purple-100 text-purple-800"
                    : user.role === "INSTRUCTOR"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-background text-muted"
                }`}
              >
                {user.role}
              </span>
              {user.has_premium_access && (
                <span className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                  <ShieldCheckIcon className="h-3 w-3" />
                  Premium
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
              <span className="flex items-center gap-1.5">
                <MailIcon className="h-3.5 w-3.5" />
                {user.email}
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
              <span className="capitalize">{user.auth_provider === "google" ? "Google sign-in" : "Password sign-in"}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <AdminResetPasswordForm action={resetUserPasswordAction.bind(null, user.id)} />
          {!isSelf && (
            <form action={deleteUserAndRedirectAction.bind(null, user.id)}>
              <ConfirmSubmitButton
                className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-600 hover:bg-red-500/10"
                title={`Delete ${user.name}?`}
                message="Their account is permanently removed. This cannot be undone."
                confirmText={user.email}
                confirmLabel="Delete user"
              >
                Delete user
              </ConfirmSubmitButton>
            </form>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <StatTile label="Active enrollments" value={String(user.enrollments_count)} />
        <StatTile label="Certificates" value={String(user.certificates_count)} />
        <StatTile label="Paid orders" value={String(user.orders_count)} />
        <StatTile label="Lifetime spend" value={`₹${user.total_spent}`} />
      </div>

      <UserDetailTabs user={user} />
    </main>
  );
}
