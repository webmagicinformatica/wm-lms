import { NextRequest } from "next/server";

import { proxyCsvExport } from "@/lib/csv-export-proxy";

/** Users CSV (name, email, phone, role, joined), with the users table's role + search filters. */
export async function GET(request: NextRequest) {
  return proxyCsvExport(request, {
    backendPath: "/api/admin/exports/users.csv",
    filenameBase: "users",
    allowedParams: ["role", "q"],
    label: "users",
  });
}
