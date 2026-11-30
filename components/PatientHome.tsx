"use client"

import { useEffect, useState } from "react"
import { PatientNav } from "@/components/BottomNav"
import { ModeSwitch } from "@/components/ModeSwitch"
import { listEscalations, listPendingEscalations, listSavedCards, saveCardRef, saveEscalation, type SavedCardRef } from "@/lib/db"
import { ESCALATION_NOTICE, type Escalation } from "@/lib/escalation"
import { householdById, HOUSEHOLDS } from "@/lib/households"
import { infoCardById, type CardLang, type InfoCard } from "@/lib/info-cards"
import { loadUiLang, saveUiLang, STRINGS, type UiLang } from "@/lib/i18n"
import { demoPatientItems, PATIENT_HOUSEHOLD_IDS } from "@/lib/patient-demo"
import { syncEscalations } from "@/lib/sync-escalations"
import { triagePatient, type TriageResult } from "@/lib/triage"
import { browserSttSupported, listenInBrowser, speakInBrowser } from "@/lib/voice/browser"

const PATIENT_KEY = "ashavaani-patient-household"

function voiceLang(lang: UiLang): string {
  if (lang === "kn") return "kn-IN"
  if (lang === "en") return "en-IN"
  return "hi-IN"
}

function reasonText(reason: string, lang: UiLang): string {
  if (reason === "unclear") {
    if (lang === "kn") return "Spashta illa"
    if (lang === "hi") return "Spasht nahi"
    return "Unclear"
  }
  return STRINGS[lang].signs[reason] ?? reason
}

