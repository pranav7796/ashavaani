import { listSyncedToday } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const flagged = url.searchParams.get("flagged") === "1"
  const type = url.searchParams.get("type") || ""
  const ward = url.searchParams.get("ward") || ""
  const rows = (await listSyncedToday()).filter((visit) => {
    if (flagged && !visit.high_risk) return false
    if (type && visit.visit_type !== type) return false
    if (ward && visit.ward !== ward) return false
    return true
  })
  const header = "created_at,household,ward,visit_type,worker,high_risk,reasons,complaints"
  const body = rows.map((visit) =>
    [visit.created_at, visit.household_name, visit.ward, visit.visit_type, visit.worker, visit.high_risk ? "yes" : "no", visit.reasons, visit.complaints]
      .map((cell) => `"${String(cell ?? "").replace(/"/g, "\"\"")}"`)
      .join(","),
  )
  return new Response([header, ...body].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=ashavaani-today.csv",
    },
  })
}
