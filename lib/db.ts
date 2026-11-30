import type { Table } from "dexie"
import type { Escalation } from "./escalation"
import type { SavedVisit } from "./types"

export type SavedCardRef = {
  id: string
  card_id: string
  household_id: string
  saved_at: string
}

type VisitDb = {
  visits: Table<SavedVisit, string>
  escalations: Table<Escalation, string>
  savedCards: Table<SavedCardRef, string>
}

let opening: Promise<VisitDb> | null = null

function open(): Promise<VisitDb> {
  if (!opening) {
    opening = import("dexie").then(({ default: Dexie }) => {
      const db = new Dexie("ashavaani")
      db.version(1).stores({
        visits: "id, household_id, created_at, synced",
      })
      db.version(2).stores({
        visits: "id, household_id, created_at, synced",
        escalations: "id, household_id, created_at, synced, status",
        savedCards: "id, card_id, saved_at",
      })
      return db as unknown as VisitDb
    })
  }
  return opening
}

export async function saveVisit(visit: SavedVisit): Promise<void> {
  const db = await open()
  await db.visits.add(visit)
}

export async function listToday(): Promise<SavedVisit[]> {
  const db = await open()
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const rows = await db.visits.where("created_at").aboveOrEqual(start.toISOString()).toArray()
  rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
  return rows
}

export async function listVisits(): Promise<SavedVisit[]> {
  const db = await open()
  const rows = await db.visits.toArray()
  rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
  return rows
}

export async function listPending(): Promise<SavedVisit[]> {
  const db = await open()
  const rows = await db.visits.toArray()
  return rows.filter((visit) => !visit.synced)
}

export async function clearLocalVisits(): Promise<void> {
  const db = await open()
  await db.visits.clear()
}

export async function markSynced(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const db = await open()
  await db.visits.where("id").anyOf(ids).modify({ synced: true })
}

export async function saveEscalation(row: Escalation): Promise<void> {
  const db = await open()
  await db.escalations.put(row)
}

export async function listEscalations(): Promise<Escalation[]> {
  const db = await open()
  const rows = await db.escalations.toArray()
  rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
  return rows
}

export async function listPendingEscalations(): Promise<Escalation[]> {
  const rows = await listEscalations()
  return rows.filter((row) => !row.synced)
}

export async function markEscalationsSynced(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const db = await open()
  await db.escalations.where("id").anyOf(ids).modify((row) => {
    row.synced = true
    if (row.status === "queued") row.status = "sent"
  })
}

export async function patchEscalation(id: string, patch: Partial<Escalation>): Promise<void> {
  const db = await open()
  const row = await db.escalations.get(id)
  if (!row) return
  await db.escalations.put({ ...row, ...patch })
}

export async function clearEscalations(): Promise<void> {
  const db = await open()
  await db.escalations.clear()
}

export async function saveCardRef(row: SavedCardRef): Promise<void> {
  const db = await open()
  await db.savedCards.put(row)
}

export async function listSavedCards(householdId: string): Promise<SavedCardRef[]> {
  const db = await open()
  const rows = await db.savedCards.toArray()
  return rows.filter((row) => row.household_id === householdId).sort((a, b) => (a.saved_at < b.saved_at ? 1 : -1))
}

export async function clearSavedCards(): Promise<void> {
  const db = await open()
  await db.savedCards.clear()
}
