"use client";

import { useState } from "react";

import { AdminUserDetail } from "@/lib/types";
import {
  BookOpenIcon,
  BriefcaseIcon,
  CartIcon,
  QuizIcon,
  RouteIcon,
  TrophyIcon,
} from "@/components/ui/icons";
import { formatMoney } from "@/lib/format-money";
import { formatDate } from "@/components/admin/user-format";
import { progressSummary } from "@/lib/course-items";

function formatDateTime(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function Bar({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="flex items-center gap-2">
      <div
        className="h-1.5 w-24 overflow-hidden rounded-full bg-background"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progress"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${clamped}%` }} />
      </div>
      <span className="text-xs tabular-nums text-muted">{clamped}%</span>
    </div>
  );
}

export type BadgeTone = "neutral" | "green" | "red" | "amber" | "blue" | "accent";

// Tinted fills + strong text per theme so every tone keeps >= 4.5:1 contrast
// on both the light and the dark surface.
const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "border border-border bg-background text-muted",
  green: "bg-success/15 text-success",
  red: "bg-danger/15 text-danger",
  amber: "bg-warning/15 text-warning",
  blue: "bg-sky-500/15 text-sky-900 dark:text-sky-300",
  accent: "bg-accent/20 text-foreground",
};

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: BadgeTone }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]}`}>
      {children}
    </span>
  );
}

export function SectionCard({
  title,
  count,
  action,
  children,
}: {
  title: string;
  count?: number;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action ?? (count !== undefined && <span className="text-xs text-muted">{count} total</span>)}
      </div>
      {children}
    </section>
  );
}

const TH = "py-1.5 pr-3 font-medium";

export function EnrollmentsCard({ user }: { user: AdminUserDetail }) {
  return (
    <SectionCard title="Course enrollments & completeness" count={user.enrollments.length}>
      {user.enrollments.length === 0 ? (
        <p className="text-sm text-muted">No enrollments.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                <th scope="col" className={TH}>Course</th>
                <th scope="col" className={TH}>Source</th>
                <th scope="col" className={TH}>Status</th>
                <th scope="col" className={TH}>Progress</th>
                <th scope="col" className={TH}>Enrolled</th>
              </tr>
            </thead>
            <tbody>
              {user.enrollments.map((e) => (
                <tr key={e.id} className="border-b border-border last:border-0">
                  <td className="py-2 pr-3 font-medium">{e.course_title}</td>
                  <td className="py-2 pr-3 text-xs text-muted">{e.source}</td>
                  <td className="py-2 pr-3">
                    <Badge tone={e.status === "ACTIVE" ? "green" : "red"}>{e.status}</Badge>
                  </td>
                  <td className="py-2 pr-3">
                    <Bar percent={e.percent} />
                    <span className="text-xs text-muted">
                      {progressSummary(
                        { lessons: e.completed_lessons, labs: e.completed_labs ?? 0, quizzes: e.completed_quizzes ?? 0 },
                        { lessons: e.total_lessons, labs: e.total_labs ?? 0, quizzes: e.total_quizzes ?? 0 },
                      ) || "No lessons yet"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 text-xs">{formatDate(e.enrolled_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

export function LearningPathsCard({ user }: { user: AdminUserDetail }) {
  return (
    <SectionCard title="Learning path & career track progress">
      <p className="-mt-1 text-xs text-muted">Paths containing at least one enrolled course</p>
      {user.learning_paths.length === 0 ? (
        <p className="text-sm text-muted">Not enrolled in any course that belongs to a path.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {user.learning_paths.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
              <RouteIcon className="h-5 w-5 shrink-0 text-muted" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{p.title}</span>
                  <Badge>{p.kind === "CAREER_TRACK" ? "Career Track" : "Learning Path"}</Badge>
                </div>
                <div className="text-xs text-muted">
                  {p.enrolled_courses}/{p.total_courses} courses enrolled · {p.completed_courses} completed
                </div>
              </div>
              <Bar percent={p.percent} />
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

export function QuizAttemptsCard({ user }: { user: AdminUserDetail }) {
  return (
    <SectionCard title="Quiz attempts" count={user.quiz_attempts.length}>
      {user.quiz_attempts.length === 0 ? (
        <p className="text-sm text-muted">No quiz attempts.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                <th scope="col" className={TH}>Quiz</th>
                <th scope="col" className={TH}>Course</th>
                <th scope="col" className={TH}>Score</th>
                <th scope="col" className={TH}>Result</th>
                <th scope="col" className={TH}>Mode</th>
                <th scope="col" className={TH}>Taken</th>
              </tr>
            </thead>
            <tbody>
              {user.quiz_attempts.map((a) => (
                <tr key={a.id} className="border-b border-border last:border-0">
                  <td className="py-2 pr-3 font-medium">
                    <span className="flex items-center gap-1.5">
                      <QuizIcon className="h-3.5 w-3.5 text-muted" />
                      {a.quiz_title}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-xs text-muted">{a.course_title ?? "—"}</td>
                  <td className="py-2 pr-3 tabular-nums">
                    {a.score}/{a.total}
                  </td>
                  <td className="py-2 pr-3">
                    <Badge tone={a.passed ? "green" : "red"}>{a.passed ? "Passed" : "Failed"}</Badge>
                  </td>
                  <td className="py-2 pr-3 text-xs text-muted">{a.is_practice ? "Practice" : "Exam"}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-xs">{formatDateTime(a.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

export function SubscriptionsCard({ user }: { user: AdminUserDetail }) {
  return (
    <SectionCard title="Subscription history" count={user.subscriptions.length}>
      {user.subscriptions.length === 0 ? (
        <p className="text-sm text-muted">No subscriptions.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                <th scope="col" className={TH}>Plan</th>
                <th scope="col" className={TH}>Status</th>
                <th scope="col" className={TH}>Source</th>
                <th scope="col" className={TH}>Amount</th>
                <th scope="col" className={TH}>Period end</th>
                <th scope="col" className={TH}>Created</th>
                <th scope="col" className={TH}>Cancelled</th>
                <th scope="col" className={TH}>Note</th>
              </tr>
            </thead>
            <tbody>
              {user.subscriptions.map((s) => (
                <tr key={s.id} className="border-b border-border last:border-0">
                  <td className="py-2 pr-3 font-medium">{s.plan}</td>
                  <td className="py-2 pr-3">
                    <Badge tone={s.status === "ACTIVE" ? "green" : s.status === "CANCELLED" ? "red" : "neutral"}>
                      {s.status}
                    </Badge>
                  </td>
                  <td className="py-2 pr-3 text-xs text-muted">{s.source}</td>
                  <td className="py-2 pr-3">{formatMoney(s.amount, s.currency)}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-xs">{formatDate(s.current_period_end)}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-xs">{formatDate(s.created_at)}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-xs">{formatDate(s.cancelled_at)}</td>
                  <td className="max-w-[160px] truncate py-2 pr-3 text-xs text-muted" title={s.note ?? ""}>
                    {s.note ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

export function OrdersCard({ user }: { user: AdminUserDetail }) {
  return (
    <SectionCard title="Orders" count={user.orders.length}>
      {user.orders.length === 0 ? (
        <p className="text-sm text-muted">No orders.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                <th scope="col" className={TH}>Item</th>
                <th scope="col" className={TH}>Amount</th>
                <th scope="col" className={TH}>Status</th>
                <th scope="col" className={TH}>Method</th>
                <th scope="col" className={TH}>Created</th>
                <th scope="col" className={TH}>Paid</th>
              </tr>
            </thead>
            <tbody>
              {user.orders.map((o) => (
                <tr key={o.id} className="border-b border-border last:border-0">
                  <td className="py-2 pr-3">
                    {o.course_title ?? o.classroom_title ?? (o.learning_path_title ? `${o.learning_path_title} career path` : "—")}
                    {o.classroom_title && <span className="ml-1 text-xs text-muted">(classroom)</span>}
                  </td>
                  <td className="py-2 pr-3">{formatMoney(o.amount, o.currency)}</td>
                  <td className="py-2 pr-3">
                    <Badge
                      tone={
                        o.status === "PAID"
                          ? "green"
                          : o.status === "FAILED" || o.status === "CANCELLED"
                            ? "red"
                            : "amber"
                      }
                    >
                      {o.status}
                    </Badge>
                  </td>
                  <td className="py-2 pr-3 text-xs text-muted">{o.payment_method}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-xs">{formatDate(o.created_at)}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-xs">{formatDate(o.paid_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

export function CartCard({ user }: { user: AdminUserDetail }) {
  return (
    <SectionCard title="Cart (not yet purchased)" count={user.cart_items.length}>
      {user.cart_items.length === 0 ? (
        <p className="text-sm text-muted">Cart is empty.</p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm">
          {user.cart_items.map((c) => (
            <li
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-1.5 last:border-0"
            >
              <span>
                {c.course_title ?? c.classroom_title ?? "—"}
                {c.classroom_title && <span className="ml-1 text-xs text-muted">(classroom)</span>}
              </span>
              <span className="text-xs text-muted">added {formatDate(c.created_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

export function CareerSection({ user }: { user: AdminUserDetail }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-3 rounded-xl border border-warning/40 bg-warning/5 p-3 text-sm text-muted">
        <BriefcaseIcon className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <p>
          This platform doesn&apos;t track in-app job applications — job listings link out to an external URL or
          email, and students apply off-platform. What admins control here is this student&apos;s{" "}
          <strong className="text-foreground">candidate profile</strong>, the record employers browse on the{" "}
          <a href="/admin/candidates" className="font-medium text-foreground underline underline-offset-2 hover:text-accent">
            Candidates
          </a>{" "}
          page.
        </p>
      </div>

      <SectionCard title="Candidate profile">
        {!user.candidate_profile ? (
          <p className="text-sm text-muted">No candidate profile created yet.</p>
        ) : (
          <div className="flex flex-col gap-3 text-sm">
            <div>
              <span className="text-xs text-muted">Headline</span>
              <div className="font-medium">{user.candidate_profile.headline ?? "—"}</div>
            </div>
            <ProfileLinks
              resumeUrl={user.candidate_profile.resume_url}
              resumeLabel={user.candidate_profile.resume_file_name ?? "Resume"}
              linkedinUrl={user.candidate_profile.linkedin_url}
              portfolioUrl={user.candidate_profile.portfolio_url}
            />
            {user.candidate_profile.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {user.candidate_profile.skills.map((skill) => (
                  <Badge key={skill}>{skill}</Badge>
                ))}
              </div>
            )}
            <div className="text-xs text-muted">Last updated {formatDate(user.candidate_profile.updated_at)}</div>
          </div>
        )}
      </SectionCard>

      <SectionCard title="Certificates" count={user.certificates.length}>
        {user.certificates.length === 0 ? (
          <p className="text-sm text-muted">No certificates issued.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {user.certificates.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
                <TrophyIcon className="h-5 w-5 shrink-0 text-warning" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{c.title}</div>
                  <div className="text-xs text-muted">
                    {c.certificate_number} · issued {formatDate(c.issued_at)}
                  </div>
                </div>
                <Badge tone={c.status === "ISSUED" ? "green" : "red"}>{c.status}</Badge>
                {c.pdf_url && (
                  <a
                    href={c.pdf_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium underline underline-offset-2 hover:text-accent"
                  >
                    View PDF
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

export function ProfileLinks({
  resumeUrl,
  resumeLabel = "CV",
  linkedinUrl,
  portfolioUrl,
}: {
  resumeUrl: string | null;
  resumeLabel?: string;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
}) {
  const links = [
    resumeUrl && { href: resumeUrl, label: resumeLabel },
    linkedinUrl && { href: linkedinUrl, label: "LinkedIn" },
    portfolioUrl && { href: portfolioUrl, label: "Portfolio" },
  ].filter(Boolean) as { href: string; label: string }[];
  if (links.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium underline underline-offset-2 hover:text-accent"
        >
          {link.label}
        </a>
      ))}
    </div>
  );
}

const TABS = [
  { key: "learning", label: "Learning", icon: BookOpenIcon },
  { key: "commerce", label: "Commerce", icon: CartIcon },
  { key: "career", label: "Career & Jobs", icon: BriefcaseIcon },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export function UserDetailTabs({ user }: { user: AdminUserDetail }) {
  const [tab, setTab] = useState<TabKey>("learning");

  const badgeCounts: Record<TabKey, number> = {
    learning: user.enrollments.length + user.quiz_attempts.length,
    commerce: user.subscriptions.length + user.orders.length + user.cart_items.length,
    career: user.candidate_profile ? 1 : 0,
  };

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const index = TABS.findIndex((t) => t.key === tab);
    const next = TABS[(index + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length].key;
    setTab(next);
    document.getElementById(`user-tab-${next}`)?.focus();
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="User sections" onKeyDown={onKeyDown} className="flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map(({ key, label, icon: Icon }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              id={`user-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`user-panel-${key}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setTab(key)}
              className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                active ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
              {badgeCounts[key] > 0 && (
                <span className="rounded-full bg-background px-1.5 py-0.5 text-xs text-muted">{badgeCounts[key]}</span>
              )}
            </button>
          );
        })}
      </div>

      <div id={`user-panel-${tab}`} role="tabpanel" aria-labelledby={`user-tab-${tab}`} className="flex flex-col gap-4">
        {tab === "learning" && (
          <>
            <EnrollmentsCard user={user} />
            <LearningPathsCard user={user} />
            <QuizAttemptsCard user={user} />
          </>
        )}
        {tab === "commerce" && (
          <>
            <SubscriptionsCard user={user} />
            <OrdersCard user={user} />
            <CartCard user={user} />
          </>
        )}
        {tab === "career" && <CareerSection user={user} />}
      </div>
    </div>
  );
}
