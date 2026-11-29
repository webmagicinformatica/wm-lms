"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { deleteUserFromDrawerAction } from "@/app/admin/users/actions";
import { AdminUserAccountControls, AdminUserDangerZone } from "@/components/admin/admin-user-controls";
import {
  Badge,
  CartCard,
  EnrollmentsCard,
  OrdersCard,
  ProfileLinks,
  SectionCard,
  SubscriptionsCard,
} from "@/components/admin/user-detail-tabs";
import { CloseIcon, ExternalLinkIcon, MailIcon, PhoneIcon } from "@/components/ui/icons";
import { formatMoney } from "@/lib/format-money";
import { AdminUserDetail } from "@/lib/types";
import { RoleBadge } from "@/components/admin/admin-users-table";
import { AdminNotice } from "@/components/admin/admin-notice";
import { formatDate, initials } from "@/components/admin/user-format";

const TABS = ["Overview", "Enrollments", "Orders", "Subscription"] as const;
type Tab = (typeof TABS)[number];

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background p-3">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-0.5 text-lg font-semibold tabular-nums">{value}</div>
    </div>
  );
}

/**
 * Right-side user details panel for /admin/users?user=<id>. The URL param
 * makes it linkable; closing just drops the param (replace, so Back doesn't
 * reopen it). Modal: everything outside is `inert`, focus is trapped inside,
 * Escape closes, and focus returns to whatever opened it. Server Action
 * outcomes (?error / ?notice) render inside the dialog -- the list page's
 * own banner would be hidden behind it.
 */
