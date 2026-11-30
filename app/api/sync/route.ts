import type { Escalation, EscalationKind, EscalationStatus } from "@/lib/escalation"
import { listEscalations, upsertEscalations, upsertVisits } from "@/lib/server/store"
import type { SavedVisit } from "@/lib/types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function asVisit(value: unknown): SavedVisit | null {
  if (!value || typeof value !== "object") return null
  const visit = value as SavedVisit
  if (typeof visit.id !== "string" || !visit.id.trim()) return null
  if (typeof visit.created_at !== "string" || typeof visit.household_name !== "string") return null
  if (!visit.fields || typeof visit.fields !== "object") return null
  return visit
}

function asKind(value: unknown): EscalationKind | null {
  return value === "red_flag" || value === "unclear" ? value : null
}

function asStatus(value: unknown): EscalationStatus | null {
  return value === "queued" || value === "sent" || value === "seen" ? value : null
}

function asEscalation(value: unknown): Escalation | null {
  if (!value || typeof value !== "object") return null
  const row = value as Escalation
  const kind = asKind(row.kind)
  const status = asStatus(row.status)
  if (typeof row.id !== "string" || !row.id.trim()) return null
  if (typeof row.created_at !== "string" || typeof row.household_name !== "string") return null
  if (typeof row.transcript !== "string" || !kind || !status) return null
  return {
    id: row.id,
    created_at: row.created_at,
    household_id: typeof row.household_id === "string" ? row.household_id : "",
    household_name: row.household_name,
    kind,
    reasons: Array.isArray(row.reasons) ? row.reasons.filter((item): item is string => typeof item === "string") : [],
    status,
    transcript: row.transcript,
    synced: Boolean(row.synced),
  }
}

export async function GET() {
  return Response.json({ escalations: listEscalations() })
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { visits?: unknown; escalations?: unknown } | null
  const visits = Array.isArray(body?.visits) ? body.visits.map(asVisit).filter((visit): visit is SavedVisit => visit != null) : []
  const escalations = Array.isArray(body?.escalations)
    ? body.escalations.map(asEscalation).filter((row): row is Escalation => row != null)
    : []
  const ids = visits.length > 0 ? upsertVisits(visits) : []
  const escalationIds = escalations.length > 0 ? upsertEscalations(escalations) : []
  return Response.json({ ok: true, ids, escalationIds })
}
