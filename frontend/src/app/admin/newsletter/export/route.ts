import { NextRequest } from "next/server";

import { proxyCsvExport } from "@/lib/csv-export-proxy";

/** Newsletter subscribers CSV (email, subscribed at). */
export async function GET(request: NextRequest) {
  return proxyCsvExport(request, {
    backendPath: "/api/admin/newsletter/subscribers/export.csv",
    filenameBase: "newsletter-subscribers",
    allowedParams: ["q"],
    label: "newsletter subscribers",
  });
}
