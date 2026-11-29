import { NextRequest } from "next/server";

import { proxyCsvExport } from "@/lib/csv-export-proxy";

/** Premium members CSV: the Members tab's filter (`show`) and search (`q`). */
export async function GET(request: NextRequest) {
  return proxyCsvExport(request, {
    backendPath: "/api/admin/premium/members/export.csv",
    filenameBase: "premium-members",
    allowedParams: ["show", "q"],
    label: "Premium members",
  });
}
