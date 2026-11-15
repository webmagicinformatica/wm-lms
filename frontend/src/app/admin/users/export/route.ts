import { NextRequest } from "next/server";

import { proxyCsvExport } from "@/lib/csv-export-proxy";

/**
 * Users CSV with the list's own filters + sort, plus `ids` (repeatable) for
 * "export selected".
 */
export async function GET(request: NextRequest) {
  return proxyCsvExport(request, {
    backendPath: "/api/admin/users/export.csv",
    filenameBase: "users",
    allowedParams: ["q", "role", "plan", "status", "sort", "order", "ids"],
    label: "users",
  });
}
