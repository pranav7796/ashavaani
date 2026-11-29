import { defaultVisitType, emptyFields, makeCard } from "../card"
import { spellNumbers } from "../numbers"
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
  vaccines_given: boolean
  tb_doses_missed: boolean
  haemoptysis: boolean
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
  { label: "convulsions", re: /\b(convulsion|convulsions|mirgi|fits|fit)\b|(?<!ka )(?<!ke )\b(daura|daure)\b/ },
  { label: "blurred vision", re: /(blurred vision|blurred|dheere dikhai|dikhai nahi|kannu malagilla)/ },
  { label: "face or hand swelling", re: /(face swelling|hand swelling|face sujan|haath sojan|haath sujan|muka sujan|mukha sujan)/ },
  { label: "not feeding", re: /(not feeding|doodh nahi|haal nahi|feeding nahi|haalu kuduvudilla)/ },
  { label: "fast breathing", re: /(fast breathing|tez saans|saans tez|vegavaagi usir)/ },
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
  const deva = /[\u0900-\u097F]/.test(raw)
  const knda = /[\u0C80-\u0CFF]/.test(raw)
  const hi =
    deva ||
    /\b(hai|hain|tha|thi|diya|diye|dard|bukhaar|bukhar|hafte|nahi|nahin|garbh|di|sahi|pet|pete|wazan|vajan|mahine|mahina|ka|ki|ke)\b/.test(
      text,
    )
  const kn =
    knda ||
    /\b(ide|aagide|kottide|novu|jwara|tumba|haudu|howdu|houdu|illa|hottu|hotte|thale|tale|eshtu|adakke)\b/.test(text)
  if (deva && knda) return "mixed"
  if (knda && !deva) return "kn"
  if (deva && !knda) return "hi"
  if (kn && !hi) return "kn"
  if (hi) return "hi"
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
  const text = spellNumbers(normalizeSpeech(raw))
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
    vaccines_given: false,
    tb_doses_missed: false,
    haemoptysis: false,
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
  const month = text.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:mahine|mahina|months|month)\b/)
  const wordMonth: [RegExp, number][] = [
    [/\b(first|pehla|pehli)\b/, 1],
    [/\b(second|doosra|dusra)\b/, 2],
    [/\b(third|teesra)\b/, 3],
    [/\b(fourth|chautha)\b/, 4],
    [/\b(fifth|5th|paanchve|paanchva|paanchvan|panchve|panchva)\b/, 5],
    [/\b(sixth|chhattha|chhatha)\b/, 6],
    [/\b(seventh|saatva|saatvan)\b/, 7],
    [/\b(eighth|aathva)\b/, 8],
    [/\b(ninth|nauva)\b/, 9],
  ]
  if (week) {
    fields.pregnancy_week = Number(week[1])
    mentioned.pregnancy_week = true
  } else if (month && Number(month[1]) >= 1 && Number(month[1]) <= 10) {
    fields.pregnancy_week = Number(month[1]) * 4
    mentioned.pregnancy_week = true
  } else if (/\b(month|mahina|mahine|pregnancy)\b/.test(text)) {
    const named = wordMonth.find(([pattern]) => pattern.test(text))
    if (named) {
      fields.pregnancy_week = named[1] * 4
      mentioned.pregnancy_week = true
    }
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

  const vaccines: string[] = []
  for (const [pattern, label] of [
    [/\b(polio|opv)\b/, "polio"],
    [/\bbcg\b/, "bcg"],
    [/\bpentavalent\b/, "pentavalent"],
    [/\b(measles|khasra)\b/, "measles"],
    [/\bdpt\b/, "dpt"],
  ] as [RegExp, string][]) {
    if (pattern.test(text)) vaccines.push(label)
  }
  if (vaccines.length > 0) {
    fields.vaccines_given = vaccines
    mentioned.vaccines_given = true
  }

  const missed =
    text.match(/\b(\d{1,2})\s*(?:doses|dose)\s*(?:missed|miss|chhoot|chhut)\b/) ??
    text.match(/\b(?:teen|three)\s*(?:doses|dose)\b.*\b(?:missed|miss|chhoot|chhut)\b/)
  if (missed) {
    fields.tb_doses_missed = missed[1] ? Number(missed[1]) : 3
    mentioned.tb_doses_missed = true
  }
  if (/\b(haemoptysis|hemoptysis|blood in sputum|khoon thook|thook mein khoon)\b/.test(text)) {
    fields.haemoptysis = true
    mentioned.haemoptysis = true
  }

  let visit_type: VisitType | undefined
  if (/\b(tb|dots|tuberculosis)\b/.test(text) || mentioned.tb_doses_missed || mentioned.haemoptysis) visit_type = "tb_followup"
  else if (/\b(immunisation|immunization|vaccine|tika|teeka)\b/.test(text) || vaccines.length > 0) visit_type = "immunisation"
  else if (/\b(pnc|postnatal|prasav|delivery|sutika)\b/.test(text)) visit_type = "pnc"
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
  if (take(parsed.mentioned.vaccines_given)) base.vaccines_given = [...(parsed.fields.vaccines_given ?? [])]
  if (take(parsed.mentioned.tb_doses_missed)) base.tb_doses_missed = parsed.fields.tb_doses_missed
  if (take(parsed.mentioned.haemoptysis)) base.haemoptysis = parsed.fields.haemoptysis
  return base
}

export function extractWithRules(input: {
  transcript: string
  household: Household
  previous?: VisitCard | null
}): VisitCard {
  const parsed = parseUtterance(input.transcript)
  const previous = input.previous && input.previous.household_id === input.household.id ? input.previous : null
  const fields = applyParsed(previous, parsed)
  const visitType =
    previous && !parsed.mentioned.visit_type
      ? previous.visit_type
      : (parsed.visit_type ?? defaultVisitType(input.household))
  const language = parsed.language ?? previous?.language ?? "en"
  return makeCard(input.household, visitType, language, fields)
}
