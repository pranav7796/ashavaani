export type EscalationKind = "red_flag" | "unclear"

export type EscalationStatus = "queued" | "sent" | "seen"

export type Escalation = {
  id: string
  household_id: string
  household_name: string
  created_at: string
  transcript: string
  kind: EscalationKind
  reasons: string[]
  status: EscalationStatus
  synced: boolean
}

export const ESCALATION_NOTICE =
  "Your ASHA has been notified. If severe, go to PHC / call 108 now"
