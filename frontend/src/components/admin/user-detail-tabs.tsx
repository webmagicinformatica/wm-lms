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

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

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

function Bar({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-background">
        <div className="h-full rounded-full bg-accent" style={{ width: `${clamped}%` }} />
      </div>
      <span className="text-xs tabular-nums text-muted">{clamped}%</span>
    </div>
  );
}

function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "green" | "red" | "amber";
}) {
  const toneClasses = {
    neutral: "bg-background text-muted",
    green: "bg-green-100 text-green-800",
    red: "bg-red-100 text-red-800",
    amber: "bg-amber-100 text-amber-800",
  } as const;
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${toneClasses[tone]}`}>{children}</span>;
}

function Card({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        {count !== undefined && <span className="text-xs text-muted">{count} total</span>}
      </div>
      {children}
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 border-b border-border">
        {TABS.map(({ key, label, icon: Icon }) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "border-accent text-foreground"
                  : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
              {badgeCounts[key] > 0 && (
                <span className="rounded-full bg-background px-1.5 py-0.5 text-xs text-muted">
                  {badgeCounts[key]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tab === "learning" && (
        <div className="flex flex-col gap-4">
          <Card title="Course enrollments & completeness" count={user.enrollments.length}>
            {user.enrollments.length === 0 ? (
              <p className="text-sm text-muted">No enrollments.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted">
                      <th className="py-1.5 pr-3">Course</th>
                      <th className="py-1.5 pr-3">Source</th>
                      <th className="py-1.5 pr-3">Status</th>
                      <th className="py-1.5 pr-3">Progress</th>
                      <th className="py-1.5 pr-3">Enrolled</th>
                    </tr>
                  </thead>
                  <tbody>
                    {user.enrollments.map((e) => (
                      <tr key={e.id} className="border-b border-border last:border-0">
                        <td className="py-1.5 pr-3 font-medium">{e.course_title}</td>
                        <td className="py-1.5 pr-3 text-xs text-muted">{e.source}</td>
                        <td className="py-1.5 pr-3">
                          <Badge tone={e.status === "ACTIVE" ? "green" : "red"}>{e.status}</Badge>
                        </td>
                        <td className="py-1.5 pr-3">
                          <Bar percent={e.percent} />
                          <span className="text-xs text-muted">
                            {e.completed_lessons}/{e.total_lessons} lessons
                          </span>
                        </td>
                        <td className="py-1.5 pr-3 text-xs">{formatDate(e.enrolled_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title="Learning path & career track progress">
            <p className="-mt-1 text-xs text-muted">Paths containing at least one enrolled course</p>
            {user.learning_paths.length === 0 ? (
              <p className="text-sm text-muted">Not enrolled in any course that belongs to a path.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {user.learning_paths.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 rounded-md border border-border p-3">
                    <RouteIcon className="h-5 w-5 shrink-0 text-muted" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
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
          </Card>

          <Card title="Quiz attempts" count={user.quiz_attempts.length}>
            {user.quiz_attempts.length === 0 ? (
              <p className="text-sm text-muted">No quiz attempts.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted">
                      <th className="py-1.5 pr-3">Quiz</th>
                      <th className="py-1.5 pr-3">Course</th>
                      <th className="py-1.5 pr-3">Score</th>
                      <th className="py-1.5 pr-3">Result</th>
                      <th className="py-1.5 pr-3">Mode</th>
                      <th className="py-1.5 pr-3">Taken</th>
                    </tr>
                  </thead>
                  <tbody>
                    {user.quiz_attempts.map((a) => (
                      <tr key={a.id} className="border-b border-border last:border-0">
                        <td className="py-1.5 pr-3 font-medium">
                          <span className="flex items-center gap-1.5">
                            <QuizIcon className="h-3.5 w-3.5 text-muted" />
                            {a.quiz_title}
                          </span>
                        </td>
                        <td className="py-1.5 pr-3 text-xs text-muted">{a.course_title ?? "—"}</td>
                        <td className="py-1.5 pr-3">
                          {a.score}/{a.total}
                        </td>
                        <td className="py-1.5 pr-3">
                          <Badge tone={a.passed ? "green" : "red"}>{a.passed ? "Passed" : "Failed"}</Badge>
                        </td>
                        <td className="py-1.5 pr-3 text-xs text-muted">{a.is_practice ? "Practice" : "Exam"}</td>
                        <td className="py-1.5 pr-3 text-xs">{formatDateTime(a.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "commerce" && (
        <div className="flex flex-col gap-4">
          <Card title="Subscription history" count={user.subscriptions.length}>
            {user.subscriptions.length === 0 ? (
              <p className="text-sm text-muted">No subscriptions.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted">
                      <th className="py-1.5 pr-3">Plan</th>
                      <th className="py-1.5 pr-3">Status</th>
                      <th className="py-1.5 pr-3">Source</th>
                      <th className="py-1.5 pr-3">Amount</th>
                      <th className="py-1.5 pr-3">Period end</th>
                      <th className="py-1.5 pr-3">Created</th>
                      <th className="py-1.5 pr-3">Cancelled</th>
                      <th className="py-1.5 pr-3">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {user.subscriptions.map((s) => (
                      <tr key={s.id} className="border-b border-border last:border-0">
                        <td className="py-1.5 pr-3 font-medium">{s.plan}</td>
                        <td className="py-1.5 pr-3">
                          <Badge tone={s.status === "ACTIVE" ? "green" : s.status === "CANCELLED" ? "red" : "neutral"}>
                            {s.status}
                          </Badge>
                        </td>
                        <td className="py-1.5 pr-3 text-xs text-muted">{s.source}</td>
                        <td className="py-1.5 pr-3">
                          {formatMoney(s.amount, s.currency)}
                        </td>
                        <td className="py-1.5 pr-3 text-xs">{formatDate(s.current_period_end)}</td>
                        <td className="py-1.5 pr-3 text-xs">{formatDate(s.created_at)}</td>
                        <td className="py-1.5 pr-3 text-xs">{formatDate(s.cancelled_at)}</td>
                        <td className="max-w-[160px] truncate py-1.5 pr-3 text-xs text-muted" title={s.note ?? ""}>
                          {s.note ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title="Orders" count={user.orders.length}>
            {user.orders.length === 0 ? (
              <p className="text-sm text-muted">No orders.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted">
                      <th className="py-1.5 pr-3">Item</th>
                      <th className="py-1.5 pr-3">Amount</th>
                      <th className="py-1.5 pr-3">Status</th>
                      <th className="py-1.5 pr-3">Method</th>
                      <th className="py-1.5 pr-3">Created</th>
                      <th className="py-1.5 pr-3">Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {user.orders.map((o) => (
                      <tr key={o.id} className="border-b border-border last:border-0">
                        <td className="py-1.5 pr-3">
                          {o.course_title ?? o.classroom_title ?? "—"}
                          {o.classroom_title && <span className="ml-1 text-xs text-muted">(classroom)</span>}
                        </td>
                        <td className="py-1.5 pr-3">
                          {formatMoney(o.amount, o.currency)}
                        </td>
                        <td className="py-1.5 pr-3">
                          <Badge
                            tone={
                              o.status === "PAID" ? "green" : o.status === "FAILED" || o.status === "CANCELLED" ? "red" : "neutral"
                            }
                          >
                            {o.status}
                          </Badge>
                        </td>
                        <td className="py-1.5 pr-3 text-xs text-muted">{o.payment_method}</td>
                        <td className="py-1.5 pr-3 text-xs">{formatDate(o.created_at)}</td>
                        <td className="py-1.5 pr-3 text-xs">{formatDate(o.paid_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title="Cart (not yet purchased)" count={user.cart_items.length}>
            {user.cart_items.length === 0 ? (
              <p className="text-sm text-muted">Cart is empty.</p>
            ) : (
              <ul className="flex flex-col gap-1 text-sm">
                {user.cart_items.map((c) => (
                  <li key={c.id} className="flex items-center justify-between border-b border-border py-1.5 last:border-0">
                    <span>
                      {c.course_title ?? c.classroom_title ?? "—"}
                      {c.classroom_title && <span className="ml-1 text-xs text-muted">(classroom)</span>}
                    </span>
                    <span className="text-xs text-muted">added {formatDate(c.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === "career" && (
        <div className="flex flex-col gap-4">
          <div className="flex gap-3 rounded-lg border border-amber-300/50 bg-amber-500/5 p-3 text-sm text-muted">
            <BriefcaseIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              This platform doesn&apos;t track in-app job applications — job listings link out to an external URL
              or email, and students apply off-platform. What admins control here is this student&apos;s{" "}
              <strong className="text-foreground">candidate profile</strong>, the record employers browse on the{" "}
              <a href="/admin/candidates" className="text-accent hover:underline">
                Candidates
              </a>{" "}
              page.
            </p>
          </div>

          <Card title="Candidate profile">
            {!user.candidate_profile ? (
              <p className="text-sm text-muted">No candidate profile created yet.</p>
            ) : (
              <div className="flex flex-col gap-3 text-sm">
                <div>
                  <span className="text-xs text-muted">Headline</span>
                  <div className="font-medium">{user.candidate_profile.headline ?? "—"}</div>
                </div>
                <div className="flex flex-wrap gap-3">
                  {user.candidate_profile.resume_url && (
                    <a
                      href={user.candidate_profile.resume_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-accent hover:underline"
                    >
                      {user.candidate_profile.resume_file_name ?? "Resume"}
                    </a>
                  )}
                  {user.candidate_profile.linkedin_url && (
                    <a href={user.candidate_profile.linkedin_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                      LinkedIn
                    </a>
                  )}
                  {user.candidate_profile.portfolio_url && (
                    <a href={user.candidate_profile.portfolio_url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                      Portfolio
                    </a>
                  )}
                </div>
                {user.candidate_profile.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {user.candidate_profile.skills.map((skill) => (
                      <span key={skill} className="rounded-full bg-background px-2 py-0.5 text-xs">
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
                <div className="text-xs text-muted">Last updated {formatDate(user.candidate_profile.updated_at)}</div>
              </div>
            )}
          </Card>

          <Card title="Certificates" count={user.certificates.length}>
            {user.certificates.length === 0 ? (
              <p className="text-sm text-muted">No certificates issued.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {user.certificates.map((c) => (
                  <div key={c.id} className="flex items-center gap-3 rounded-md border border-border p-3">
                    <TrophyIcon className="h-5 w-5 shrink-0 text-amber-600" />
                    <div className="flex-1">
                      <div className="font-medium">{c.title}</div>
                      <div className="text-xs text-muted">
                        {c.certificate_number} · issued {formatDate(c.issued_at)}
                      </div>
                    </div>
                    <Badge tone={c.status === "ISSUED" ? "green" : "red"}>{c.status}</Badge>
                    {c.pdf_url && (
                      <a href={c.pdf_url} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">
                        View PDF
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
