import { makeCard } from "../card"
import type { Household, SpeechLanguage, VisitCard, VisitFields, VisitType } from "../types"

const VISIT_TYPES = new Set<VisitType>(["anc", "pnc", "immunisation", "tb_followup", "child", "home"])
const LANGUAGES = new Set<SpeechLanguage>(["hi", "kn", "mixed", "en"])

const SYSTEM = `You extract one ASHA home-visit card from a spoken transcript.
The transcript may be Hindi, Kannada, English, or mixed, often written in Latin letters.
Return only JSON with this shape:
{
  "visit_type": "anc" | "pnc" | "child" | "home",
  "language": "hi" | "kn" | "mixed" | "en",
  "fields": {
    "bp_systolic": number | null,
    "bp_diastolic": number | null,
    "weight_kg": number | null,
    "hb": number | null,
    "iron_tablets": boolean | null,
    "pregnancy_week": number | null,
    "complaints": string[],
    "next_date": "YYYY-MM-DD" | null
  },
  "readback": string
}
Rules:
- Use null when a field was not spoken. Do not invent measurements.
- complaints are short English labels such as "stomach pain", "fever", "high fever", "bleeding", "convulsions", "reduced fetal movement", "headache", "swelling", "vomiting".
- iron_tablets is true if iron or IFA tablets were given, false if refused or not given, null if not mentioned.
- "BP 140 by 90" means systolic 140 and diastolic 90. "58 kilo" means weight_kg 58. "pete dard" means stomach pain.
- If a previous card is provided, change only the fields this utterance corrects.
- readback is one short Hinglish paragraph the worker hears, and it must end with "Sahi hai?".
- Do not give medical advice, doses, or treatment.`

function endpoint(): { url: string; model: string; key: string } | null {
  const key = process.env.LLM_API_KEY?.trim()
  if (!key) return null
  const base = (process.env.LLM_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/$/, "")
  const model = process.env.LLM_MODEL?.trim() || "gpt-4o-mini"
  return { url: `${base}/chat/completions`, model, key }
}

export function llmConfigured(): boolean {
  return endpoint() != null
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value)
  return null
}

function asFields(value: unknown): VisitFields {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {}
  const complaints = Array.isArray(source.complaints)
    ? source.complaints.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 8)
    : []
  const next = typeof source.next_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(source.next_date) ? source.next_date : null
  return {
    bp_systolic: asNumber(source.bp_systolic),
    bp_diastolic: asNumber(source.bp_diastolic),
    weight_kg: asNumber(source.weight_kg),
    hb: asNumber(source.hb),
    iron_tablets: typeof source.iron_tablets === "boolean" ? source.iron_tablets : null,
    pregnancy_week: asNumber(source.pregnancy_week),
    complaints,
    next_date: next,
    vaccines_given: Array.isArray(source.vaccines_given)
      ? source.vaccines_given.filter((item): item is string => typeof item === "string")
      : [],
    tb_doses_missed: asNumber(source.tb_doses_missed),
    haemoptysis: typeof source.haemoptysis === "boolean" ? source.haemoptysis : null,
  }
}

function mergeFields(previous: VisitFields | null, next: VisitFields): VisitFields {
  if (!previous) return next
  return {
    bp_systolic: next.bp_systolic ?? previous.bp_systolic,
    bp_diastolic: next.bp_diastolic ?? previous.bp_diastolic,
    weight_kg: next.weight_kg ?? previous.weight_kg,
    hb: next.hb ?? previous.hb,
    iron_tablets: next.iron_tablets ?? previous.iron_tablets,
    pregnancy_week: next.pregnancy_week ?? previous.pregnancy_week,
    complaints: next.complaints.length > 0 ? next.complaints : previous.complaints,
    next_date: next.next_date ?? previous.next_date,
    vaccines_given: next.vaccines_given.length > 0 ? next.vaccines_given : previous.vaccines_given,
    tb_doses_missed: next.tb_doses_missed ?? previous.tb_doses_missed,
    haemoptysis: next.haemoptysis ?? previous.haemoptysis,
  }
}

function applyReadback(card: VisitCard, spoken: unknown): VisitCard {
  if (typeof spoken !== "string" || !spoken.trim()) return card
  let text = spoken.trim().replace(/sahi hai\??$/i, "").trim()
  const refers = /refer to phc today/i.test(text)
  if (card.high_risk.flag && !refers) text = `${text} Refer to PHC today.`
  if (!card.high_risk.flag) text = text.replace(/refer to phc today\.?/gi, "").trim()
  text = text.replace(/\s+/g, " ").replace(/\s+\./g, ".")
  return { ...card, readback: `${text} Sahi hai?` }
}

export async function extractWithLlm(input: {
  transcript: string
  household: Household
  previous?: VisitCard | null
}): Promise<VisitCard> {
  const target = endpoint()
  if (!target) throw new Error("LLM_API_KEY not set")
  // Anthropic's OpenAI-compatible endpoint rejects temperature on current Claude
  // models and only accepts json_schema for response_format, so send neither.
  // The system prompt asks for JSON and the parser below strips code fences.
  const anthropic = new URL(target.url).hostname.endsWith("anthropic.com")
  const tuning = anthropic ? {} : { temperature: 0, response_format: { type: "json_object" } }
  const response = await fetch(target.url, {
    method: "POST",
    signal: AbortSignal.timeout(20000),
    headers: {
      Authorization: `Bearer ${target.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: target.model,
      ...tuning,
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: JSON.stringify({
            transcript: input.transcript,
            household: {
              name: input.household.name,
              pregnant: input.household.pregnant,
              pregnancy_week: input.household.pregnancy_week,
              status: input.household.status,
            },
            previous: input.previous ?? null,
          }),
        },
      ],
    }),
  })
  if (!response.ok) throw new Error(`LLM HTTP ${response.status}`)
  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] }
  const content = payload.choices?.[0]?.message?.content
  if (!content) throw new Error("LLM returned an empty message")
  const parsed = JSON.parse(content.replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/\s*```$/, "")) as {
    visit_type?: unknown
    language?: unknown
    fields?: unknown
    readback?: unknown
  }
  const visitType = VISIT_TYPES.has(parsed.visit_type as VisitType)
    ? (parsed.visit_type as VisitType)
    : (input.previous?.visit_type ?? (input.household.pregnant ? "anc" : "home"))
  const language = LANGUAGES.has(parsed.language as SpeechLanguage) ? (parsed.language as SpeechLanguage) : "mixed"
  const fields = mergeFields(input.previous?.fields ?? null, asFields(parsed.fields))
  return applyReadback(makeCard(input.household, visitType, language, fields), parsed.readback)
}
