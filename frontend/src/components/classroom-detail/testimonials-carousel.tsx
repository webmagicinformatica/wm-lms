"use client";

import { useRef } from "react";

import { StarIcon, ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { ClassroomTestimonial } from "@/lib/types";

export function TestimonialsCarousel({ testimonials }: { testimonials: ClassroomTestimonial[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (testimonials.length === 0) return null;

  function scroll(direction: "left" | "right") {
    const el = scrollRef.current;
    if (!el) return;
    const amount = Math.min(el.clientWidth * 0.9, 400);
    el.scrollBy({ left: direction === "left" ? -amount : amount, behavior: "smooth" });
  }

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-foreground">What our learners say</h2>
        {testimonials.length > 1 && (
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => scroll("left")}
              aria-label="Scroll testimonials left"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted transition-colors hover:border-accent hover:text-foreground"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              aria-label="Scroll testimonials right"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted transition-colors hover:border-accent hover:text-foreground"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
      <div ref={scrollRef} className="flex min-w-0 snap-x scroll-smooth gap-4 overflow-x-auto pb-2">
        {testimonials.map((testimonial) => (
          <figure
            key={testimonial.id}
            className="flex w-80 shrink-0 snap-start flex-col gap-3 rounded-xl border border-border bg-surface p-5 shadow-sm"
          >
            <div className="flex gap-0.5 text-accent">
              {Array.from({ length: 5 }).map((_, i) => (
                <StarIcon key={i} className="h-3.5 w-3.5" />
              ))}
            </div>
            <blockquote className="text-sm leading-relaxed text-foreground">
              &ldquo;{testimonial.quote}&rdquo;
            </blockquote>
            <figcaption className="mt-auto flex items-center gap-3 border-t border-border pt-3">
              {testimonial.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={testimonial.photo_url}
                  alt={testimonial.author_name}
                  className="h-10 w-10 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-semibold text-accent">
                  {testimonial.author_name.charAt(0).toUpperCase()}
                </span>
              )}
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-foreground">{testimonial.author_name}</span>
                {(testimonial.author_title || testimonial.author_company) && (
                  <span className="text-xs text-muted">
                    {[testimonial.author_title, testimonial.author_company].filter(Boolean).join(" · ")}
                  </span>
                )}
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
