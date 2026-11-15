import { NextRequest } from "next/server";

import { proxyCsvExport } from "@/lib/csv-export-proxy";

/** Orders CSV: the table's filters (status, search, date range) or just the selected `ids`. */
export async function GET(request: NextRequest) {
  return proxyCsvExport(request, {
    backendPath: "/api/admin/orders/export.csv",
    filenameBase: "orders",
    allowedParams: ["status", "q", "date_from", "date_to", "course_id", "classroom_id", "ids"],
    label: "orders",
  });
}
