export type VisitType = "anc" | "pnc" | "immunisation" | "tb_followup" | "child" | "home"

export type SpeechLanguage = "hi" | "kn" | "mixed" | "en"

export type HouseholdStatus = "pregnant" | "postnatal" | "child" | "general" | "tb"

export type Household = {
  id: string
  name: string
  age: number
  village: string
  status: HouseholdStatus
  pregnant: boolean
  pregnancy_week: number | null
  note: string
  next_date?: string | null
  ward?: string | null
}

export type VisitFields = {
  bp_systolic: number | null
  bp_diastolic: number | null
  weight_kg: number | null
  hb: number | null
  iron_tablets: boolean | null
  pregnancy_week: number | null
  complaints: string[]
  next_date: string | null
  vaccines_given: string[]
  tb_doses_missed: number | null
  haemoptysis: boolean | null
}

export type HighRisk = {
  flag: boolean
  message: string
  reasons: string[]
}

export type VisitCard = {
  household_id: string
  household_name: string
  visit_type: VisitType
  language: SpeechLanguage
  register: {
    pregnant: boolean
    pregnancy_week: number | null
    status: HouseholdStatus
  }
  fields: VisitFields
  high_risk: HighRisk
  readback: string
}

export type Correction = { utterance: string; changed: string[] }

export type SavedVisit = VisitCard & {
  id: string
  created_at: string
  synced: boolean
  transcript: string
  worker: string
  ward?: string | null
  corrections?: Correction[]
}
