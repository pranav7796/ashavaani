"use client"

import { useEffect, useState } from "react"
import { AshaNav } from "@/components/BottomNav"
import { formatComplaints } from "@/lib/complaints"
import { listVisits } from "@/lib/db"
import { HOUSEHOLDS, householdById } from "@/lib/households"
import { REFER_TO_PHC } from "@/lib/risk"
import type { SavedVisit } from "@/lib/types"

export default function HistoryPage() {
  const [visits, setVisits] = useState<SavedVisit[]>([])
  const [householdId, setHouseholdId] = useState("")

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("household") ?? ""
    setHouseholdId(id)
    listVisits().then(setVisits).catch(() => setVisits([]))
  }, [])

  const shown = householdId ? visits.filter((visit) => visit.household_id === householdId) : visits
  const name = householdId ? householdById(householdId)?.name : ""

  return (
    <main className="app">
      <header className="top">
        <h1>History</h1>
        <p>{name || "All households"}</p>
      </header>
      <div className="banner">DEMO DATA — fictional households, not real patients. No Aadhaar.</div>
      <section className="panel">
        <label htmlFor="history-household">Household</label>
        <select
          id="history-household"
          value={householdId}
          onChange={(event) => {
            setHouseholdId(event.target.value)
            const url = event.target.value ? `/history?household=${event.target.value}` : "/history"
            window.history.replaceState(null, "", url)
          }}
        >
          <option value="">All</option>
          {HOUSEHOLDS.map((household) => (
            <option key={household.id} value={household.id}>{household.name}</option>
          ))}
        </select>
        {shown.length === 0 ? <p className="fine">No saved visits for this household.</p> : null}
        <ul className="visits" id="history-list">
          {shown.map((visit) => (
            <li key={visit.id}>
              <strong>{visit.household_name}</strong>
              {visit.high_risk.flag ? <span className="tag">{REFER_TO_PHC}</span> : null}
              <div className="meta">
                {new Date(visit.created_at).toLocaleString("en-IN")}
                {" · "}
                {visit.visit_type}
                {" · "}
                {visit.fields.bp_systolic != null ? `BP ${visit.fields.bp_systolic}/${visit.fields.bp_diastolic}` : "no BP"}
                {formatComplaints(visit.fields.complaints) ? ` · ${formatComplaints(visit.fields.complaints)}` : ""}
              </div>
              {(visit.corrections ?? []).length > 0 ? (
                <ul>
                  {visit.corrections?.map((change) => (
                    <li key={change.utterance}>{change.utterance}: {change.changed.join(", ")}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
      <AshaNav current="history" />
    </main>
  )
}
