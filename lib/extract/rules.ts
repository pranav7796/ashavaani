import { defaultVisitType, emptyFields, makeCard } from "../card"
import { normalizeSpeech } from "../speech-text"
import type { Household, SpeechLanguage, VisitCard, VisitFields, VisitType } from "../types"

type Mentioned = {
  bp: boolean
  weight_kg: boolean
  hb: boolean
  iron_tablets: boolean
  pregnancy_week: boolean
  complaints: boolean
  next_date: boolean
  visit_type: boolean
}

type Parsed = {
  visit_type?: VisitType
  language: SpeechLanguage
  fields: VisitFields
  mentioned: Mentioned
}

const COMPLAINTS: { label: string; re: RegExp }[] = [
  { label: "high fever", re: /\b(high fever|tez bukhaar|tez bukhar|bahut bukhar|bahut bukhaar|tumba jwara)\b/ },
  { label: "fever", re: /\b(bukhaar|bukhar|fever|jwara|jwar)\b/ },
  { label: "bleeding", re: /\b(bleeding|khoon|khun|rakta)\b/ },
  { label: "convulsions", re: /\b(convulsion|convulsions|daura|daure|mirgi|fits|fit)\b/ },
  {
    label: "reduced fetal movement",
    re: /(fetal movement|reduced movement|baby hil|baby move|baby chal|hil nahi|movement kam|movement nahi|movement nahin|chal nahi|kick nahi|bachcha nahi hil)/,
  },
  { label: "stomach pain", re: /(pete dard|pet dard|pet mein dard|stomach pain|hottu novu|hotte novu)/ },
  { label: "headache", re: /(sir dard|sar dard|headache|tale novu|thale novu)/ },
  { label: "swelling", re: /\b(sujan|soojan|swelling)\b/ },
  { label: "vomiting", re: /\b(ulti|vomiting)\b/ },
  { label: "dizziness", re: /\b(chakkar|dizziness|dizzy)\b/ },
]

function detectLanguage(raw: string, text: string): SpeechLanguage {
  const hi =
    /[\u0900-\u097F]/.test(raw) ||
    /\b(hai|hain|tha|thi|diya|diye|dard|bukhaar|bukhar|hafte|nahi|nahin|garbh|di|sahi|pet|pete|wazan|vajan)\b/.test(text)
  const kn =
    /[\u0C80-\u0CFF]/.test(raw) ||
    /\b(ide|aagide|kottide|novu|jwara|tumba|haudu|howdu|houdu|illa|hottu|hotte|thale|tale)\b/.test(text)
  const en = /\b(bp|weight|kilo|kg|iron|tablet|tablets|fever|bleeding|week|weeks|stomach|high)\b/.test(text)
  if ((hi && kn) || (hi && en) || (kn && en)) return "mixed"
  if (hi) return "hi"
  if (kn) return "kn"
  return "en"
}

