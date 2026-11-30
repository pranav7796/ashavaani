import fs from "node:fs"
import path from "node:path"
import { formatComplaints } from "../complaints"
import type { Escalation } from "../escalation"
import type { SavedVisit } from "../types"

export type StoredVisit = {
  id: string
  created_at: string
  household_name: string
  worker: string
  high_risk: number
  risk_message: string
  reasons: string
  complaints: string
  visit_type: string
  ward: string
}

type Statement = {
  run(...args: (string | number | null)[]): unknown
  all(...args: (string | number | null)[]): StoredVisit[]
  get(...args: (string | number | null)[]): unknown
}

type SqliteDb = {
  exec(sql: string): void
  prepare(sql: string): Statement
}

let database: SqliteDb | null = null
let memory: Map<string, StoredVisit> | null = null
let memoryEsc: Map<string, Escalation> | null = null

function onVercel(): boolean {
  return Boolean(process.env["VERCEL"])
}

function databaseFile(): string {
  if (onVercel()) return "/tmp/ashavaani.db"
  return process.env.DATABASE_PATH?.trim() || path.join(process.cwd(), "data", "ashavaani.sqlite")
}

/** node:sqlite when the runtime has it. Memory when that module cannot load. */
function openSqlite(): SqliteDb | null {
  try {
    const { createRequire } = require("node:module") as typeof import("node:module")
    const load = createRequire(path.join(process.cwd(), "package.json"))
    const sqlite = load("node:sqlite") as { DatabaseSync: new (file: string) => SqliteDb }
    const file = databaseFile()
    if (!onVercel()) fs.mkdirSync(path.dirname(file), { recursive: true })
    const next = new sqlite.DatabaseSync(file)
    next.exec(`
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
      CREATE TABLE IF NOT EXISTS visits (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        household_name TEXT NOT NULL,
        worker TEXT NOT NULL,
        high_risk INTEGER NOT NULL,
        risk_message TEXT NOT NULL,
        reasons TEXT NOT NULL,
        payload TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS escalations (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        household_id TEXT NOT NULL,
        household_name TEXT NOT NULL,
        kind TEXT NOT NULL,
        reasons TEXT NOT NULL,
        status TEXT NOT NULL,
        transcript TEXT NOT NULL,
        payload TEXT NOT NULL
      )
    `)
    return next
  } catch {
    return null
  }
}

function ready(): void {
  if (database || memory) return
  database = openSqlite()
  if (!database) {
    memory = new Map()
    memoryEsc = new Map()
  }
}

function rowFrom(visit: SavedVisit): StoredVisit {
  const reasons = Array.isArray(visit.high_risk?.reasons) ? visit.high_risk.reasons : []
  return {
    id: visit.id,
    created_at: visit.created_at,
    household_name: visit.household_name,
    worker: visit.worker || "Demo ASHA",
    high_risk: visit.high_risk?.flag ? 1 : 0,
    risk_message: visit.high_risk?.message || "",
    reasons: JSON.stringify(reasons),
    complaints: formatComplaints(visit.fields.complaints),
    visit_type: visit.visit_type,
    ward: visit.ward ?? "",
  }
}

export function upsertVisits(visits: SavedVisit[]): string[] {
  ready()
  const ids: string[] = []
  if (memory) {
    for (const visit of visits) {
      memory.set(visit.id, rowFrom(visit))
      ids.push(visit.id)
    }
    memorySync = new Date().toISOString()
    return ids
  }
  const statement = database!.prepare(`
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
  for (const visit of visits) {
    const row = rowFrom(visit)
    statement.run(
      row.id,
      row.created_at,
      row.household_name,
      row.worker,
      row.high_risk,
      row.risk_message,
      row.reasons,
      JSON.stringify(visit),
    )
    ids.push(visit.id)
  }
  database!.prepare("INSERT INTO meta (key, value) VALUES ('last_sync', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(new Date().toISOString())
  return ids
}

export function deleteAllVisits(): void {
  ready()
  if (memory) {
    memory.clear()
    return
  }
  database!.prepare("DELETE FROM visits").run()
}

export function upsertEscalations(rows: Escalation[]): string[] {
  ready()
  const ids: string[] = []
  if (memoryEsc) {
    for (const row of rows) {
      memoryEsc.set(row.id, row)
      ids.push(row.id)
    }
    return ids
  }
  const statement = database!.prepare(`
    INSERT INTO escalations (
      id, created_at, household_id, household_name, kind, reasons, status, transcript, payload
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      created_at = excluded.created_at,
      household_id = excluded.household_id,
      household_name = excluded.household_name,
      kind = excluded.kind,
      reasons = excluded.reasons,
      status = excluded.status,
      transcript = excluded.transcript,
      payload = excluded.payload
  `)
  for (const row of rows) {
    statement.run(
      row.id,
      row.created_at,
      row.household_id,
      row.household_name,
      row.kind,
      JSON.stringify(row.reasons),
      row.status,
      row.transcript,
      JSON.stringify(row),
    )
    ids.push(row.id)
  }
  return ids
}

export function listEscalations(): Escalation[] {
  ready()
  if (memoryEsc) {
    return [...memoryEsc.values()].sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
  }
  const rows = database!.prepare(
    "SELECT payload FROM escalations ORDER BY created_at DESC",
  ).all() as Array<{ payload?: string }>
  const parsed: Escalation[] = []
  for (const row of rows) {
    if (!row.payload) continue
    try {
      parsed.push(JSON.parse(row.payload) as Escalation)
    } catch {
      /* skip a bad row */
    }
  }
  return parsed
}

export function deleteAllEscalations(): void {
  ready()
  if (memoryEsc) {
    memoryEsc.clear()
    return
  }
  database!.prepare("DELETE FROM escalations").run()
}

export function listSyncedToday(): StoredVisit[] {
  ready()
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const from = start.toISOString()
  if (memory) {
    return [...memory.values()]
      .filter((visit) => visit.created_at >= from)
      .sort((a, b) => b.high_risk - a.high_risk || (a.created_at < b.created_at ? 1 : -1))
  }
  const rows = database!.prepare(
    `SELECT id, created_at, household_name, worker, high_risk, risk_message, reasons, payload
     FROM visits
     WHERE created_at >= ?
     ORDER BY high_risk DESC, created_at DESC`,
  ).all(from) as Array<StoredVisit & { payload?: string }>
  return rows.map((row) => decorate(row))
}

function decorate(row: StoredVisit & { payload?: string }): StoredVisit {
  let complaints = row.complaints || ""
  let visit_type = row.visit_type || ""
  let ward = row.ward || ""
  if (row.payload) {
    try {
      const payload = JSON.parse(row.payload) as { visit_type?: string; ward?: string | null; fields?: { complaints?: unknown } }
      complaints = formatComplaints(payload.fields?.complaints)
      visit_type = payload.visit_type || visit_type
      ward = payload.ward || ward
    } catch {
      complaints = complaints || ""
    }
  }
  return { ...row, complaints, visit_type, ward }
}

export function lastSyncAt(): string | null {
  ready()
  if (memory) return memorySync
  const row = database!.prepare("SELECT value FROM meta WHERE key = 'last_sync'").get() as { value?: string } | undefined
  return row?.value ?? null
}

let memorySync: string | null = null
