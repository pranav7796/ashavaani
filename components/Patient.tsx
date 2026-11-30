"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { PatientNav } from "@/components/BottomNav"
import { Icon, type IconName } from "@/components/Icon"
import { LangSwitch } from "@/components/LangSwitch"
import { OfflineBanner } from "@/components/OfflineBanner"
import { ModeSwitch } from "@/components/ModeSwitch"
import { localISO } from "@/lib/due"
import { HOUSEHOLDS, householdById, householdLabel } from "@/lib/households"
import { loadUiLang, saveUiLang, type UiLang } from "@/lib/i18n"
import { saveMode } from "@/lib/mode"
import { PATIENT_STRINGS, type TileId } from "@/lib/patient-i18n"
import { CONTENT_NOTE, topicById } from "@/lib/triage/content"
import { triageWithRules } from "@/lib/triage/rules"
import type { PatientQuery, TriageLevel } from "@/lib/triage/types"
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

const LEVEL_ICON: Record<TriageLevel, IconName> = { emergency: "alert", urgent: "clock", visit: "home", self_care: "leaf" }

const TILE_ICON: Record<TileId, IconName> = {
  iron: "pill",
  food: "bowl",
  nausea: "chat",
  checkup: "calendar",
  breastfeed: "baby",
  babycare: "baby",
  mother: "person",
  vaccine: "check",
  tb: "pill",
  reminder: "clock",
  asha: "home",
}

/** The picture buttons that fit this person. The ASHA button is always last. */
function tilesFor(household: Household): TileId[] {
  if (household.status === "tb") return ["tb", "reminder", "asha"]
  if (household.status === "child") return ["vaccine", "breastfeed", "babycare", "asha"]
  if (household.status === "postnatal") return ["breastfeed", "babycare", "mother", "iron", "asha"]
  if (household.pregnant) return ["iron", "food", "nausea", "checkup", "asha"]
  return ["reminder", "asha"]
}

