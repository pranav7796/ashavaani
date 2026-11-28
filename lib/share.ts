import { formatComplaints } from "./complaints"
import { DEMO_VILLAGE } from "./households"
import type { SavedVisit } from "./types"

/** Short referral text. Drops Aadhaar-length digit runs. No phone field exists. */
export function shareText(visit: SavedVisit): string {
  const first = visit.household_name.split(" ")[0] || visit.household_name
  const bits = [first, DEMO_VILLAGE, visit.visit_type]
  const sys = visit.fields.bp_systolic
  const dia = visit.fields.bp_diastolic
  if (sys != null && dia != null) bits.push(`BP ${sys}/${dia}`)
  if (visit.fields.weight_kg != null) bits.push(`${visit.fields.weight_kg} kg`)
  const complaints = formatComplaints(visit.fields.complaints)
  if (complaints) bits.push(complaints)
  if (visit.fields.vaccines_given.length > 0) bits.push(visit.fields.vaccines_given.join(", "))
  if (visit.fields.tb_doses_missed != null) bits.push(`${visit.fields.tb_doses_missed} missed doses`)
  if (visit.high_risk.flag) bits.push(visit.high_risk.message || "Refer to PHC today")
  return bits.join(". ").replace(/\d{10,}/g, "")
}
