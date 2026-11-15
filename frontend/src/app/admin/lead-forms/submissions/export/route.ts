import { NextRequest } from "next/server";

import { proxyCsvExport } from "@/lib/csv-export-proxy";

/** Lead-form submissions CSV, one column per form field, with the submissions table's filters. */
export async function GET(request: NextRequest) {
  return proxyCsvExport(request, {
    backendPath: "/api/admin/exports/lead-submissions.csv",
    filenameBase: "lead-submissions",
    allowedParams: ["lead_form_id", "classroom_id", "q"],
    label: "lead submissions",
  });
}
