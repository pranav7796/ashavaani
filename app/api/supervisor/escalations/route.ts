import { listQueries } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const escalations = (await listQueries({ since: start.toISOString() }))
    .filter((row) => row.triage.level !== "self_care")
    .map((row) => ({
      id: row.id,
      household_name: row.household_name,
      level: row.triage.level,
      status: row.status,
      text: row.text,
      reasons: row.triage.reasons,
    }))
  return Response.json({ escalations })
}
