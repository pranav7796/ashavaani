"use client"

import { useEffect, useRef, useState } from "react"
import { listPending } from "@/lib/db"

function queuedPatients(): number {
  try {
    const value = JSON.parse(window.localStorage.getItem("ashavaani-patient-queue") || "[]") as unknown
    return Array.isArray(value) ? value.length : 0
  } catch {
    return 0
  }
}

function visitsWord(count: number): string {
  return count === 1 ? "visit" : "visits"
}

/** Large offline count. Turns green when the queue empties, then fades. */
export function OfflineBanner() {
  const [online, setOnline] = useState(true)
  const [waiting, setWaiting] = useState(0)
  const [synced, setSynced] = useState<number | null>(null)
  const last = useRef(0)

  useEffect(() => {
    let stop = false
    let timer = 0
    async function tick() {
      const on = navigator.onLine
      const visits = await listPending().catch(() => [])
      const count = visits.length + queuedPatients()
      if (stop) return
      setOnline(on)
      if (!on) {
        last.current = count
        setWaiting(count)
        setSynced(null)
        return
      }
      if (last.current > 0 && count === 0) {
        const done = last.current
        last.current = 0
        setWaiting(0)
        setSynced(done)
        window.clearTimeout(timer)
        timer = window.setTimeout(() => {
          if (!stop) setSynced(null)
        }, 3200)
        return
      }
      last.current = count
      setWaiting(count)
    }
    void tick()
    const interval = window.setInterval(() => void tick(), 1000)
    const onChange = () => void tick()
    window.addEventListener("online", onChange)
    window.addEventListener("offline", onChange)
    window.addEventListener("storage", onChange)
    return () => {
      stop = true
      window.clearInterval(interval)
      window.clearTimeout(timer)
      window.removeEventListener("online", onChange)
      window.removeEventListener("offline", onChange)
      window.removeEventListener("storage", onChange)
    }
  }, [])

  if (synced != null) {
    return (
      <p id="sync-banner" className="sync-banner done" role="status">
        Synced ✓ {synced} {visitsWord(synced)}
      </p>
    )
  }
  if (!online) {
    const text = waiting > 0 ? `Offline: ${waiting} ${visitsWord(waiting)} waiting to sync` : "Offline"
    return (
      <p id="sync-banner" className="sync-banner wait" role="status">
        {text}
      </p>
    )
  }
  return null
}
