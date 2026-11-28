import { complaintItems, formatComplaints } from "./complaints"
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
    vaccines_given: [],
    tb_doses_missed: null,
    haemoptysis: null,
  }
}

export function defaultVisitType(household: Household): VisitType {
  if (household.pregnant) return "anc"
  if (household.status === "postnatal") return "pnc"
  if (household.status === "tb") return "tb_followup"
  if (household.status === "child") return "child"
  return "home"
}

const TYPE_LABEL: Record<VisitType, string> = {
  anc: "ANC visit",
  pnc: "PNC visit",
  immunisation: "immunisation visit",
  tb_followup: "TB follow-up",
  child: "child visit",
  home: "home visit",
}

const COMPLAINT_HI: Record<string, string> = {
  "stomach pain": "pete dard",
  fever: "bukhaar",
  "high fever": "tez bukhaar",
  bleeding: "khoon",
  convulsions: "daura",
  "reduced fetal movement": "baby hil nahi raha",
  headache: "sir dard",
  swelling: "sujan",
  vomiting: "ulti",
  dizziness: "chakkar",
}

const COMPLAINT_KN: Record<string, string> = {
  "stomach pain": "hottu novu",
  fever: "jwara",
  "high fever": "tumba jwara",
  bleeding: "rakta",
  convulsions: "fits",
  "reduced fetal movement": "baby chalilla",
  headache: "tale novu",
  swelling: "sujan",
  vomiting: "vanti",
  dizziness: "tale tirugu",
}

function firstName(name: string): string {
  return name.split(" ")[0] || name
}

function factsFor(language: SpeechLanguage, fields: VisitFields): string[] {
  const facts: string[] = []
  const sys = fields.bp_systolic
  const dia = fields.bp_diastolic
  if (sys != null && dia != null) facts.push(`BP ${sys}/${dia}`)
  if (fields.weight_kg != null) {
    const weight = language === "hi" ? "wazan" : language === "kn" ? "tuka" : "weight"
    facts.push(`${weight} ${fields.weight_kg} kg`)
  }
  if (fields.hb != null) facts.push(`Hb ${fields.hb}`)
  if (fields.iron_tablets === true) {
    facts.push(language === "hi" ? "iron tablets di gayi" : language === "kn" ? "iron tablet kottide" : "iron tablets given")
  }
  if (fields.iron_tablets === false) {
    facts.push(language === "hi" ? "iron tablets nahi di" : language === "kn" ? "iron tablet illa" : "iron tablets not given")
  }
  const complaints = complaintItems(fields.complaints)
  if (complaints.length > 0) {
    const map = language === "hi" ? COMPLAINT_HI : language === "kn" ? COMPLAINT_KN : null
    const names = complaints.map((item) => map?.[item] ?? item)
    facts.push(`shikayat: ${formatComplaints(names)}`)
  }
  if ((fields.vaccines_given ?? []).length > 0) facts.push(`vaccine: ${fields.vaccines_given.join(", ")}`)
  if (fields.tb_doses_missed != null) facts.push(`${fields.tb_doses_missed} doses missed`)
  if (fields.haemoptysis) facts.push("haemoptysis")
  return facts
}

export function buildReadback(
  household: Household,
  visitType: VisitType,
  fields: VisitFields,
  flag: boolean,
  language: SpeechLanguage = "hi",
): string {
  const who = `${firstName(household.name)}, ${TYPE_LABEL[visitType]}`
  const facts = factsFor(language, fields)
  let text = facts.length > 0 ? `${who}. ${facts.join(", ")}` : who
  const sys = fields.bp_systolic
  const dia = fields.bp_diastolic
  const bpHigh = sys != null && dia != null && (sys >= 140 || dia >= 90)
  if (flag && language === "kn") {
    text += bpHigh
      ? `. BP ${sys}/${dia}, adakke high-risk flag. Ivattu ANM athava PHC ge refer maadi`
      : ". High-risk flag. Ivattu ANM athava PHC ge refer maadi"
  } else if (flag && language === "en") {
    text += bpHigh
      ? `. BP ${sys}/${dia}, so this is a high-risk flag. Refer to the ANM or PHC today`
      : ". High-risk flag. Refer to the ANM or PHC today"
  } else if (flag) {
    text += bpHigh
      ? `. BP ${sys}/${dia} hai, isliye high-risk flag. Aaj ANM ya PHC ko refer karein`
      : ". High-risk flag. Aaj ANM ya PHC ko refer karein"
  }
  const end = language === "kn" ? "Sari ide?" : language === "en" ? "Is this correct?" : "Sahi hai?"
  return `${text}. ${end}`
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
    readback: buildReadback(household, visitType, fields, high_risk.flag, language),
  }
}
