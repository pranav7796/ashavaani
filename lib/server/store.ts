import fs from "node:fs"
import path from "node:path"
import { DatabaseSync } from "node:sqlite"
import type { SavedVisit } from "../types"

export type StoredVisit = {
  id: string
  created_at: string
  household_name: string
  worker: string
  high_risk: number
  risk_message: string
  reasons: string
}

let database: DatabaseSync | null = null

function db(): DatabaseSync {
  if (database) return database
  const file = process.env.DATABASE_PATH?.trim() || path.join(process.cwd(), "data", "ashavaani.sqlite")
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const next = new DatabaseSync(file)
  next.exec(`
    CREATE TABLE IF NOT EXISTS visits (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      household_name TEXT NOT NULL,
      worker TEXT NOT NULL,
      high_risk INTEGER NOT NULL,
      risk_message TEXT NOT NULL,
      reasons TEXT NOT NULL,
      payload TEXT NOT NULL
    )
  `)
  database = next
  return next
}

export function upsertVisits(visits: SavedVisit[]): string[] {
  const statement = db().prepare(`
    INSERT INTO visits (id, created_at, household_name, worker, high_risk, risk_message, reasons, payload)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      created_at = excluded.created_at,
      household_name = excluded.household_name,
      worker = excluded.worker,
      high_risk = excluded.high_risk,
      risk_message = excluded.risk_message,
      reasons = excluded.reasons,
      payload = excluded.payload
  `)
  const ids: string[] = []
  for (const visit of visits) {
    const reasons = Array.isArray(visit.high_risk?.reasons) ? visit.high_risk.reasons : []
    statement.run(
      visit.id,
      visit.created_at,
      visit.household_name,
      visit.worker || "Demo ASHA",
      visit.high_risk?.flag ? 1 : 0,
      visit.high_risk?.message || "",
      JSON.stringify(reasons),
      JSON.stringify(visit),
    )
    ids.push(visit.id)
  }
  return ids
}

export function deleteAllVisits(): void {
  db().prepare("DELETE FROM visits").run()
}

export function listSyncedToday(): StoredVisit[] {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  return db()
    .prepare(
      `SELECT id, created_at, household_name, worker, high_risk, risk_message, reasons
       FROM visits
       WHERE created_at >= ?
       ORDER BY high_risk DESC, created_at DESC`,
    )
    .all(start.toISOString()) as StoredVisit[]
}
