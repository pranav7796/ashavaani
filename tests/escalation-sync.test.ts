import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import type { Escalation } from "../lib/escalation.ts"
import type { SavedVisit } from "../lib/types.ts"

test("escalation upsert is idempotent by id", async () => {
  const file = path.join(os.tmpdir(), `ashavaani-esc-${process.pid}.sqlite`)
  fs.rmSync(file, { force: true })
  process.env.DATABASE_PATH = file
  const store = await import("../lib/server/store.ts")
  const row: Escalation = {
    id: "esc-1",
    household_id: "hh-meena",
    household_name: "Meena Devi",
    created_at: new Date().toISOString(),
    transcript: "bahut tez sir dard aur dhundhla dikh raha hai, 7 mahine pregnant",
    kind: "red_flag",
    reasons: ["Severe headache with blurred vision"],
    status: "queued",
    synced: false,
  }
  assert.deepEqual(store.upsertEscalations([row]), ["esc-1"])
  assert.deepEqual(store.upsertEscalations([{ ...row, status: "sent", synced: true }]), ["esc-1"])
  const rows = store.listEscalations()
  assert.equal(rows.length, 1)
  assert.equal(rows[0]?.status, "sent")
  assert.equal(rows[0]?.transcript, row.transcript)

  const visit: SavedVisit = {
    id: "visit-1",
    created_at: new Date().toISOString(),
    synced: true,
    transcript: "BP 120 by 80",
    worker: "Demo ASHA",
    household_id: "hh-meena",
    household_name: "Meena Devi",
    visit_type: "anc",
    language: "en",
    register: { pregnant: true, pregnancy_week: 20, status: "pregnant" },
    fields: {
      bp_systolic: 120,
      bp_diastolic: 80,
      weight_kg: null,
      hb: null,
      iron_tablets: null,
      pregnancy_week: null,
      complaints: [],
      next_date: null,
      vaccines_given: [],
      tb_doses_missed: null,
      haemoptysis: null,
    },
    high_risk: { flag: false, message: "", reasons: [] },
    readback: "Is this correct?",
  }
  store.upsertVisits([visit])
  store.upsertVisits([visit])
  assert.equal(store.listSyncedToday().filter((item) => item.id === "visit-1").length, 1)
  fs.rmSync(file, { force: true })
})
