"use client";

import { useState, useActionState } from "react";

import { submitContactAction, ContactFormState } from "@/app/contact/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { Turnstile } from "@/components/turnstile";
import { CheckCircleIcon, MailIcon, SendIcon, UserIcon } from "@/components/ui/icons";

const initialState: ContactFormState = { success: false, error: null };

const MESSAGE_MAX = 1000;

const SUBJECTS = [
  "Course information",
  "Enrollment & pricing",
  "Technical support",
  "Certificate verification",
  "Feedback & suggestions",
  "Other",
];

const inputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2.5 text-foreground placeholder:text-muted focus:border-accent focus:outline-none";

const iconInputClass = `${inputClass} pl-9`;

export function ContactForm() {
  const [state, formAction] = useActionState(submitContactAction, initialState);
  const [message, setMessage] = useState("");

  if (state.success) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 p-10 text-center text-foreground">
        <CheckCircleIcon className="h-9 w-9 text-accent" />
        <p className="font-semibold">Thanks for reaching out!</p>
        <p className="text-sm text-muted">We&apos;ll get back to you within 1-2 business days.</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="relative flex flex-col gap-5 rounded-xl border border-border bg-surface p-6 shadow-sm">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-name" className="text-sm font-medium text-foreground">
            Full Name <span className="text-accent">*</span>
          </label>
          <div className="relative">
            <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="contact-name"
              name="name"
              placeholder="Enter your full name"
              required
              className={iconInputClass}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-email" className="text-sm font-medium text-foreground">
            Email Address <span className="text-accent">*</span>
          </label>
          <div className="relative">
            <MailIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="contact-email"
              name="email"
              type="email"
              placeholder="Enter your email"
              required
              className={iconInputClass}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-subject" className="text-sm font-medium text-foreground">
          Subject <span className="text-accent">*</span>
        </label>
        <select id="contact-subject" name="subject" required defaultValue="" className={inputClass}>
          <option value="" disabled>
            Select a subject
          </option>
          {SUBJECTS.map((subject) => (
            <option key={subject} value={subject}>
              {subject}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="contact-message" className="text-sm font-medium text-foreground">
          Your Message <span className="text-accent">*</span>
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={6}
          placeholder="Type your message here..."
          required
          maxLength={MESSAGE_MAX}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={inputClass}
        />
        <span className="self-end text-xs text-muted">
          {message.length}/{MESSAGE_MAX}
        </span>
      </div>

      {/* Spam trap (CF-01): hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="contact-leave-blank">Leave this empty</label>
        <input id="contact-leave-blank" name="leave_blank" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {/* A new token after each failed send: Turnstile tokens work once. */}
      <Turnstile action="contact" resetKey={state} />

      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}

      <SubmitButton
        className="inline-flex w-fit items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover disabled:opacity-50"
        pendingLabel="Sending..."
      >
        <SendIcon className="h-4 w-4" />
        Send Message
      </SubmitButton>
    </form>
  );
}
