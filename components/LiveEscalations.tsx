"use client"

import { useEffect, useRef, useState } from "react"

export type LiveRow = {
  id: string
  household_name: string
  level: string
  status: string
  text: string
  reasons: string[]
}

export function LiveEscalations({ initial }: { initial: LiveRow[] }) {
  const [rows, setRows] = useState(initial)
  const [fresh, setFresh] = useState<string[]>([])
  const known = useRef(new Set(initial.map((row) => row.id)))

  useEffect(() => {
    let stop = false
    async function poll() {
      try {
        const response = await fetch("/api/supervisor/escalations", { signal: AbortSignal.timeout(5000) })
        if (!response.ok || stop) return
        const data = (await response.json()) as { escalations?: LiveRow[] }
        const next = Array.isArray(data.escalations) ? data.escalations : []
        const arrived = next.filter((row) => !known.current.has(row.id)).map((row) => row.id)
        for (const row of next) known.current.add(row.id)
        if (!stop) {
          setRows(next)
          if (arrived.length > 0) setFresh((current) => [...current, ...arrived])
        }
      } catch {
        /* the next poll retries */
      }
    }
    const timer = window.setInterval(() => void poll(), 4000)
    return () => {
      stop = true
      window.clearInterval(timer)
    }
  }, [])

  return (
    <section className="panel" id="supervisor-escalations">
      <h2>Patient escalations</h2>
      {rows.length === 0 ? <p className="fine">No escalations today.</p> : null}
      <ul className="visits">
        {rows.map((row) => (
          <li key={row.id} className={fresh.includes(row.id) ? "live-row" : undefined} data-live={fresh.includes(row.id) ? "1" : undefined}>
            <strong>{row.household_name}</strong>
            <span className={`tag level-${row.level}`}>{row.level}</span>
            <div className="meta">{row.status} · {row.text}</div>
            {row.reasons.length > 0 ? <div className="meta">{row.reasons.join(", ")}</div> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
