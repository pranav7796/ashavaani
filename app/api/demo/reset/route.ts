import { deleteAllEscalations, deleteAllVisits } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST() {
  deleteAllVisits()
  deleteAllEscalations()
  return Response.json({ ok: true })
}