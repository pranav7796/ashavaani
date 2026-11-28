import { extractVisit } from "@/lib/extract/extract"
import { householdById } from "@/lib/households"
import type { VisitCard } from "@/lib/types"

export const runtime = "nodejs"

function asPrevious(value: unknown): VisitCard | null {
  if (!value || typeof value !== "object") return null
  const card = value as VisitCard
  if (typeof card.household_id !== "string" || !card.fields || typeof card.fields !== "object") return null
  return card
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    transcript?: unknown
    household_id?: unknown
    previous?: unknown
  } | null
  const transcript = typeof body?.transcript === "string" ? body.transcript : ""
  const household = householdById(typeof body?.household_id === "string" ? body.household_id : "")
  if (!household) return Response.json({ message: "Unknown household" }, { status: 400 })
  if (!transcript.trim()) return Response.json({ message: "Empty transcript" }, { status: 400 })
  const result = await extractVisit({
    transcript,
    household,
    previous: asPrevious(body?.previous),
  })
  return Response.json(result)
}
