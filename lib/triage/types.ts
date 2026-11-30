import type { UiLang } from "../i18n"

/** Highest first. The LLM can raise a level, never lower one that a rule set. */
export type TriageLevel = "emergency" | "urgent" | "visit" | "self_care"

export const LEVEL_RANK: Record<TriageLevel, number> = { emergency: 3, urgent: 2, visit: 1, self_care: 0 }

export function higher(a: TriageLevel, b: TriageLevel): TriageLevel {
  return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b
}

/** When the ASHA hears about it: now (urgent list), this week (visit list), or the daily digest. */
export type Notify = "now" | "this_week" | "digest"

export function notifyFor(level: TriageLevel): Notify {
  if (level === "emergency" || level === "urgent") return "now"
  if (level === "visit") return "this_week"
  return "digest"
}

export type TriageResult = {
  level: TriageLevel
  notify: Notify
  /** Content-library topic id, or null when no topic matched. */
  topic: string | null
  /** English, for the ASHA: which rule or symptom set the level. */
  reasons: string[]
  symptoms: string[]
  /** What the patient sees and hears, in their language. */
  reply: string
  source: "rules" | "rules+llm"
}

export type QueryStatus = "open" | "seen" | "resolved"

export type PatientQuery = {
  id: string
  created_at: string
  household_id: string
  household_name: string
  ward: string | null
  text: string
  lang: UiLang
  triage: TriageResult
  status: QueryStatus
  /** Set when the ASHA re-escalates something AshaVaani answered on its own. */
  asha_escalated?: boolean
  updated_at?: string
}
