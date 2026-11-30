import type { Table } from "dexie"
import type { SavedVisit } from "./types"

type VisitDb = {
  visits: Table<SavedVisit, string>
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
      // Patient questions moved to the server inbox. Drop the version 2 tables on phones that have them.
      db.version(3).stores({ escalations: null, savedCards: null })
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
