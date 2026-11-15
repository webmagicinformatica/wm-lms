import { NextRequest } from "next/server";

import { proxyCsvExport } from "@/lib/csv-export-proxy";

/** Quiz attempts CSV: the table's filters or just the selected `ids`. */
export async function GET(request: NextRequest) {
  return proxyCsvExport(request, {
    backendPath: "/api/admin/quiz-attempts/export.csv",
    filenameBase: "quiz-attempts",
    allowedParams: ["q", "passed", "is_practice", "quiz_id", "course_id", "ids"],
    label: "quiz attempts",
  });
}
