import type { Household } from "./types"

export const DEMO_VILLAGE = "Demo Halli, Koppal taluk"
export const DEMO_WORKER = "Demo ASHA"

function dayOffset(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

/** Fictional households for the demo. Not real patients. */
export const HOUSEHOLDS: Household[] = [
  { id: "hh-meena", name: "Meena Devi", age: 24, village: DEMO_VILLAGE, status: "pregnant", pregnant: true, pregnancy_week: 20, note: "ANC, month 5", next_date: dayOffset(0), ward: "2" },
  { id: "hh-lakshmi", name: "Lakshmi Bai", age: 26, village: DEMO_VILLAGE, status: "pregnant", pregnant: true, pregnancy_week: 32, note: "ANC", next_date: dayOffset(-1), ward: "3" },
  { id: "hh-savitri", name: "Savitri Devi", age: 24, village: DEMO_VILLAGE, status: "pregnant", pregnant: true, pregnancy_week: 28, note: "ANC", next_date: dayOffset(0) },
  { id: "hh-geetha", name: "Geetha Patil", age: 29, village: DEMO_VILLAGE, status: "pregnant", pregnant: true, pregnancy_week: 36, note: "ANC" },
  { id: "hh-fatima", name: "Fatima Begum", age: 22, village: DEMO_VILLAGE, status: "pregnant", pregnant: true, pregnancy_week: 20, note: "ANC" },
  { id: "hh-shantha", name: "Shantha Bai", age: 31, village: DEMO_VILLAGE, status: "pregnant", pregnant: true, pregnancy_week: 24, note: "ANC" },
  { id: "hh-nirmala", name: "Nirmala H", age: 27, village: DEMO_VILLAGE, status: "pregnant", pregnant: true, pregnancy_week: 16, note: "ANC" },
  { id: "hh-renuka", name: "Renuka Devi", age: 25, village: DEMO_VILLAGE, status: "pregnant", pregnant: true, pregnancy_week: 30, note: "ANC" },
  { id: "hh-prema", name: "Prema Kumari", age: 33, village: DEMO_VILLAGE, status: "pregnant", pregnant: true, pregnancy_week: 34, note: "ANC" },
  { id: "hh-lalita", name: "Lalita Bai", age: 19, village: DEMO_VILLAGE, status: "pregnant", pregnant: true, pregnancy_week: 12, note: "ANC" },
  { id: "hh-radha", name: "Radha Kumari", age: 23, village: DEMO_VILLAGE, status: "postnatal", pregnant: false, pregnancy_week: null, note: "Postnatal day 6" },
  { id: "hh-kasturi", name: "Kasturi", age: 28, village: DEMO_VILLAGE, status: "postnatal", pregnant: false, pregnancy_week: null, note: "Postnatal day 12" },
  { id: "hh-kamala", name: "Kamala", age: 30, village: DEMO_VILLAGE, status: "child", pregnant: false, pregnancy_week: null, note: "Immunisation, OPV due" },
  { id: "hh-meenakshi", name: "Meenakshi", age: 21, village: DEMO_VILLAGE, status: "child", pregnant: false, pregnancy_week: null, note: "Child, 3 months" },
  { id: "hh-bhagya", name: "Bhagya", age: 26, village: DEMO_VILLAGE, status: "child", pregnant: false, pregnancy_week: null, note: "Child, 2 years" },
  { id: "hh-yellamma", name: "Yellamma", age: 54, village: DEMO_VILLAGE, status: "general", pregnant: false, pregnancy_week: null, note: "General" },
  { id: "hh-parvathi", name: "Parvathi", age: 40, village: DEMO_VILLAGE, status: "general", pregnant: false, pregnancy_week: null, note: "General" },
  { id: "hh-gangamma", name: "Gangamma", age: 35, village: DEMO_VILLAGE, status: "general", pregnant: false, pregnancy_week: null, note: "General" },
  { id: "hh-ramesh", name: "Ramesh Gowda", age: 45, village: DEMO_VILLAGE, status: "tb", pregnant: false, pregnancy_week: null, note: "TB follow-up, DOTS", ward: "1" },
  { id: "hh-abdul", name: "Abdul Khan", age: 38, village: DEMO_VILLAGE, status: "tb", pregnant: false, pregnancy_week: null, note: "TB follow-up, missed doses" },
]

export function householdById(id: string): Household | undefined {
  return HOUSEHOLDS.find((household) => household.id === id)
}

export function householdLabel(household: Household): string {
  if (household.pregnant && household.pregnancy_week) {
    return `${household.name} · ${household.age} · pregnant, ${household.pregnancy_week} weeks`
  }
  return `${household.name} · ${household.age} · ${household.note}`
}
