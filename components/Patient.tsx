"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { PatientNav } from "@/components/BottomNav"
import { ModeSwitch } from "@/components/ModeSwitch"
import { localISO } from "@/lib/due"
import { HOUSEHOLDS, householdById, householdLabel } from "@/lib/households"
import { loadUiLang, saveUiLang, type UiLang } from "@/lib/i18n"
import { saveMode } from "@/lib/mode"
import { PATIENT_STRINGS } from "@/lib/patient-i18n"
import { CONTENT_NOTE, topicById } from "@/lib/triage/content"
import { triageWithRules } from "@/lib/triage/rules"
import type { PatientQuery } from "@/lib/triage/types"
import type { Household } from "@/lib/types"
import { browserSttSupported, listenInBrowser, speakInBrowser } from "@/lib/voice/browser"
import { openWavRecorder } from "@/lib/voice/record"

const WHO_KEY = "ashavaani-patient"
const QUEUE_KEY = "ashavaani-patient-queue"

type Shown = PatientQuery & { queued?: boolean }

function voiceLang(lang: UiLang): string {
  return lang === "kn" ? "kn-IN" : lang === "en" ? "en-IN" : "hi-IN"
}

function readQueue(): PatientQuery[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(QUEUE_KEY) || "[]") as unknown
    return Array.isArray(value) ? (value as PatientQuery[]) : []
  } catch {
    return []
  }
}

function writeQueue(queue: PatientQuery[]): void {
  window.localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
}

type Med = { id: "iron" | "calcium" | "tb" }

function medsFor(household: Household): Med[] {
  if (household.status === "tb") return [{ id: "tb" }]
  if (household.status === "postnatal") return [{ id: "iron" }, { id: "calcium" }]
  if (household.pregnant) {
    return household.pregnancy_week != null && household.pregnancy_week >= 14 ? [{ id: "iron" }, { id: "calcium" }] : [{ id: "iron" }]
  }
  return []
}

function statusLabel(query: Shown, lang: UiLang): string {
  const copy = PATIENT_STRINGS[lang]
  if (query.queued) return copy.status.queued
  if (query.triage.level === "self_care" && query.status === "open") return copy.status.ai
  return copy.status[query.status]
}

