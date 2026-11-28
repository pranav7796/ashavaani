import { assessRisk } from "./risk"
import type { Household, SpeechLanguage, VisitCard, VisitFields, VisitType } from "./types"

export function emptyFields(): VisitFields {
  return {
    bp_systolic: null,
    bp_diastolic: null,
    weight_kg: null,
    hb: null,
    iron_tablets: null,
    pregnancy_week: null,
    complaints: [],
    next_date: null,
  }
}

export function defaultVisitType(household: Household): VisitType {
  if (household.pregnant) return "anc"
  if (household.status === "postnatal") return "pnc"
  if (household.status === "child") return "child"
  return "home"
}

export function buildReadback(
  household: Household,
  visitType: VisitType,
  fields: VisitFields,
  flag: boolean,
): string {
  const typeLabel = { anc: "ANC visit", pnc: "PNC visit", child: "child visit", home: "home visit" }[visitType]
  const parts = [household.name, typeLabel]
  if (fields.pregnancy_week != null) parts.push(`${fields.pregnancy_week} weeks`)
  else if (household.pregnant && household.pregnancy_week != null) {
    parts.push(`register ${household.pregnancy_week} weeks`)
  }
  if (fields.bp_systolic != null && fields.bp_diastolic != null) {
    parts.push(`BP ${fields.bp_systolic} by ${fields.bp_diastolic}`)
  }
  if (fields.weight_kg != null) parts.push(`weight ${fields.weight_kg} kilo`)
  if (fields.hb != null) parts.push(`Hb ${fields.hb}`)
  if (fields.iron_tablets === true) parts.push("iron tablets di")
  if (fields.iron_tablets === false) parts.push("iron tablets nahi di")
  if (fields.complaints.length > 0) parts.push(`complaint ${fields.complaints.join(", ")}`)
  if (fields.next_date) parts.push(`next visit ${fields.next_date}`)
  if (flag) parts.push("Refer to PHC today")
  return `${parts.join(". ")}. Sahi hai?`
}

export function makeCard(
  household: Household,
  visitType: VisitType,
  language: SpeechLanguage,
  fields: VisitFields,
): VisitCard {
  const high_risk = assessRisk(household, visitType, fields)
  return {
    household_id: household.id,
    household_name: household.name,
    visit_type: visitType,
    language,
    register: {
      pregnant: household.pregnant,
      pregnancy_week: household.pregnancy_week,
      status: household.status,
    },
    fields,
    high_risk,
    readback: buildReadback(household, visitType, fields, high_risk.flag),
  }
}
