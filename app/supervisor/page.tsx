import { listSyncedToday } from "@/lib/server/store"
import { DEMO_VILLAGE } from "@/lib/households"
import { REFER_TO_PHC } from "@/lib/risk"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export default function SupervisorPage() {
  const visits = listSyncedToday()
  return (
    <main className="app">
      <header className="top">
        <h1>Supervisor</h1>
        <p>Today&apos;s synced visits · {DEMO_VILLAGE}</p>
      </header>
      <div className="banner">DEMO DATA — fictional households, not real patients. No Aadhaar.</div>
      {process.env["VERCEL"] ? (
        <div className="notice">Live demo: server sync data may reset. Run with Docker for persistence.</div>
      ) : null}
      <p className="fine" style={{ marginTop: 14 }}>
        <a href="/">Back to the register</a>
        {" · "}
        <a href="/settings">Settings</a>
      </p>
      <section className="panel">
        <h2>Synced today</h2>
        {visits.length === 0 ? <p className="fine">No synced visits today.</p> : null}
        <ul className="visits">
          {visits.map((visit) => {
            const reasons = (() => {
              try {
                const parsed = JSON.parse(visit.reasons) as unknown
                return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []
              } catch {
                return []
              }
            })()
            return (
              <li key={visit.id}>
                <strong>{visit.household_name}</strong>
                {visit.high_risk ? <span className="tag">{visit.risk_message || REFER_TO_PHC}</span> : null}
                <div className="meta">
                  {visit.worker}
                  {" · "}
                  {new Date(visit.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                </div>
                {visit.complaints ? <div className="meta">{visit.complaints}</div> : null}
                {reasons.length > 0 ? <div className="meta">{reasons.join(", ")}</div> : null}
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
