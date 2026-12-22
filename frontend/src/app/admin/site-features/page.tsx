import Link from "next/link";
import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { SiteFeatures } from "@/lib/types";
import { SubmitButton } from "@/components/ui/submit-button";
import { updateSiteFeaturesAction } from "./actions";

type Switch = {
  name: keyof Omit<SiteFeatures, "id">;
  title: string;
  whenOn: string;
  whenOff: string;
};

const SWITCHES: Switch[] = [
  {
    name: "live_training_enabled",
    title: "Live classes & advisors",
    whenOn:
      "Talk to an Advisor, demo lectures and events, classrooms (live cohorts), and 1:1 instructor office hours are available, with live-class wording across the site.",
    whenOff:
      "All of the above is hidden and can't be booked. The site describes itself as self-paced online learning. Nothing is deleted, and you can still manage everything here in admin.",
  },
  {
    name: "subscriptions_enabled",
    title: "Subscriptions",
    whenOn:
      "Students can buy subscription plans from the Pricing page. The Job board and CV upload are paid perks of a plan.",
    whenOff:
      "The Pricing page and all subscribe options are hidden and plans can't be bought. The Job board and CV upload are free for every student.",
  },
  {
    name: "all_courses_free",
    title: "All courses free",
    whenOn:
      "Every course shows as Free with an “Enroll for free” button, whatever its price. Your real prices stay saved.",
    whenOff: "Courses use the prices set on each course.",
  },
  {
    name: "lesson_discussions_enabled",
    title: "Lesson discussions",
    whenOn: "Each lesson page has a Discussion box where students can post questions and replies.",
    whenOff:
      "The Discussion box is hidden on lesson pages and new lesson posts are blocked. Existing posts are kept, and the main Community forum stays on.",
  },
  {
    name: "ai_assistant_enabled",
    title: "AI course assistant",
    whenOn:
      "Enrolled learners get an \"Ask AI\" tab on lesson pages that answers questions from the course's own lessons, labs and quizzes, with links to the source lesson (20 questions per learner per day). Uses the active connection in Admin > AI Models (Claude, OpenAI, Gemini and others); each answer is billed by that provider. While Premium is on, only Premium members can ask; other learners see a locked \"Ask AI 🔒\" tab with a sample answer and an Unlock with Premium button (no AI cost).",
    whenOff: "No AI assistant anywhere on the site, and no locked Ask AI tab either.",
  },
  {
    name: "premium_enabled",
    title: "Premium",
    whenOn:
      "Learners can buy Premium (30-day or 1-year pass; prices in Revenue → Premium → Plan & prices). Premium unlocks every mock-test pack (full exams, AI tutor and a study plan; a pack can also be bought on its own where its 'Sold alone' switch is on) and the AI assistant, plus the career tools: job matching, CV builder, ATS check and cover letters, application tracker with weekly job alerts, and AI mock interviews.",
    whenOff: "Premium is hidden and can't be bought. Mock tests are sold per exam again (at each pack's price) and the AI assistant follows its own switch.",
  },
  {
    name: "courses_visible",
    title: "Show courses, mock tests, jobs and Premium on the website",
    whenOn: "Visitors see the course catalog, course pages, learning paths, career and certification tracks, mock tests, jobs and Premium, and can enrol and buy.",
    whenOff:
      "All of that is hidden (menu, footer links and course claims, sitemap) and nobody can enrol in a course or buy mock tests or Premium. The homepage shows a simple \"New courses are on the way\" page. Learners who are already enrolled still use their courses from My Learning, and current Premium members keep their mock tests, jobs and career tools (and can renew). Nothing is deleted; admins still see everything.",
  },
  {
    name: "signups_enabled",
    title: "Allow new sign-ups",
    whenOn: "Anyone can create an account (email or Google).",
    whenOff: "Nobody can create a new account: the Sign up buttons are hidden and /signup says sign-ups are closed. Existing users still log in as usual.",
  },
  {
    name: "emails_enabled",
    title: "Send emails",
    whenOn: "The site sends its emails (welcome, password reset, reminders, receipts, job alerts, daily report, error alerts).",
    whenOff:
      "No email goes out at all, including password resets: a learner who forgets their password can't reset it until this is back on. Only your own \"send test email\" in Email settings still sends.",
  },
];

export default async function AdminSiteFeaturesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  await requireRole("ADMIN");
  const { error, success } = await searchParams;
  const features = await apiFetch<SiteFeatures>("/api/admin/site-features");

  return (
    <main className="flex w-full flex-1 flex-col gap-4 p-8">
      <div>
        <h1 className="text-xl font-semibold">Site Features</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Switch whole areas of the website on or off. Turning something off hides it for visitors and
          blocks it on the server; turning it back on restores it exactly as it was.
        </p>
      </div>

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}
      {success && (
        <div className="rounded border border-success/40 bg-success/10 p-3 text-sm text-success">{success}</div>
      )}

      <form action={updateSiteFeaturesAction} className="flex max-w-2xl flex-col gap-3">
        {SWITCHES.map((sw) => {
          const on = features[sw.name];
          return (
            <label
              key={sw.name}
              className="flex cursor-pointer items-start gap-4 rounded-lg border border-border bg-surface p-4 has-[:checked]:border-accent/60"
            >
              <input
                type="checkbox"
                name={sw.name}
                defaultChecked={on}
                className="peer sr-only"
              />
              <span
                aria-hidden
                className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-border transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-accent peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-accent"
              />
              <span className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-foreground">
                  {sw.title}{" "}
                  <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${on ? "bg-accent/15 text-accent" : "bg-background text-muted"}`}>
                    Currently {on ? "on" : "off"}
                  </span>
                </span>
                <span className="text-xs text-muted">
                  <strong className="font-medium text-foreground">On:</strong> {sw.whenOn}
                </span>
                <span className="text-xs text-muted">
                  <strong className="font-medium text-foreground">Off:</strong> {sw.whenOff}
                </span>
              </span>
            </label>
          );
        })}

        <p className="text-xs text-muted">
          Premium&apos;s prices and feature list are in{" "}
          <Link href="/admin/premium/plan" className="text-accent underline">Premium → Plan &amp; prices</Link>.
        </p>

        <SubmitButton className="self-start rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:bg-accent-hover">
          Save changes
        </SubmitButton>
      </form>
    </main>
  );
}