function addDays(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

function parseUtterance(raw: string): Parsed {
  const text = normalizeSpeech(raw)
  const fields = emptyFields()
  const mentioned: Mentioned = {
    bp: false,
    weight_kg: false,
    hb: false,
    iron_tablets: false,
    pregnancy_week: false,
    complaints: false,
    next_date: false,
    visit_type: false,
  }

  const bp =
    text.match(/\b(?:bp|blood pressure)\s*(\d{2,3})\s*(?:by|on|and|over)\s*(\d{2,3})\b/) ??
    text.match(/\b(\d{2,3})\s*(?:by|over)\s*(\d{2,3})\b/)
  if (bp) {
    fields.bp_systolic = Number(bp[1])
    fields.bp_diastolic = Number(bp[2])
    mentioned.bp = true
  }

  const weight =
    text.match(/\b(?:weight|wazan|vajan|vazan|tooka|tuka)\s*(\d{2,3}(?:\.\d+)?)\b/) ??
    text.match(/\b(\d{2,3}(?:\.\d+)?)\s*(?:kilo|kgs|kg)\b/)
  if (weight) {
    fields.weight_kg = Number(weight[1])
    mentioned.weight_kg = true
  }

  const hb = text.match(/\b(?:hb|haemoglobin|hemoglobin)\s*(?:is|of)?\s*(\d{1,2}(?:\.\d+)?)\b/)
  if (hb) {
    fields.hb = Number(hb[1])
    mentioned.hb = true
  }

  const iron = text.match(/\b(iron|ifa|folic)\b.{0,40}/)
  if (iron) {
    const ahead = iron[0]
    const before = text.match(/\b(nahi|nahin|illa|not)\b.{0,16}\b(iron|ifa|folic)\b/)
    fields.iron_tablets = !(/\b(nahi|nahin|illa|not)\b/.test(ahead) || before)
    mentioned.iron_tablets = true
  }

  const week = text.match(/\b(\d{1,2})\s*(?:weeks|week|hafte|hafta|hafton)\b/)
  const month = text.match(/\b(\d{1,2})\s*(?:mahine|mahina|months|month)\b/)
  if (week) {
    fields.pregnancy_week = Number(week[1])
    mentioned.pregnancy_week = true
  } else if (month && Number(month[1]) >= 1 && Number(month[1]) <= 10) {
    fields.pregnancy_week = Number(month[1]) * 4
    mentioned.pregnancy_week = true
  }

  const complaints: string[] = []
  for (const rule of COMPLAINTS) {
    if (rule.label === "fever" && complaints.includes("high fever")) continue
    if (rule.re.test(text)) complaints.push(rule.label)
  }
  if (complaints.length > 0) {
    fields.complaints = complaints
    mentioned.complaints = true
  }

  if (/\b(kal|tomorrow)\b/.test(text)) {
    fields.next_date = addDays(1)
    mentioned.next_date = true
  } else if (/\b(parson|parso)\b/.test(text)) {
    fields.next_date = addDays(2)
    mentioned.next_date = true
  } else if (/(agle hafte|agale hafte|next week)/.test(text)) {
    fields.next_date = addDays(7)
    mentioned.next_date = true
  }

  let visit_type: VisitType | undefined
  if (/\b(pnc|postnatal|prasav|delivery|sutika)\b/.test(text)) visit_type = "pnc"
  else if (/\b(anc|garbh|garbhavati|pregnant|pregnancy)\b/.test(text)) visit_type = "anc"
  else if (/\b(bachcha|baby|child|shishu)\b/.test(text)) visit_type = "child"
  if (visit_type) mentioned.visit_type = true

  return { visit_type, language: detectLanguage(raw, text), fields, mentioned }
}

function applyParsed(previous: VisitCard | null, parsed: Parsed): VisitFields {
  const base: VisitFields = previous
    ? { ...emptyFields(), ...previous.fields, complaints: [...(previous.fields.complaints ?? [])] }
    : emptyFields()
  const take = (mentioned: boolean) => !previous || mentioned
  if (take(parsed.mentioned.bp)) {
    base.bp_systolic = parsed.fields.bp_systolic
    base.bp_diastolic = parsed.fields.bp_diastolic
  }
  if (take(parsed.mentioned.weight_kg)) base.weight_kg = parsed.fields.weight_kg
  if (take(parsed.mentioned.hb)) base.hb = parsed.fields.hb
  if (take(parsed.mentioned.iron_tablets)) base.iron_tablets = parsed.fields.iron_tablets
  if (take(parsed.mentioned.pregnancy_week)) base.pregnancy_week = parsed.fields.pregnancy_week
  if (take(parsed.mentioned.complaints)) base.complaints = [...parsed.fields.complaints]
  if (take(parsed.mentioned.next_date)) base.next_date = parsed.fields.next_date
  return base
}

export function extractWithRules(input: {
  transcript: string
  household: Household
  previous?: VisitCard | null
}): VisitCard {
  const parsed = parseUtterance(input.transcript)
  const previous = input.previous ?? null
  const fields = applyParsed(previous, parsed)
  const visitType =
    previous && !parsed.mentioned.visit_type
      ? previous.visit_type
      : (parsed.visit_type ?? defaultVisitType(input.household))
  const language = parsed.language ?? previous?.language ?? "en"
  return makeCard(input.household, visitType, language, fields)
}