export default function Patient({ gnaniConfigured }: { gnaniConfigured: boolean }) {
  const [lang, setLang] = useState<UiLang>("hi")
  const [whoId, setWhoId] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState("")
  const [latest, setLatest] = useState<Shown | null>(null)
  const [history, setHistory] = useState<Shown[]>([])
  const [online, setOnline] = useState(true)
  const [taken, setTaken] = useState<string[]>([])
  const [syncedToast, setSyncedToast] = useState(false)
  const stopRef = useRef<(() => void) | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const who = whoId ? householdById(whoId) ?? null : null
  const copy = PATIENT_STRINGS[lang]
  const medsKey = who ? `ashavaani-meds-${who.id}-${localISO()}` : ""

  useEffect(() => {
    setLang(loadUiLang())
    setOnline(navigator.onLine)
    const stored = window.localStorage.getItem(WHO_KEY)
    if (stored && householdById(stored)) setWhoId(stored)
    setReady(true)
  }, [])

  useEffect(() => {
    if (!medsKey) return
    try {
      setTaken(JSON.parse(window.localStorage.getItem(medsKey) || "[]") as string[])
    } catch {
      setTaken([])
    }
  }, [medsKey])

  /** Sends queued questions, then reloads this household's list with the ASHA's statuses. */
  const sync = useCallback(async () => {
    if (!whoId) return
    setOnline(navigator.onLine)
    const local = readQueue()
    if (navigator.onLine) {
      const left: PatientQuery[] = []
      for (const query of local) {
        try {
          const response = await fetch("/api/patient/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(query),
            signal: AbortSignal.timeout(15000),
          })
          if (!response.ok) left.push(query)
        } catch {
          left.push(query)
        }
      }
      writeQueue(left)
      if (local.length > 0 && left.length === 0) setSyncedToast(true)
      try {
        const response = await fetch(`/api/patient/messages?household_id=${encodeURIComponent(whoId)}`, { signal: AbortSignal.timeout(8000) })
        if (response.ok) {
          const data = (await response.json()) as { queries?: PatientQuery[] }
          const mine = left.filter((query) => query.household_id === whoId).map((query) => ({ ...query, queued: true }))
          setHistory([...mine, ...(data.queries ?? [])])
          return
        }
      } catch {
        /* show the local list below */
      }
    }
    setHistory(readQueue().filter((query) => query.household_id === whoId).map((query) => ({ ...query, queued: true })))
  }, [whoId])

  useEffect(() => {
    if (!whoId) return
    void sync()
    const onOnline = () => void sync()
    const onOffline = () => setOnline(false)
    window.addEventListener("online", onOnline)
    window.addEventListener("offline", onOffline)
    const timer = window.setInterval(() => void sync(), 15000)
    return () => {
      window.removeEventListener("online", onOnline)
      window.removeEventListener("offline", onOffline)
      window.clearInterval(timer)
    }
  }, [whoId, sync])

  function chooseLang(next: UiLang) {
    setLang(next)
    saveUiLang(next)
  }

  function choose(id: string | null) {
    if (id) {
      window.localStorage.setItem(WHO_KEY, id)
      saveMode("patient")
    } else {
      window.localStorage.removeItem(WHO_KEY)
    }
    setWhoId(id)
    setLatest(null)
    setHistory([])
  }

  async function speak(line: string) {
    audioRef.current?.pause()
    const rate = window.localStorage.getItem("ashavaani-speed") === "slow" ? 0.7 : 1
    if (!gnaniConfigured || !navigator.onLine) {
      speakInBrowser(line, voiceLang(lang), rate)
      return
    }
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: line, language: lang }),
      })
      if (!response.ok || !(response.headers.get("content-type") || "").includes("audio")) throw new Error("no audio")
      const audio = new Audio(URL.createObjectURL(await response.blob()))
      audioRef.current = audio
      await audio.play()
    } catch {
      speakInBrowser(line, voiceLang(lang), rate)
    }
  }

  async function ask(message: string) {
    const clean = message.trim()
    if (!clean || !who) return
    setBusy(true)
    setError("")
    // Rules first, on the phone: the danger advice must not wait for the network.
    const query: PatientQuery = {
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      household_id: who.id,
      household_name: who.name,
      ward: who.ward ?? null,
      text: clean,
      lang,
      triage: (({ unmatched: _unmatched, ...result }) => result)(triageWithRules({ text: clean, household: who, lang })),
      status: "open",
    }
    let shown: Shown = { ...query, queued: true }
    if (query.triage.level === "emergency") setLatest(shown)
    if (navigator.onLine) {
      try {
        const response = await fetch("/api/patient/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(query),
          signal: AbortSignal.timeout(15000),
        })
        const data = (await response.json()) as { query?: PatientQuery }
        if (response.ok && data.query) shown = data.query
        else writeQueue([...readQueue(), query])
      } catch {
        writeQueue([...readQueue(), query])
      }
    } else {
      writeQueue([...readQueue(), query])
    }
    setLatest(shown)
    setText("")
    setBusy(false)
    void speak(shown.triage.reply)
    void sync()
  }

  async function onMic() {
    if (stopRef.current) {
      stopRef.current()
      stopRef.current = null
      return
    }
    setError("")
    setListening(true)
    try {
      let heard = ""
      if (gnaniConfigured && navigator.onLine) {
        const recorder = await openWavRecorder()
        stopRef.current = recorder.stop
        const blob = await recorder.done
        stopRef.current = null
        const body = new FormData()
        body.append("audio", blob, "clip.wav")
        body.append("language", lang === "kn" ? "kn-IN,hi-IN,en-IN" : lang === "en" ? "en-IN,hi-IN" : "hi-IN,kn-IN,en-IN")
        const response = await fetch("/api/stt", { method: "POST", body })
        const data = (await response.json()) as { ok?: boolean; transcript?: string; message?: string }
        if (!data.ok) throw new Error(data.message || "Speech recognition failed")
        heard = data.transcript || ""
      } else {
        if (!browserSttSupported()) throw new Error("This browser has no speech recognition. Type instead.")
        const session = listenInBrowser(voiceLang(lang))
        stopRef.current = session.stop
        heard = await session.done
        stopRef.current = null
      }
      setText(heard)
      await ask(heard)
    } catch (cause) {
      stopRef.current = null
      setError(cause instanceof Error ? cause.message : "Microphone failed. Type instead.")
    } finally {
      setListening(false)
    }
  }

  function toggleMed(id: string) {
    const next = taken.includes(id) ? taken.filter((item) => item !== id) : [...taken, id]
    setTaken(next)
    window.localStorage.setItem(medsKey, JSON.stringify(next))
  }

  const langRow = (
    <div className="row" id="language-switch">
      <button type="button" className={lang === "hi" ? "lang on" : "lang"} onClick={() => chooseLang("hi")}>हिंदी</button>
      <button type="button" className={lang === "kn" ? "lang on" : "lang"} onClick={() => chooseLang("kn")}>ಕನ್ನಡ</button>
      <button type="button" className={lang === "en" ? "lang on" : "lang"} onClick={() => chooseLang("en")}>English</button>
    </div>
  )

  const pendingCount = history.filter((query) => query.queued).length

  const header = (
    <header className="top">
      <div className="title-row">
        <h1>AshaVaani</h1>
        <span id="net-status" className={online ? "net on" : "net off"}>{online ? "Online" : "Offline"}</span>
        {pendingCount > 0 ? <span className="badge" id="patient-pending">{pendingCount} pending</span> : null}
      </div>
      <ModeSwitch current="patient" />
      <p id="patient-greeting">{copy.title}</p>
    </header>
  )

  const sos = (
    <div className="sos" id="sos">
      <span>{copy.emergency}</span>
      <a className="sos-call" href="tel:108">{copy.call108}</a>
    </div>
  )

  if (!ready) return <main className="app">{header}<PatientNav /></main>

  if (!who) {
    return (
      <main className="app">
        {header}
        <div className="banner">DEMO DATA — fictional households, not real patients.</div>
        {langRow}
        <section className="panel" id="patient-picker">
          <h2>{copy.whoAreYou}</h2>
          <p className="fine">{copy.demoPick}</p>
          <ul className="visits">
            {HOUSEHOLDS.filter((household) => household.status !== "general").map((household) => (
              <li key={household.id}>
                <button type="button" className="ghost wide" id={`pick-${household.id}`} onClick={() => choose(household.id)}>{householdLabel(household)}</button>
              </li>
            ))}
          </ul>
        </section>
        <PatientNav />
      </main>
    )
  }

  const meds = medsFor(who)
  const isChild = who.status === "child"

  return (
    <main className="app">
      {header}
      <div className="banner">DEMO DATA — {householdLabel(who)}</div>
      <div className="row">
        <button type="button" className="ghost" id="change-patient" onClick={() => choose(null)}>{copy.changeUser}</button>
      </div>
      {langRow}
      {sos}
      {online ? null : <div className="notice" id="offline-note">{copy.offline}</div>}
      {error ? <div className="error">{error}</div> : null}
      {syncedToast ? <p className="saved" id="synced-toast">Synced ✓</p> : null}

      <section className="panel" id="patient-dashboard">
        <h2>{copy.ask}</h2>
        <button type="button" className="mic" data-state={listening ? "listening" : busy ? "processing" : "idle"} id="patient-mic" onClick={() => void onMic()} disabled={busy}>
          {listening ? copy.stop : copy.mic}
        </button>
        <label htmlFor="patient-transcript" className="fine">{copy.askHint}</label>
        <textarea id="patient-transcript" value={text} onChange={(event) => setText(event.target.value)} />
        <div className="row">
          <button type="button" className="primary" id="patient-send" onClick={() => void ask(text)} disabled={busy || !text.trim()}>
            {busy ? copy.waiting : copy.send}
          </button>
        </div>
        <div className="row chips">
          {copy.samples.map((sample) => (
            <button key={sample} type="button" className="chip" onClick={() => void ask(sample)} disabled={busy}>{sample}</button>
          ))}
        </div>
      </section>

      {latest ? (
        <section className={`panel answer level-${latest.triage.level}`} id="answer">
          <p className="level-tag">{copy.level[latest.triage.level]}</p>
          <p className="you-said">“{latest.text}”</p>
          <p className="reply" id="reply">{latest.triage.reply}</p>
          {latest.triage.level === "emergency" ? <a className="sos-call big" href="tel:108">{copy.call108}</a> : null}
          {topicById(latest.triage.topic) ? (
            <p className="fine" id="answer-source">{topicById(latest.triage.topic)!.source} {CONTENT_NOTE}.</p>
          ) : null}
          <div className="row">
            <button type="button" className="ghost" onClick={() => void speak(latest.triage.reply)}>{copy.listenAgain}</button>
            <span className="meta" id="answer-status">{statusLabel(latest, lang)}</span>
          </div>
        </section>
      ) : null}

      <section className="panel" id="today">
        <h2>{copy.today}</h2>
        {meds.length > 0 ? (
          <>
            <p className="fine">{copy.medicines}</p>
            <ul className="checks">
              {meds.map((med) => (
                <li key={med.id}>
                  <label className="inline">
                    <input type="checkbox" checked={taken.includes(med.id)} onChange={() => toggleMed(med.id)} /> {copy.meds[med.id]}
                    {taken.includes(med.id) ? <span className="tag ok">{copy.taken}</span> : null}
                  </label>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        <dl>
          <dt>{isChild ? copy.nextVaccine : copy.nextCheckup}</dt>
          <dd id="next-date">{who.next_date ?? copy.noDate}</dd>
        </dl>
      </section>

      <section className="panel" id="my-questions">
        <h2>{copy.myQuestions}</h2>
        {history.length === 0 ? <p className="fine">{copy.none}</p> : null}
        <ul className="visits">
          {history.map((query) => (
            <li key={query.id}>
              <span className={`tag level-${query.triage.level}`}>{copy.level[query.triage.level]}</span>
              <div>{query.text}</div>
              <div className="meta">
                {new Date(query.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {statusLabel(query, lang)}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <p className="notice" id="disclaimer">{copy.disclaimer}</p>
      <PatientNav />
    </main>
  )
}
