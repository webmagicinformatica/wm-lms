import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { CourseCatalogDetail, InstructorSlot, InstructorSlotPublic } from "@/lib/types";
import type { Role } from "@/lib/session";
import { TalkToInstructorPanel } from "@/components/lesson-viewer/talk-to-instructor-panel";

/** Whether the study bar shows "Ask instructor": 1:1 sessions are live
 * training (Admin > Site features) and are for learners booking time --
 * students, plus admins (same STUDENT-or-ADMIN pattern used elsewhere, handy
 * for checking the booking flow). Instructors and signed-out visitors don't
 * get the button. */
export function showAskInstructor(liveTrainingEnabled: boolean, role: Role | null) {
  return liveTrainingEnabled && (role === "STUDENT" || role === "ADMIN");
}

/** Contents of the "Ask instructor" dialog: the booking panel on the
 * Premium plan, otherwise an upgrade prompt. */
export async function AskInstructorContent({ course }: { course: CourseCatalogDetail }) {
  const hasPremiumAccess = await apiFetch<{ has_premium_access: boolean }>("/api/me/premium-access").then(
    (r) => r.has_premium_access,
  );
  if (!hasPremiumAccess) {
    return (
      <div className="flex flex-col gap-3 text-sm text-muted">
        <p>
          Book a 1:1 doubt-solving session with {course.instructor_name} -- one 30-minute slot per week, available on
          the Premium plan.
        </p>
        <Link
          href="/pricing"
          className="inline-flex min-h-10 items-center self-start rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
        >
          Upgrade to Premium
        </Link>
      </div>
    );
  }
  const [openSlots, myBooking] = await Promise.all([
    apiFetch<InstructorSlotPublic[]>(`/api/instructors/${course.instructor_id}/slots`),
    apiFetch<InstructorSlot | null>(`/api/instructors/${course.instructor_id}/slots/mine`),
  ]);
  return (
    <TalkToInstructorPanel
      instructorId={course.instructor_id}
      instructorName={course.instructor_name}
      slots={openSlots}
      initialBooking={myBooking}
    />
  );
}
