import { deleteAllQueries, deleteAllVisits } from "@/lib/server/store"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST() {
  await deleteAllVisits()
  await deleteAllQueries()
  return Response.json({ ok: true })
}