export default function PatientHome() {
  const [uiLang, setUiLang] = useState<UiLang>("hi")
  const [householdId, setHouseholdId] = useState("")
  const [ready, setReady] = useState(false)
  const [draft, setDraft] = useState("")
  const [result, setResult] = useState<TriageResult | null>(null)
  const [escalations, setEscalations] = useState<Escalation[]>([])
  const [saved, setSaved] = useState<SavedCardRef[]>([])
  const [pending, setPending] = useState(0)
  const [online, setOnline] = useState(true)
  const [syncedToast, setSyncedToast] = useState(false)
  const [listening, setListening] = useState(false)
  const [error, setError] = useState("")
  const choices = PATIENT_HOUSEHOLD_IDS.map((id) => HOUSEHOLDS.find((item) => item.id === id)).filter((item) => item != null)
  const household = householdById(householdId)

  useEffect(() => {
    const storedLang = loadUiLang()
    setUiLang(storedLang)
    const storedId = window.localStorage.getItem(PATIENT_KEY) || ""
    if (householdById(storedId)) setHouseholdId(storedId)
    setReady(true)
  }, [])

  useEffect(() => {
    let stop = false
    async function run() {
      setOnline(navigator.onLine)
      try {
        const before = (await listPendingEscalations()).length
        const after = navigator.onLine ? await syncEscalations() : before
        if (stop) return
        const rows = await listEscalations()
        setEscalations(householdId ? rows.filter((row) => row.household_id === householdId) : rows)
        setPending(after)
        if (before > 0 && after === 0) setSyncedToast(true)
        if (householdId) setSaved(await listSavedCards(householdId))
      } catch {
        const rows = await listEscalations().catch(() => [])
        if (!stop) setPending(rows.filter((row) => !row.synced).length)
      }
    }
    void run()
    const onOnline = () => {
      setOnline(true)
      void run()
    }
    const onOffline = () => setOnline(false)
    window.addEventListener("online", onOnline)
    window.addEventListener("offline", onOffline)
    const timer = window.setInterval(() => void run(), 5000)
    return () => {
      stop = true
      window.removeEventListener("online", onOnline)
      window.removeEventListener("offline", onOffline)
      window.clearInterval(timer)
    }
  }, [householdId])

  function chooseLang(lang: UiLang) {
    setUiLang(lang)
    saveUiLang(lang)
  }

  function chooseHousehold(id: string) {
    window.localStorage.setItem(PATIENT_KEY, id)
    window.localStorage.setItem("ashavaani-mode", "patient")
    setHouseholdId(id)
    setResult(null)
    setDraft("")
  }

  function speak(text: string, lang: UiLang) {
    const rate = window.localStorage.getItem("ashavaani-speed") === "slow" ? 0.8 : 1
    speakInBrowser(text, voiceLang(lang), rate)
  }

  async function submit(text: string) {
    const owner = householdById(householdId)
    const trimmed = text.trim()
    if (!owner || !trimmed) return
    const next = triagePatient(trimmed, owner)
    setResult(next)
    if (next.outcome === "card") {
      await saveCardRef({
        id: `${owner.id}:${next.card.id}`,
        card_id: next.card.id,
        household_id: owner.id,
        saved_at: new Date().toISOString(),
      })
      setSaved(await listSavedCards(owner.id))
      speak(next.card.text[uiLang], uiLang)
      return
    }
    const row: Escalation = {
      id: crypto.randomUUID(),
      household_id: owner.id,
      household_name: owner.name,
      created_at: new Date().toISOString(),
      transcript: trimmed,
      kind: next.kind,
      reasons: next.reasons,
      status: "queued",
      synced: false,
    }
    await saveEscalation(row)
    const rows = await listEscalations()
    setEscalations(rows.filter((item) => item.household_id === owner.id))
    setPending(rows.filter((item) => !item.synced).length)
    setSyncedToast(false)
    speak(ESCALATION_NOTICE, "en")
  }

  async function onMic() {
    if (!navigator.onLine) {
      setError("Offline: type the visit or use on-device dictation")
      document.getElementById("patient-transcript")?.focus()
      return
    }
    if (!browserSttSupported()) {
      setError("This browser has no microphone speech. Type below.")
      return
    }
    setListening(true)
    setError("")
    const session = listenInBrowser(voiceLang(uiLang))
    try {
      const heard = (await session.done).trim()
      if (heard) {
        setDraft(heard)
        await submit(heard)
      }
    } catch {
      setError("Offline: type the visit or use on-device dictation")
      document.getElementById("patient-transcript")?.focus()
    } finally {
      setListening(false)
    }
  }

  const copy = STRINGS[uiLang]
  const cardLang = uiLang as CardLang

  return (
    <main className="app">
      <header className="top">
        <div className="title-row">
          <h1>AshaVaani</h1>
          <span id="net-status" className={online ? "net on" : "net off"}>{online ? "Online" : "Offline"}</span>
          {pending > 0 ? <span className="badge" id="patient-pending">{pending} pending</span> : null}
        </div>
        <ModeSwitch current="patient" />
        <p id="patient-greeting">Patient / family · demo</p>
      </header>
      <div className="banner">DEMO DATA — fictional households, not real patients. No Aadhaar. No phone number.</div>
      <div className="row" id="language-switch">
        <button type="button" id="lang-hi" className={uiLang === "hi" ? "lang on" : "lang"} onClick={() => chooseLang("hi")}>हिंदी</button>
        <button type="button" id="lang-kn" className={uiLang === "kn" ? "lang on" : "lang"} onClick={() => chooseLang("kn")}>ಕನ್ನಡ</button>
        <button type="button" id="lang-en" className={uiLang === "en" ? "lang on" : "lang"} onClick={() => chooseLang("en")}>English</button>
      </div>
      {online ? null : <div className="notice" id="offline-note">Offline: type the visit or use on-device dictation. {copy.speechNote}</div>}
      {error ? <div className="error">{error}</div> : null}
      {syncedToast ? <p className="saved" id="synced-toast">Synced ✓</p> : null}

      {ready && !household ? (
        <section className="panel" id="patient-picker">
          <h2>Who is this?</h2>
          <p className="fine">Pick a demo household. No login.</p>
          <div className="row">
            {choices.map((item) => (
              <button key={item.id} type="button" className="ghost" id={`pick-${item.id}`} onClick={() => chooseHousehold(item.id)}>
                {item.name} · {item.note}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {household ? (
        <section id="patient-dashboard">
          <section className="panel">
            <h2>{household.name}</h2>
            <p className="fine">DEMO · {household.note} · {household.village}</p>
            <button type="button" className="ghost" id="change-patient" onClick={() => { window.localStorage.removeItem(PATIENT_KEY); setHouseholdId(""); setResult(null) }}>
              Change person
            </button>
          </section>

          <section className="panel" id="patient-reminders">
            <h2>Reminders</h2>
            <ul className="visits" id="demo-items">
              {demoPatientItems(household).map((item) => (
                <li key={item.id}>{item.label}</li>
              ))}
            </ul>
          </section>

          <section className="panel">
            <h2>Tell your ASHA</h2>
            <button type="button" id="patient-mic" data-state={listening ? "listening" : "idle"} className="mic" disabled={!online || listening} onClick={() => void onMic()}>
              {listening ? copy.stop : copy.mic}
            </button>
            <form
              onSubmit={(event) => {
                event.preventDefault()
                void submit(draft)
              }}
            >
              <label htmlFor="patient-transcript">{copy.type}</label>
              <textarea id="patient-transcript" value={draft} onChange={(event) => setDraft(event.target.value)} />
              <div className="row">
                <button className="primary" id="patient-send" type="submit">Send</button>
              </div>
            </form>
          </section>

          {result?.outcome === "escalate" ? (
            <section className="panel" id="patient-result">
              <div className="risk-flag" id="escalation-notice">{result.notice}</div>
              <p className="fine" id="escalation-kind">{result.kind === "red_flag" ? "Checklist flag" : "Unclear"}</p>
              <ul className="checks">
                {result.reasons.map((reason) => (
                  <li key={reason}>{reasonText(reason, uiLang)}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {result?.outcome === "card" ? <CardView card={result.card} lang={cardLang} onRead={() => speak(result.card.text[cardLang], uiLang)} /> : null}

          <section className="panel" id="saved-cards">
            <h2>Saved cards</h2>
            {saved.length === 0 ? <p className="fine">None yet.</p> : null}
            <ul className="visits">
              {saved.map((item) => {
                const card = infoCardById(item.card_id)
                return <li key={item.id}>{card ? card.title[cardLang] : item.card_id}</li>
              })}
            </ul>
          </section>

          <section className="panel" id="patient-escalations">
            <h2>Escalation status</h2>
            {escalations.length === 0 ? <p className="fine">None yet.</p> : null}
            <ul className="visits">
              {escalations.map((item) => (
                <li key={item.id}>
                  <strong>{item.household_name}</strong>
                  <span className="tag">{item.status}</span>
                  <div className="meta">{item.transcript}</div>
                </li>
              ))}
            </ul>
          </section>
        </section>
      ) : null}
      <p className="notice" id="disclaimer">{copy.disclaimer}</p>
      <PatientNav />
    </main>
  )
}

function CardView({ card, lang, onRead }: { card: InfoCard; lang: CardLang; onRead: () => void }) {
  return (
    <article className="panel" id="info-card">
      <h2>{card.title[lang]}</h2>
      <p className="readback" id="info-card-text">{card.text[lang]}</p>
      <p className="fine" id="info-card-source">{card.source}</p>
      <p className="fine" id="info-card-disclaimer">{card.disclaimer}</p>
      <button type="button" className="ghost" id="read-card" onClick={onRead}>Read aloud</button>
    </article>
  )
}
