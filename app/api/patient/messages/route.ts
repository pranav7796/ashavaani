import { householdById } from "@/lib/households"
import type { UiLang } from "@/lib/i18n"
import { getQuery, listQueries, upsertQuery } from "@/lib/server/store"
import { triage } from "@/lib/triage/triage"
import type { PatientQuery } from "@/lib/triage/types"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Demo only: there is no login, so anyone can read any demo household's questions.
// A real deployment needs patient sign-in and consent before this route goes live.

export async function GET(request: Request) {
  const householdId = new URL(request.url).searchParams.get("household_id") || ""
  if (!householdById(householdId)) return Response.json({ message: "Unknown household" }, { status: 400 })
  return Response.json({ queries: await listQueries({ householdId, limit: 30 }) })
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    id?: unknown
    created_at?: unknown
    household_id?: unknown
    text?: unknown
    lang?: unknown
  } | null
  const household = householdById(typeof body?.household_id === "string" ? body.household_id : "")
  if (!household) return Response.json({ message: "Unknown household" }, { status: 400 })
  const text = typeof body?.text === "string" ? body.text.trim().slice(0, 1000) : ""
  if (!text) return Response.json({ message: "Empty message" }, { status: 400 })
  const id = typeof body?.id === "string" && /^[\w-]{8,64}$/.test(body.id) ? body.id : crypto.randomUUID()
  // A resend of a message already stored keeps the ASHA's status on it.
  const existing = await getQuery(id)
  if (existing) return Response.json({ query: existing })
  const lang: UiLang = body?.lang === "kn" || body?.lang === "en" ? body.lang : "hi"
  const createdAt =
    typeof body?.created_at === "string" && !Number.isNaN(Date.parse(body.created_at)) ? body.created_at : new Date().toISOString()
  const query: PatientQuery = {
    id,
    created_at: createdAt,
    household_id: household.id,
    household_name: household.name,
    ward: household.ward ?? null,
    text,
    lang,
    triage: await triage({ text, household, lang }),
    status: "open",
  }
  await upsertQuery(query)
  return Response.json({ query })
}
