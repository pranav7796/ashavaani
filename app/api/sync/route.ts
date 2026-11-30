import { upsertVisits } from "@/lib/server/store"
import type { SavedVisit } from "@/lib/types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Patient questions go through /api/patient/messages, not this route.

function asVisit(value: unknown): SavedVisit | null {
  if (!value || typeof value !== "object") return null
  const visit = value as SavedVisit
  if (typeof visit.id !== "string" || !visit.id.trim()) return null
  if (typeof visit.created_at !== "string" || typeof visit.household_name !== "string") return null
  if (!visit.fields || typeof visit.fields !== "object") return null
  return visit
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { visits?: unknown } | null
  const visits = Array.isArray(body?.visits) ? body.visits.map(asVisit).filter((visit): visit is SavedVisit => visit != null) : []
  const ids = await upsertVisits(visits)
  return Response.json({ ok: true, ids })
}
