import type { HighRisk, Household, VisitFields, VisitType } from "./types"

export const REFER_TO_PHC = "Refer to PHC today"

/** Visible checklist. The card flags a visit only from these lines. */
export const DANGER_SIGNS = [
  "Pregnant and BP 140/90 or higher",
  "Severe anaemia in pregnancy (Hb below 7)",
  "Bleeding",
  "Convulsions or fits",
  "Severe headache with blurred vision",
  "Swelling of face or hands",
  "No fetal movement",
  "Newborn not feeding, fever, or fast breathing",
  "TB: 3 or more missed doses, or haemoptysis",
] as const

export const CHECKLIST_SOURCE =
  "Sources: WHO maternal danger signs, WHO newborn danger signs, and NTEP missed-dose follow-up. Checklist only, not treatment advice."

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
  if (pregnant && fields.hb != null && fields.hb < 7) reasons.push(DANGER_SIGNS[1])
  if (complaints.includes("bleeding")) reasons.push(DANGER_SIGNS[2])
  if (complaints.includes("convulsions")) reasons.push(DANGER_SIGNS[3])
  if (complaints.includes("blurred vision") || (complaints.includes("headache") && complaints.includes("blurred vision"))) {
    reasons.push(DANGER_SIGNS[4])
  }
  if (complaints.includes("face or hand swelling")) reasons.push(DANGER_SIGNS[5])
  if (complaints.includes("reduced fetal movement")) reasons.push(DANGER_SIGNS[6])
  const newborn = visitType === "child" || household.status === "child"
  if (newborn && (complaints.includes("not feeding") || complaints.includes("fever") || complaints.includes("fast breathing"))) {
    reasons.push(DANGER_SIGNS[7])
  }
  if ((fields.tb_doses_missed != null && fields.tb_doses_missed >= 3) || fields.haemoptysis) {
    reasons.push(DANGER_SIGNS[8])
  }
  return {
    flag: reasons.length > 0,
    message: reasons.length > 0 ? REFER_TO_PHC : "",
    reasons,
  }
}
