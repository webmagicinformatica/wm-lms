import type { Metadata } from "next";
import Link from "next/link";

import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Refund Policy",
  description: "Read WebMagic Informatica's refund and cancellation policy for courses, classrooms, and subscriptions.",
  path: "/refund-policy",
});

export default function RefundPolicyPage() {
  return (
    <main className="flex-1 bg-background">
      <div className="mx-auto w-full max-w-4xl px-6 py-14">
        <span className="w-fit rounded-full bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent">
          Legal
        </span>
        <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
          Refund Policy
        </h1>
        <p className="mt-2 text-sm text-muted">Last updated: July 13, 2026</p>

        <article className="prose prose-sm dark:prose-invert mt-8 max-w-none">
          <p>
            This Refund Policy applies to purchases of courses, classrooms, events, and
            subscriptions made through WebMagic Informatica (&ldquo;WebMagic&rdquo;,
            &ldquo;we&rdquo;, &ldquo;us&rdquo;). Please read it carefully before enrolling.
          </p>

          <h2>1. Once a Course or Classroom Has Started, It Is Non-Refundable</h2>
          <p>
            We do not offer refunds once you have started a self-paced course or once a
            classroom&apos;s live sessions have begun. This includes situations where you are
            unable to keep up or allocate sufficient time to attend sessions or complete the
            coursework. Consistent participation and time management are the learner&apos;s
            responsibility &mdash; being unable to make time for a course you&apos;ve already
            started is not a service failure on our part and does not qualify for a refund,
            regardless of how much of the content or how many sessions you actually attended.
          </p>

          <h2>2. Before a Classroom Starts</h2>
          <p>
            If you cancel your enrollment in a live classroom <strong>at least 3 days before</strong>{" "}
            its scheduled start date, you are eligible for a full refund. Cancellations made within
            3 days of the start date, or after the classroom has started, are not refundable.
          </p>

          <h2>3. Self-Paced Courses</h2>
          <p>
            For self-paced courses (no fixed start date), you may request a full refund within{" "}
            <strong>48 hours of purchase</strong>, provided you have not accessed any lesson
            content. Once you have opened a lesson, or the 48-hour window has passed, the purchase
            is non-refundable.
          </p>

          <h2>4. Subscriptions (Standard / Premium / Trial)</h2>
          <ul>
            <li>
              You can cancel a recurring subscription at any time from your account. Cancelling
              stops future billing, but does not trigger a refund for the current billing period
              &mdash; you retain access until the end of the period you&apos;ve already paid for.
            </li>
            <li>We do not offer partial or prorated refunds for unused days within a paid billing cycle.</li>
            <li>The free trial can be cancelled at any time during the trial at no cost.</li>
          </ul>

          <h2>5. Exceptions &mdash; When a Refund Is Available</h2>
          <p>Regardless of the above, we will issue a full refund if:</p>
          <ul>
            <li>You were charged more than once for the same order (duplicate payment).</li>
            <li>
              A technical issue on our platform prevented you from accessing purchased content,
              and our support team was unable to resolve it.
            </li>
            <li>
              We cancel or indefinitely postpone a classroom or event before it starts, and no
              suitable alternate batch is available.
            </li>
          </ul>

          <h2>6. How to Request a Refund</h2>
          <p>
            Email <a href="mailto:info@webmagicinformatica.com">info@webmagicinformatica.com</a>{" "}
            with your order/receipt details and the reason for your request. We review each
            request against the eligibility rules above and respond within 3&ndash;5 business
            days.
          </p>

          <h2>7. Refund Processing Time</h2>
          <p>
            Approved refunds are issued to your original Razorpay payment method and typically
            reflect in your account within 7&ndash;10 business days, depending on your bank or
            card issuer.
          </p>

          <h2>8. Certificates</h2>
          <p>
            Completion certificates already issued are not affected by a refund and cannot be
            revoked once issued.
          </p>

          <h2>9. Changes to This Policy</h2>
          <p>
            We may update this Refund Policy from time to time; the &ldquo;Last updated&rdquo;
            date above reflects the latest revision. See also our{" "}
            <Link href="/terms-of-service">Terms of Service</Link>.
          </p>

          <h2>10. Contact Us</h2>
          <p>
            Questions about a refund can be sent to{" "}
            <a href="mailto:info@webmagicinformatica.com">info@webmagicinformatica.com</a> or{" "}
            <a href="tel:+917021479126">+91 70214 79126</a>.
          </p>
        </article>
      </div>
    </main>
  );
}
