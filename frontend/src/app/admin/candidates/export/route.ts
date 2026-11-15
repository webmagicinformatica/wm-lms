import { NextRequest } from "next/server";

import { proxyCsvExport } from "@/lib/csv-export-proxy";

/** Candidates CSV: the table's search/skill filters or just the selected `ids`. */
export async function GET(request: NextRequest) {
  return proxyCsvExport(request, {
    backendPath: "/api/admin/candidates/export.csv",
    filenameBase: "candidates",
    allowedParams: ["q", "skill", "ids"],
    label: "candidates",
  });
}
