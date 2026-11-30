import { listQueries, updateQuery } from "@/lib/server/store"
import type { QueryStatus } from "@/lib/triage/types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/** Open counts and the newest urgent questions, for the ASHA home screen. */
export async function GET() {
  const open = (await listQueries({ since: new Date(Date.now() - 7 * 86400000).toISOString() })).filter((query) => query.status === "open")
  const now = open.filter((query) => query.triage.notify === "now")
  return Response.json({
    now: now.length,
    this_week: open.filter((query) => query.triage.notify === "this_week").length,
    urgent: now.slice(0, 3),
  })
}

/** Form posts from the inbox: mark seen, resolve, reopen, or move an AI-answered question to a visit. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null)
  const id = String(form?.get("id") ?? "")
  const action = String(form?.get("action") ?? "")
  const status: Record<string, QueryStatus> = { seen: "seen", resolve: "resolved", reopen: "open" }
  if (id && action === "escalate") await updateQuery(id, { escalate: true })
  else if (id && status[action]) await updateQuery(id, { status: status[action] })
  return Response.redirect(new URL("/inbox", request.url), 303)
}
