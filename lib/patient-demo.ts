import type { Household } from "./types"

export type DemoItem = {
  id: string
  kind: "reminder" | "escalation" | "card"
  label: string
}

/** Display-only DEMO rows. They are not written to the sync queue. */
export function demoPatientItems(household: Household): DemoItem[] {
  const next = household.next_date ? `Next visit ${household.next_date}` : "Next visit date is on the ASHA card"
  const second =
    household.status === "tb"
      ? "DEMO reminder: TB dose today"
      : household.status === "child"
        ? "DEMO reminder: immunisation due on the card"
        : household.status === "postnatal"
          ? "DEMO reminder: postnatal check"
          : "DEMO reminder: IFA tablet with food"
  return [
    { id: "demo-next", kind: "reminder", label: `DEMO reminder: ${next}` },
    { id: "demo-second", kind: "reminder", label: second },
    { id: "demo-esc", kind: "escalation", label: "DEMO escalation: queued example, not a live alert" },
    { id: "demo-card", kind: "card", label: "DEMO saved card: Food in pregnancy" },
  ]
}

export const PATIENT_HOUSEHOLD_IDS = ["hh-meena", "hh-radha", "hh-kamala", "hh-ramesh"] as const
