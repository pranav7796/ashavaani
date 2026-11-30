import { ESCALATION_NOTICE, type EscalationKind } from "./escalation"
import { extractWithRules } from "./extract/rules"
import { matchInfoCard, type InfoCard } from "./info-cards"
import type { Household } from "./types"

export type TriageResult =
  | { outcome: "card"; card: InfoCard }
  | { outcome: "escalate"; kind: EscalationKind; reasons: string[]; notice: typeof ESCALATION_NOTICE }

const WORRY =
  /worried|\bworry\b|chinta|चिंता|ಚಿಂತ|pareshan|pareshaan|dar lag|chinte|anxiety/i

/** Checklist and approved cards only. No generated health text. */
export function triagePatient(transcript: string, household: Household): TriageResult {
  const text = transcript.trim()
  const visit = extractWithRules({ transcript: text, household })
  if (visit.high_risk.flag) {
    return {
      outcome: "escalate",
      kind: "red_flag",
      reasons: visit.high_risk.reasons,
      notice: ESCALATION_NOTICE,
    }
  }
  if (WORRY.test(text)) {
    return { outcome: "escalate", kind: "unclear", reasons: ["unclear"], notice: ESCALATION_NOTICE }
  }
  const card = matchInfoCard(text)
  if (card) return { outcome: "card", card }
  return { outcome: "escalate", kind: "unclear", reasons: ["unclear"], notice: ESCALATION_NOTICE }
}
