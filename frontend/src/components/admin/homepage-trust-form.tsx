import Link from "next/link";

import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { InstructorCard } from "@/components/brand/instructor-card";
import { ALUMNI_COMPANY_LOGOS } from "@/components/ui/company-logos";
import { SubmitButton } from "@/components/ui/submit-button";
import { StarIcon } from "@/components/ui/icons";
import { HomepageSettings, hasRating } from "@/lib/homepage-settings";
import { YOUTUBE_SUBSCRIBE_URL } from "@/lib/youtube";

const input = "w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground";
const hint = "text-xs text-muted";

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-0.5 text-sm text-muted">{note}</p>
      </div>
      {children}
    </section>
  );
}

function Toggle({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex min-h-10 items-center gap-2.5 text-sm font-medium text-foreground">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4 accent-[var(--accent)]" />
      {label}
    </label>
  );
}

/**
 * Admin > Website & SEO > Homepage: the trust claims (learner count, rating
 * line, alumni logos, testimonials) and the brand instructor profile. One
 * record, read by the homepage hero, footer stats, contact page, course
 * pages and lesson sidebar (P5-01..P5-03).
 */
export function HomepageTrustForm({
  settings,
  action,
}: {
  settings: HomepageSettings;
  action: (formData: FormData) => Promise<void>;
}) {
  return (
    <form action={action} className="flex flex-col gap-4">
      <Section
        title="Learner count"
        note="Shown in the homepage hero, the footer stats and the contact page. Change it here and every page follows."
      >
        <label className="flex max-w-xs flex-col gap-1 text-sm">
          Learners shown
          <input name="learner_count" required maxLength={40} defaultValue={settings.learner_count} className={input} />
          <span className={hint}>For example 10K+. Shown as &ldquo;{settings.learner_count} learners&rdquo;.</span>
        </label>
        <p className={hint}>
          Footer stats can use <code className="rounded bg-background px-1">{"{learners}"}</code> and{" "}
          <code className="rounded bg-background px-1">{"{rating}"}</code> to show these values (
          <Link href="/admin/site-footer" className="underline hover:text-foreground">
            Footer
          </Link>
          ).
        </p>
      </Section>

      <Section title="Rating line" note="The star rating in the hero and above the reviews, and the footer's rating stat.">
        <Toggle name="show_rating" label="Show the rating line" defaultChecked={settings.show_rating} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm">
            Rating (out of 5)
            <input name="rating_value" inputMode="decimal" maxLength={10} defaultValue={settings.rating_value} className={input} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Number of reviews
            <input name="rating_count" maxLength={20} defaultValue={settings.rating_count} className={input} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Where they&apos;re from
            <input name="rating_source" maxLength={60} defaultValue={settings.rating_source} className={input} />
          </label>
        </div>
        {hasRating(settings) && (
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <span className="font-semibold">Preview:</span>
            <StarIcon className="h-3.5 w-3.5 text-amber-500" />
            <span className="font-semibold text-foreground">{settings.rating_value}</span> from {settings.rating_count}{" "}
            {settings.rating_source} · {settings.learner_count} learners
          </p>
        )}
      </Section>

      <Section title="Alumni logos" note="The strip under the homepage hero. Only tick companies your alumni really work at.">
        <Toggle name="show_alumni" label="Show the alumni strip" defaultChecked={settings.show_alumni} />
        <label className="flex max-w-md flex-col gap-1 text-sm">
          Heading
          <input name="alumni_heading" maxLength={120} defaultValue={settings.alumni_heading} className={input} />
        </label>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm">Logos</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {ALUMNI_COMPANY_LOGOS.filter((l) => settings.available_alumni_logos.includes(l.key)).map(({ key, name, Logo }) => (
              <label
                key={key}
                className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-border bg-background p-3 text-xs text-muted has-[:checked]:border-accent has-[:checked]:text-foreground"
              >
                <span className="flex h-8 items-center">
                  <Logo className="h-6" />
                </span>
                <span className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    name="alumni_logos"
                    value={key}
                    defaultChecked={settings.alumni_logos.includes(key)}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  {name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section
        title="Testimonials"
        note="The reviews block on the homepage and course pages. The reviews themselves are managed in Google Reviews."
      >
        <Toggle name="show_testimonials" label="Show testimonials" defaultChecked={settings.show_testimonials} />
        <label className="flex max-w-md flex-col gap-1 text-sm">
          Heading
          <input name="testimonials_heading" maxLength={120} defaultValue={settings.testimonials_heading} className={input} />
        </label>
        <Link href="/admin/google-reviews" className="w-fit text-sm font-medium text-accent hover:underline">
          Manage reviews &rarr;
        </Link>
      </Section>

      <Section
        title="Instructor profile"
        note={`Every course shows "${settings.instructor_name}" as its instructor, on the course page and in the lesson sidebar. No personal names.`}
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex min-w-0 flex-col gap-3">
            <label className="flex flex-col gap-1 text-sm">
              Short bio
              <textarea name="instructor_bio" rows={3} maxLength={600} defaultValue={settings.instructor_bio} className={input} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Logo URL
              <input
                id="instructor-logo-url"
                name="instructor_logo_url"
                maxLength={500}
                defaultValue={settings.instructor_logo_url}
                placeholder="Empty = the WebMagic cloud mark"
                className={input}
              />
              <FileUploadField targetInputId="instructor-logo-url" kind="THUMBNAIL" />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              YouTube link
              <input
                name="instructor_youtube_url"
                maxLength={500}
                defaultValue={settings.instructor_youtube_url}
                placeholder={YOUTUBE_SUBSCRIBE_URL}
                className={input}
              />
              <span className={hint}>Empty = the site&apos;s channel (clicks are counted).</span>
            </label>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Preview (saved)</p>
            <div className="rounded-xl border border-border bg-background p-4 [&>section]:border-t-0 [&>section]:pt-0">
              <InstructorCard settings={settings} variant="card" />
            </div>
          </div>
        </div>
      </Section>

      <div className="sticky bottom-0 -mx-4 flex justify-end border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <SubmitButton className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:bg-accent-hover">
          Save homepage settings
        </SubmitButton>
      </div>
    </form>
  );
}
