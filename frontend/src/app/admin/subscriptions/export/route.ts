import { NextRequest } from "next/server";

import { proxyCsvExport } from "@/lib/csv-export-proxy";

/** Subscriptions CSV: the table's status/plan/search filters or just the selected `ids`. */
export async function GET(request: NextRequest) {
  return proxyCsvExport(request, {
    backendPath: "/api/admin/subscriptions/export.csv",
    filenameBase: "subscriptions",
    allowedParams: ["status", "plan", "q", "ids"],
    label: "subscriptions",
  });
}