/** "30 November". */
function formatDate(iso: string, lang: UiLang): string {
  const date = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(date.getTime())) return iso
  // The Hindi and Kannada screens are written in Latin letters, so the date is too.
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "long" })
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
  const [typing, setTyping] = useState(false)
  const stopRef = useRef<(() => void) | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const who = whoId ? householdById(whoId) ?? null : null
  const copy = PATIENT_STRINGS[lang]
  const medsKey = who ? `ashavaani-meds-${who.id}-${localISO()}` : ""

  useEffect(() => {
    setLang(loadUiLang())
    setOnline(navigator.onLine)
    // Speech needs the network, or a key for server voice. Without it, show typing straight away.
    if (!navigator.onLine || (!browserSttSupported() && !gnaniConfigured)) setTyping(true)
    const stored = window.localStorage.getItem(WHO_KEY)
    if (stored && householdById(stored)) setWhoId(stored)
    setReady(true)
  }, [])

  // A new answer can land below the fold. Bring it into view.
  useEffect(() => {
    if (!latest) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    document.getElementById("answer")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })
  }, [latest?.id, latest?.triage.level])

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
    const onOffline = () => {
      setOnline(false)
      setTyping(true)
    }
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

  const pendingCount = history.filter((query) => query.queued).length
  const isChild = who?.status === "child"
  const tiles = who ? tilesFor(who) : []

  const header = (
    <>
    <header className="top">
      <div className="title-row">
        <p className="brand">AshaVaani</p>
        <span id="net-status" className={online ? "net on" : "net off"}>{online ? "Online" : "Offline"}</span>
        {pendingCount > 0 ? <span className="badge" id="patient-pending">{pendingCount} pending</span> : null}
        <a className="sos-call" href="tel:108" id="sos" aria-label={copy.call108}>
          <Icon name="phone" size={22} />
          108
        </a>
      </div>
      <LangSwitch lang={lang} onChange={chooseLang} />
    </header>
    <OfflineBanner />
    </>
  )

  if (!ready) return <main className="app">{header}<PatientNav lang={lang} current="ask" /></main>

  if (!who) {
    return (
      <main className="app">
        {header}
        <section className="panel" id="patient-picker">
          <h1 className="hello">{copy.picker}</h1>
          <p className="fine">{copy.demoPick}</p>
          <div className="people">
            {HOUSEHOLDS.filter((household) => household.status !== "general").map((household) => (
              <button key={household.id} type="button" className="person" id={`pick-${household.id}`} onClick={() => choose(household.id)}>
                <span className="avatar" aria-hidden="true">{household.name.charAt(0)}</span>
                <span>
                  <strong>{household.name}</strong>
                  <span className="meta">{householdLabel(household).split(" · ").slice(2).join(", ")}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
        <p className="demo-strip"><strong>DEMO</strong> fictional households, not real patients.</p>
        <div className="row"><ModeSwitch current="patient" /></div>
        <PatientNav lang={lang} current="ask" />
      </main>
    )
  }

  const meds = medsFor(who)
  const firstName = who.name.split(" ")[0]

  return (
    <main className="app">
      {header}

      <section id="patient-dashboard">
        <h1 className="hello" id="patient-greeting">{copy.hello(firstName)}</h1>
        <p className="hello-sub">{copy.helloSub}</p>

        <div className="mic-stage">
          <button
            type="button"
            className="mic"
            id="patient-mic"
            data-state={listening ? "listening" : busy ? "processing" : "idle"}
            aria-pressed={listening}
            onClick={() => void onMic()}
            disabled={busy}
          >
            <Icon name={listening ? "stop" : "mic"} size={64} />
            <span>{listening ? copy.stop : busy ? copy.waiting : ""}</span>
          </button>
          <p className="mic-hint">{listening ? copy.listening : busy ? copy.waiting : copy.tapToSpeak}</p>
        </div>

        {online ? null : <div className="notice" id="offline-note">{copy.offline}</div>}
        {error ? <div className="error">{error}</div> : null}
        {syncedToast ? <p className="saved" id="synced-toast">Synced ✓</p> : null}

        <details className="type-toggle" open={typing} onToggle={(event) => setTyping((event.target as HTMLDetailsElement).open)}>
          <summary><Icon name="keyboard" />{copy.typeInstead}</summary>
          <label htmlFor="patient-transcript" className="fine">{copy.askHint}</label>
          <textarea id="patient-transcript" value={text} onChange={(event) => setText(event.target.value)} />
          <div className="row">
            <button type="button" className="primary wide" id="patient-send" onClick={() => void ask(text)} disabled={busy || !text.trim()}>
              {busy ? copy.waiting : copy.send}
            </button>
          </div>
        </details>
      </section>

      {latest ? (
        <section className={`answer level-${latest.triage.level}`} id="answer" aria-live="polite">
          <div className="answer-head">
            <Icon name={LEVEL_ICON[latest.triage.level]} />
            <p className="level-tag">{copy.level[latest.triage.level]}</p>
          </div>
          <p className="reply" id="reply">{latest.triage.reply}</p>
          {latest.triage.level === "emergency" ? (
            <a className="sos-call big" href="tel:108"><Icon name="phone" />{copy.call108}</a>
          ) : null}
          <div className="row">
            <button type="button" className="ghost" onClick={() => void speak(latest.triage.reply)}><Icon name="speaker" />{copy.listenAgain}</button>
          </div>
          <p className="you-said">“{latest.text}” · <span id="answer-status">{statusLabel(latest, lang)}</span></p>
          {topicById(latest.triage.topic) ? (
            <p className="fine" id="answer-source">{topicById(latest.triage.topic)!.source} {CONTENT_NOTE}.</p>
          ) : null}
        </section>
      ) : null}

      <section className="panel" id="quick">
        <h2>{copy.orTap}</h2>
        <div className="tiles">
          {tiles.map((id) => (
            <button key={id} type="button" className={id === "asha" ? "tile tile-asha" : "tile"} onClick={() => void ask(copy.tiles[id].ask)} disabled={busy}>
              <Icon name={TILE_ICON[id]} />
              {copy.tiles[id].label}
            </button>
          ))}
        </div>
      </section>

      <section className="panel" id="today">
        <h2>{copy.today}</h2>
        {meds.length > 0 ? (
          <div className="meds">
            {meds.map((med) => {
              const done = taken.includes(med.id)
              return (
                <button key={med.id} type="button" className="med" aria-pressed={done} onClick={() => toggleMed(med.id)}>
                  <span className="box"><Icon name="check" size={26} /></span>
                  <span>
                    {copy.meds[med.id]}
                    {done ? <span className="meta"> · {copy.taken}</span> : null}
                  </span>
                </button>
              )
            })}
          </div>
        ) : null}
        <div className="next-date">
          <Icon name="calendar" />
          <span>
            <span className="meta">{isChild ? copy.nextVaccine : copy.nextCheckup}</span>
            <strong id="next-date">{who.next_date ? formatDate(who.next_date, lang) : copy.noDate}</strong>
          </span>
        </div>
      </section>

      <section className="panel" id="my-questions">
        <h2>{copy.myQuestions}</h2>
        {history.length === 0 ? <p className="fine">{copy.none}</p> : null}
        <ul className="visits">
          {history.map((query) => (
            <li key={query.id} className="q-row">
              <span className={`dot level-${query.triage.level}`} aria-hidden="true" />
              <span>
                <p className="q-text">{query.text}</p>
                <span className="meta">{copy.level[query.triage.level]} · {statusLabel(query, lang)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <p className="foot" id="disclaimer">{copy.disclaimer}</p>
      <p className="demo-strip">
        <strong>DEMO</strong> {householdLabel(who)}.{" "}
        <button type="button" className="linkish" id="change-patient" onClick={() => choose(null)}>{copy.changeUser}</button>
      </p>
      <div className="row"><ModeSwitch current="patient" /></div>
      <PatientNav lang={lang} current="ask" />
    </main>
  )
}
