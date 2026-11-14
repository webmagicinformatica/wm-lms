import Link from "next/link";

import { BuyClassroomButton } from "@/components/checkout/buy-classroom-button";
import { AddToCartButton } from "@/components/checkout/add-to-cart-button";
import { ClockIcon, StarIcon } from "@/components/ui/icons";
import { ClassroomCatalogDetail } from "@/lib/types";
import { formatMoney } from "@/lib/format-money";

export function StickyCtaSidebar({
  classroom,
  isFree,
  isFullyEnrolled,
  isLoggedIn,
}: {
  classroom: ClassroomCatalogDetail;
  isFree: boolean;
  isFullyEnrolled: boolean;
  isLoggedIn: boolean;
}) {
  return (
    <aside className="h-fit min-w-0 overflow-hidden rounded-xl border border-border bg-surface shadow-xl">
      <div className="h-1.5 bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500" />
      <div className="p-6">
        <p className="text-3xl font-bold tracking-tight text-foreground">
          {isFree ? "Free" : formatMoney(classroom.price, classroom.currency)}
        </p>

        {(classroom.rating != null || classroom.duration_text) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {classroom.rating != null && (
              <span className="flex items-center gap-1">
                <StarIcon className="h-3.5 w-3.5 text-accent" />
                <span className="font-medium text-foreground">{classroom.rating}</span>
                {classroom.rating_count != null && `(${classroom.rating_count.toLocaleString()})`}
              </span>
            )}
            {classroom.duration_text && (
              <span className="flex min-w-0 items-center gap-1">
                <ClockIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{classroom.duration_text}</span>
              </span>
            )}
          </div>
        )}

        <div className="mt-5">
          {isFullyEnrolled ? (
            <Link
              href="/student/my-courses"
              className="block rounded-md bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              Go to my courses
            </Link>
          ) : !isLoggedIn ? (
            <Link
              href="/login"
              className="block rounded-md bg-accent px-4 py-2.5 text-center text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              Log in to enroll
            </Link>
          ) : (
            <div className="flex min-w-0 flex-col gap-2">
              <BuyClassroomButton
                classroomId={classroom.id}
                classroomTitle={classroom.title}
                isFree={isFree}
                batches={classroom.batches}
              />
              <AddToCartButton target={{ classroomId: classroom.id }} />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
