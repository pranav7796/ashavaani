import type { Household, SavedVisit } from "./types"

export function localISO(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

export function addDaysISO(days: number, from = new Date()): string {
  const date = new Date(from)
  date.setDate(date.getDate() + days)
  return localISO(date)
}

export type DueKind = "overdue" | "today" | "later" | "none"

export function dueKind(nextDate: string | null | undefined, today = localISO()): DueKind {
  if (!nextDate) return "none"
  if (nextDate < today) return "overdue"
  if (nextDate === today) return "today"
  return "later"
}

export function nextDateFor(household: Household, visits: SavedVisit[]): string | null {
  const latest = visits
    .filter((visit) => visit.household_id === household.id && visit.fields.next_date)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0]
  return latest?.fields.next_date ?? household.next_date ?? null
}

export function dueHouseholds(households: Household[], visits: SavedVisit[], today = localISO()) {
  return households
    .map((household) => {
      const next = nextDateFor(household, visits)
      return { household, next, kind: dueKind(next, today) }
    })
    .sort((a, b) => {
      const rank = { overdue: 0, today: 1, later: 2, none: 3 }
      return rank[a.kind] - rank[b.kind] || a.household.name.localeCompare(b.household.name)
    })
}

export function dueNames(households: Household[], visits: SavedVisit[], today = localISO()): string[] {
  return dueHouseholds(households, visits, today)
    .filter((row) => row.kind === "overdue" || row.kind === "today")
    .map((row) => row.household.name.split(" ")[0] || row.household.name)
}
