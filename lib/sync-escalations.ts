import { listEscalations, listPendingEscalations, markEscalationsSynced, saveEscalation } from "./db"
import type { Escalation } from "./escalation"

let syncing = false

function online(): boolean {
  return typeof navigator === "undefined" || navigator.onLine
}

async function mergeRemote(rows: Escalation[]): Promise<void> {
  const local = await listEscalations()
  for (const row of rows) {
    const existing = local.find((item) => item.id === row.id)
    if (!existing) {
      await saveEscalation({ ...row, synced: true, status: row.status === "queued" ? "sent" : row.status })
      continue
    }
    if (!existing.synced) continue
    if (row.status === "seen" && existing.status !== "seen") {
      await saveEscalation({ ...existing, status: "seen", synced: true })
    }
  }
}

/** Push unsynced escalations, then pull server rows. Visit sync stays separate. */
export async function syncEscalations(): Promise<number> {
  if (syncing) return (await listPendingEscalations().catch(() => [])).length
  syncing = true
  try {
    if (online()) {
      const waiting = await listPendingEscalations()
      if (waiting.length > 0) {
        const response = await fetch("/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ escalations: waiting }),
          signal: AbortSignal.timeout(8000),
        })
        if (response.ok) {
          const data = (await response.json()) as { escalationIds?: string[] }
          await markEscalationsSynced(data.escalationIds ?? [])
        }
      }
      const remote = await fetch("/api/sync", { signal: AbortSignal.timeout(8000) })
      if (remote.ok) {
        const body = (await remote.json()) as { escalations?: Escalation[] }
        await mergeRemote(Array.isArray(body.escalations) ? body.escalations : [])
      }
    }
  } finally {
    syncing = false
  }
  return (await listPendingEscalations()).length
}