export function AdminUserDrawer({
  user,
  isSelf,
  closeHref,
  selfHref,
  error,
  notice,
}: {
  user: AdminUserDetail;
  isSelf: boolean;
  /** The list URL without `user` -- where closing goes. */
  closeHref: string;
  /** The list URL with this drawer open -- where actions land afterwards. */
  selfHref: string;
  /** Outcome of the last drawer action, from the URL. */
  error?: string;
  notice?: string;
}) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [tab, setTab] = useState<Tab>("Overview");

  const close = useCallback(() => router.replace(closeHref, { scroll: false }), [router, closeHref]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Make everything outside the drawer inert (unfocusable, hidden from
    // assistive tech): mark the siblings of each ancestor up to <body>.
    const madeInert: Element[] = [];
    for (let node: Element | null = rootRef.current; node && node !== document.body; node = node.parentElement) {
      const parent: Element | null = node.parentElement;
      if (!parent) break;
      for (const sibling of Array.from(parent.children)) {
        if (sibling === node || sibling.hasAttribute("inert") || sibling.tagName === "SCRIPT") continue;
        sibling.setAttribute("inert", "");
        madeInert.push(sibling);
      }
    }
    return () => {
      for (const el of madeInert) el.removeAttribute("inert");
      document.body.style.overflow = previousOverflow;
      if (opener && document.contains(opener)) opener.focus();
    };
    // Re-run only when a different user is opened.
  }, [user.id]);

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== "Tab" || !panelRef.current) return;
    const focusables = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.offsetParent !== null,
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function onTabKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const index = TABS.indexOf(tab);
    const next = TABS[(index + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
    setTab(next);
    document.getElementById(`drawer-tab-${next}`)?.focus();
  }

  const sub = user.active_subscription;
  const titleId = "user-drawer-title";

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 flex justify-end">
      <div aria-hidden="true" className="absolute inset-0 bg-black/40" onClick={close} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className="relative flex h-full w-full max-w-xl flex-col border-l border-border bg-surface text-foreground shadow-2xl"
      >
        <div className="flex items-start gap-3 border-b border-border p-4 sm:p-5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent/20 text-base font-semibold">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={titleId} className="truncate text-lg font-semibold">
                {user.name}
              </h2>
              <RoleBadge role={user.role} />
              {isSelf && <Badge>You</Badge>}
            </div>
            <div className="mt-1 flex flex-col gap-0.5 text-sm text-muted">
              <span className="flex min-w-0 items-center gap-1.5">
                <MailIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{user.email}</span>
              </span>
              {user.phone_number && (
                <span className="flex items-center gap-1.5">
                  <PhoneIcon className="h-3.5 w-3.5 shrink-0" />
                  {user.phone_number}
                </span>
              )}
              <span>
                {user.auth_provider === "google" ? "Google sign-in" : "Password sign-in"} · joined{" "}
                {formatDate(user.created_at)}
              </span>
            </div>
            <Link
              href={`/admin/users/${user.id}`}
              className="mt-2 inline-flex items-center gap-1 text-sm font-medium underline underline-offset-2 hover:text-accent"
            >
              Open full page
              <ExternalLinkIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="Close user details"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {(error || notice) && (
          <div className="flex shrink-0 flex-col gap-2 border-b border-border p-4 sm:px-5">
            {error && <AdminNotice tone="error">{error}</AdminNotice>}
            {notice && <AdminNotice tone="success">{notice}</AdminNotice>}
          </div>
        )}

        <div
          role="tablist"
          aria-label="User sections"
          onKeyDown={onTabKeyDown}
          className="flex shrink-0 gap-1 overflow-x-auto border-b border-border px-2 sm:px-3"
        >
          {TABS.map((label) => {
            const active = tab === label;
            return (
              <button
                key={label}
                id={`drawer-tab-${label}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="drawer-tabpanel"
                tabIndex={active ? 0 : -1}
                onClick={() => setTab(label)}
                className={`-mb-px min-h-11 shrink-0 border-b-2 px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${
                  active ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div
          id="drawer-tabpanel"
          role="tabpanel"
          aria-labelledby={`drawer-tab-${tab}`}
          className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-5"
        >
          {tab === "Overview" && (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label="Lifetime spend" value={formatMoney(user.total_spent)} />
                <Stat label="Paid orders" value={String(user.orders_count)} />
                <Stat label="Courses" value={String(user.enrollments_count)} />
                <Stat label="Certificates" value={String(user.certificates_count)} />
              </div>

              <SectionCard title="Details">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                  <dt className="text-muted">Plan</dt>
                  <dd>
                    {sub ? (
                      <span className="flex flex-wrap items-center gap-1.5">
                        {sub.plan}
                        <Badge tone={sub.status === "ACTIVE" ? "green" : "amber"}>
                          {sub.status === "ACTIVE" ? "Active" : "Unpaid"}
                        </Badge>
                      </span>
                    ) : (
                      "—"
                    )}
                  </dd>
                  <dt className="text-muted">Premium access</dt>
                  <dd>{user.has_premium_access ? "Yes" : "No"}</dd>
                  <dt className="text-muted">Last active</dt>
                  <dd>{user.last_active_at ? formatDate(user.last_active_at) : "Never"}</dd>
                  <dt className="text-muted">Community</dt>
                  <dd>{user.community_banned ? <Badge tone="red">Banned</Badge> : "Allowed"}</dd>
                  <dt className="text-muted">Headline</dt>
                  <dd>{user.student_profile?.headline ?? "—"}</dd>
                </dl>
                {user.student_profile && (
                  <ProfileLinks
                    resumeUrl={user.student_profile.resume_url}
                    linkedinUrl={user.student_profile.linkedin_url}
                    portfolioUrl={user.student_profile.portfolio_url}
                  />
                )}
              </SectionCard>

              <SectionCard title="Account">
                <AdminUserAccountControls user={user} isSelf={isSelf} returnTo={selfHref} />
              </SectionCard>

              {!isSelf && (
                <AdminUserDangerZone
                  name={user.name}
                  email={user.email}
                  action={deleteUserFromDrawerAction.bind(null, user.id)}
                  returnTo={selfHref}
                />
              )}
            </>
          )}

          {tab === "Enrollments" && <EnrollmentsCard user={user} />}

          {tab === "Orders" && (
            <>
              <OrdersCard user={user} />
              <CartCard user={user} />
            </>
          )}

          {tab === "Subscription" && (
            <>
              <SectionCard title="Current subscription">
                {sub ? (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Badge tone={sub.status === "ACTIVE" ? "green" : "amber"}>
                      {sub.status === "ACTIVE" ? "Active" : "Unpaid"}
                    </Badge>
                    <span className="font-medium">{sub.plan}</span>
                    <span className="text-muted">
                      {sub.source}
                      {sub.current_period_end && ` · until ${formatDate(sub.current_period_end)}`}
                    </span>
                    <Link
                      href={`/admin/premium?q=${encodeURIComponent(user.email)}`}
                      className="ml-auto font-medium underline underline-offset-2 hover:text-accent"
                    >
                      Manage
                    </Link>
                  </div>
                ) : (
                  <p className="text-sm text-muted">No live subscription.</p>
                )}
              </SectionCard>
              <SubscriptionsCard user={user} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
