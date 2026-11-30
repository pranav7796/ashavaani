import fs from "node:fs"
import path from "node:path"
import { formatComplaints } from "../complaints"
import type { PatientQuery, QueryStatus } from "../triage/types"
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
let turso: import("@libsql/client").Client | null = null
let backend: "turso" | "sqlite" | "memory" | null = null
let opening: Promise<void> | null = null

type SqlArg = string | number | null

const SCHEMA = `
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
  CREATE TABLE IF NOT EXISTS queries (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    household_id TEXT NOT NULL,
    level TEXT NOT NULL,
    status TEXT NOT NULL,
    payload TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS queries_household ON queries (household_id, created_at)
`

/** True only when Vercel (or any host) should use the shared Turso database. */
export function tursoConfigured(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL?.trim())
}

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
    next.exec(SCHEMA)
    return next
  } catch {
    return null
  }
}

async function ensure(): Promise<void> {
  if (backend) return
  if (!opening) {
    opening = (async () => {
      if (tursoConfigured()) {
        const { createClient } = await import("@libsql/client")
        turso = createClient({
          url: process.env.TURSO_DATABASE_URL!.trim(),
          authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
        })
        await turso.executeMultiple(SCHEMA)
        backend = "turso"
        return
      }
      database = openSqlite()
      if (!database) {
        memory = new Map()
        memoryQueries = new Map()
        backend = "memory"
        return
      }
      backend = "sqlite"
    })().catch((error) => {
      opening = null
      backend = null
      turso = null
      throw error
    })
  }
  await opening
}

async function run(sql: string, args: SqlArg[] = []): Promise<void> {
  if (backend === "turso") {
    await turso!.execute({ sql, args })
    return
  }
  database!.prepare(sql).run(...args)
}

async function rows<T>(sql: string, args: SqlArg[] = []): Promise<T[]> {
  if (backend === "turso") {
    const result = await turso!.execute({ sql, args })
    return result.rows.map((row) => ({ ...row }) as T)
  }
  return database!.prepare(sql).all(...args) as T[]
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

export async function upsertVisits(visits: SavedVisit[]): Promise<string[]> {
  await ensure()
  const ids: string[] = []
  if (backend === "memory" && memory) {
    for (const visit of visits) {
      memory.set(visit.id, rowFrom(visit))
      ids.push(visit.id)
    }
    memorySync = new Date().toISOString()
    return ids
  }
  for (const visit of visits) {
    const row = rowFrom(visit)
    await run(
      `INSERT INTO visits (id, created_at, household_name, worker, high_risk, risk_message, reasons, payload)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         created_at = excluded.created_at,
         household_name = excluded.household_name,
         worker = excluded.worker,
         high_risk = excluded.high_risk,
         risk_message = excluded.risk_message,
         reasons = excluded.reasons,
         payload = excluded.payload`,
      [row.id, row.created_at, row.household_name, row.worker, row.high_risk, row.risk_message, row.reasons, JSON.stringify(visit)],
    )
    ids.push(visit.id)
  }
  await run("INSERT INTO meta (key, value) VALUES ('last_sync', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [new Date().toISOString()])
  return ids
}

export async function deleteAllVisits(): Promise<void> {
  await ensure()
  if (backend === "memory" && memory) {
    memory.clear()
    return
  }
  await run("DELETE FROM visits")
}

export async function listSyncedToday(): Promise<StoredVisit[]> {
  await ensure()
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const from = start.toISOString()
  if (memory) {
    return [...memory.values()]
      .filter((visit) => visit.created_at >= from)
      .sort((a, b) => b.high_risk - a.high_risk || (a.created_at < b.created_at ? 1 : -1))
  }
  const found = await rows<StoredVisit & { payload?: string }>(
    `SELECT id, created_at, household_name, worker, high_risk, risk_message, reasons, payload
     FROM visits
     WHERE created_at >= ?
     ORDER BY high_risk DESC, created_at DESC`,
    [from],
  )
  return found.map((row) => decorate(row))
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

export async function lastSyncAt(): Promise<string | null> {
  await ensure()
  if (backend === "memory") return memorySync
  const found = await rows<{ value?: string }>("SELECT value FROM meta WHERE key = 'last_sync'")
  return found[0]?.value ?? null
}

let memorySync: string | null = null

let memoryQueries: Map<string, PatientQuery> | null = null

/** Insert or replace by id, so a message the phone resends after going offline is stored once. */
export async function upsertQuery(query: PatientQuery): Promise<void> {
  await ensure()
  if (backend === "memory" && memoryQueries) {
    memoryQueries.set(query.id, query)
    return
  }
  await run(
    `INSERT INTO queries (id, created_at, household_id, level, status, payload) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET level = excluded.level, status = excluded.status, payload = excluded.payload`,
    [query.id, query.created_at, query.household_id, query.triage.level, query.status, JSON.stringify(query)],
  )
}

export async function getQuery(id: string): Promise<PatientQuery | null> {
  await ensure()
  if (backend === "memory" && memoryQueries) return memoryQueries.get(id) ?? null
  const found = await rows<{ payload?: string }>("SELECT payload FROM queries WHERE id = ?", [id])
  if (!found[0]?.payload) return null
  try {
    return JSON.parse(found[0].payload) as PatientQuery
  } catch {
    return null
  }
}

/** Newest first. Filter by household, or by a start time. */
export async function listQueries(filter: { householdId?: string; since?: string; limit?: number } = {}): Promise<PatientQuery[]> {
  await ensure()
  const limit = filter.limit ?? 200
  if (memoryQueries) {
    return [...memoryQueries.values()]
      .filter((query) => (!filter.householdId || query.household_id === filter.householdId) && (!filter.since || query.created_at >= filter.since))
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
      .slice(0, limit)
  }
  const where: string[] = []
  const args: (string | number)[] = []
  if (filter.householdId) {
    where.push("household_id = ?")
    args.push(filter.householdId)
  }
  if (filter.since) {
    where.push("created_at >= ?")
    args.push(filter.since)
  }
  const found = await rows<{ payload: string }>(
    `SELECT payload FROM queries ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY created_at DESC LIMIT ?`,
    [...args, limit],
  )
  return found.flatMap((row) => {
    try {
      return [JSON.parse(row.payload) as PatientQuery]
    } catch {
      return []
    }
  })
}

export async function updateQuery(id: string, change: { status?: QueryStatus; escalate?: boolean }): Promise<PatientQuery | null> {
  const query = await getQuery(id)
  if (!query) return null
  const next: PatientQuery = { ...query, updated_at: new Date().toISOString() }
  if (change.status) next.status = change.status
  if (change.escalate && query.triage.level === "self_care") {
    next.asha_escalated = true
    next.status = "open"
    next.triage = { ...query.triage, level: "visit", notify: "this_week", reasons: [...query.triage.reasons, "ASHA moved this to a visit"] }
  }
  await upsertQuery(next)
  return next
}

export async function deleteAllQueries(): Promise<void> {
  await ensure()
  if (backend === "memory" && memoryQueries) {
    memoryQueries.clear()
    return
  }
  await run("DELETE FROM queries")
}
