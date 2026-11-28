import type { HighRisk, Household, VisitFields, VisitType } from "./types"

export const REFER_TO_PHC = "Refer to PHC today"

/** Visible checklist. The card flags a visit only from these lines. */
export const DANGER_SIGNS = [
  "Pregnant and BP 140/90 or higher",
  "Severe anaemia (Hb below 7)",
  "Bleeding",
  "High fever",
  "Convulsions",
  "Reduced fetal movement",
  "TB: 3 or more missed doses, or haemoptysis",
] as const

export function assessRisk(household: Household, visitType: VisitType, fields: VisitFields): HighRisk {
  const reasons: string[] = []
  const pregnant =
    household.pregnant || visitType === "anc" || (fields.pregnancy_week != null && fields.pregnancy_week > 0)
  if (
    pregnant &&
    fields.bp_systolic != null &&
    fields.bp_diastolic != null &&
    (fields.bp_systolic >= 140 || fields.bp_diastolic >= 90)
  ) {
    reasons.push(DANGER_SIGNS[0])
  }
  const complaints = fields.complaints.map((item) => item.toLowerCase())
  if (fields.hb != null && fields.hb < 7) reasons.push(DANGER_SIGNS[1])
  if (complaints.includes("bleeding")) reasons.push(DANGER_SIGNS[2])
  if (complaints.includes("high fever")) reasons.push(DANGER_SIGNS[3])
  if (complaints.includes("convulsions")) reasons.push(DANGER_SIGNS[4])
  if (complaints.includes("reduced fetal movement")) reasons.push(DANGER_SIGNS[5])
  if ((fields.tb_doses_missed != null && fields.tb_doses_missed >= 3) || fields.haemoptysis) {
    reasons.push(DANGER_SIGNS[6])
  }
  return {
    flag: reasons.length > 0,
    message: reasons.length > 0 ? REFER_TO_PHC : "",
    reasons,
  }
}
