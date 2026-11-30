import { AshaNav } from "@/components/BottomNav"
import { lastSyncAt, listQueries, listSyncedToday } from "@/lib/server/store"
import { DEMO_VILLAGE } from "@/lib/households"
import { REFER_TO_PHC } from "@/lib/risk"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export default async function SupervisorPage({
  searchParams,
}: {
  searchParams: Promise<{ flagged?: string; type?: string; ward?: string }>
}) {
  const query = await searchParams
  const flaggedOnly = query.flagged === "1"
  const type = query.type || ""
  const ward = query.ward || ""
  const all = listSyncedToday()
  const visits = all.filter((visit) => {
    if (flaggedOnly && !visit.high_risk) return false
    if (type && visit.visit_type !== type) return false
    if (ward && visit.ward !== ward) return false
    return true
  })
  const flaggedCount = all.filter((visit) => visit.high_risk).length
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const escalations = listQueries({ since: start.toISOString() }).filter((row) => row.triage.level !== "self_care")
  const params = new URLSearchParams()
  if (flaggedOnly) params.set("flagged", "1")
  if (type) params.set("type", type)
  if (ward) params.set("ward", ward)
  const exportHref = `/api/export${params.size ? `?${params}` : ""}`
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
      <p className="fine" id="day-counts">Today: {all.length}. Flagged: {flaggedCount}. Showing: {visits.length}.</p>
      <p className="fine" id="last-sync">Last sync: {lastSyncAt() ?? "never"}</p>
      <form className="panel" id="supervisor-filters" method="get">
        <label><input type="checkbox" name="flagged" value="1" defaultChecked={flaggedOnly} /> Flagged only</label>
        <label htmlFor="filter-type">Visit type</label>
        <select id="filter-type" name="type" defaultValue={type}>
          <option value="">All</option>
          <option value="anc">anc</option>
          <option value="immunisation">immunisation</option>
          <option value="tb_followup">tb_followup</option>
          <option value="child">child</option>
          <option value="pnc">pnc</option>
          <option value="home">home</option>
        </select>
        <label htmlFor="filter-ward">Ward</label>
        <input id="filter-ward" name="ward" defaultValue={ward} />
        <button className="primary" type="submit">Filter</button>
        <a href={exportHref}>Download CSV</a>
      </form>
      <p className="fine"><a href="/">Back to the register</a></p>
      <section className="panel">
        <h2>Synced today</h2>
        {visits.length === 0 ? <p className="fine">No synced visits today.</p> : null}
        <ul className="visits">
          {visits.map((visit) => (
            <li key={visit.id}>
              <strong>{visit.household_name}</strong>
              {visit.high_risk ? <span className="tag">{visit.risk_message || REFER_TO_PHC}</span> : null}
              <div className="meta">
                {visit.worker} · {visit.visit_type}{visit.ward ? ` · ward ${visit.ward}` : ""} · {new Date(visit.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              </div>
              {visit.complaints ? <div className="meta">{visit.complaints}</div> : null}
            </li>
          ))}
        </ul>
      </section>
      <section className="panel" id="supervisor-escalations">
        <h2>Patient escalations</h2>
        {escalations.length === 0 ? <p className="fine">No escalations today.</p> : null}
        <ul className="visits">
          {escalations.map((row) => (
            <li key={row.id}>
              <strong>{row.household_name}</strong>
              <span className={`tag level-${row.triage.level}`}>{row.triage.level}</span>
              <div className="meta">{row.status} · {row.text}</div>
              {row.triage.reasons.length > 0 ? <div className="meta">{row.triage.reasons.join(", ")}</div> : null}
            </li>
          ))}
        </ul>
      </section>
      <AshaNav current="supervisor" />
    </main>
  )
}
