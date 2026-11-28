import { deleteAllVisits } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST() {
  deleteAllVisits()
  return Response.json({ ok: true })
}