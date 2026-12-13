"use server";

/** Server Actions for the certification "Exam domains" panel (Phase 8c, Map with AI). */
import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";
import { PATH_AI_API, editHref, type DomainsProposal, type Proposal } from "@/lib/path-ai";
import type { CertificationDetail } from "@/lib/types";

/**
 * "Save domains": apply writes the domain names and weights. The existing
 * exam form also keeps a "covered in" course per domain, so where a domain
 * has none after apply and the AI matched it to a course already on this
 * track, that course is filled in too (a second PATCH on the certification).
 */
export async function applyDomainsProposalAction(id: string, certificationId: string): Promise<ActionResult> {
  try {
    const proposal = await apiFetch<Proposal<DomainsProposal>>(`${PATH_AI_API}/proposals/${id}`);
    if (proposal.action !== "domains") return { ok: false, error: "This isn't a domain map." };
    await apiFetch(`${PATH_AI_API}/proposals/${id}/apply`, { method: "POST", body: JSON.stringify({}) });

    const cert = await apiFetch<CertificationDetail>(`/api/admin/certifications/${certificationId}`);
    const onTrack = new Set(cert.items.map((i) => i.course_id));
    const mapped = new Map(
      (proposal.proposal?.domains ?? []).map((d) => [
        d.name.trim().toLowerCase(),
        d.covered_by.find((c) => onTrack.has(c.course_id))?.course_id ?? null,
      ]),
    );
    let changed = false;
    const domains = cert.exam_domains.map((d) => {
      const courseId = d.course_id ?? mapped.get(d.name.trim().toLowerCase()) ?? null;
      if (courseId !== d.course_id) changed = true;
      return { ...d, course_id: courseId };
    });
    if (changed) {
      await apiFetch(`/api/admin/certifications/${certificationId}`, {
        method: "PATCH",
        body: JSON.stringify({ exam_domains: domains }),
      });
    }
    revalidatePath(editHref("certification", certificationId));
    revalidatePath("/certifications", "layout");
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't save the domains.");
  }
}
