"use client"

import { useEffect, useRef, useState } from "react"
import { AshaNav } from "@/components/BottomNav"
import { Icon } from "@/components/Icon"
import { LangSwitch } from "@/components/LangSwitch"
import { OfflineBanner } from "@/components/OfflineBanner"
import { ModeSwitch } from "@/components/ModeSwitch"
import { resetDemo } from "@/lib/demo-reset"
import { formatComplaints } from "@/lib/complaints"
import { listPending, listToday, markSynced, saveVisit } from "@/lib/db"
import { applyLargeText } from "@/lib/display"
import { extractWithRules } from "@/lib/extract/rules"
import { fhirBundle } from "@/lib/fhir"
import { dueHouseholds, dueNames } from "@/lib/due"
import { parseNewHousehold, type HouseholdDraft } from "@/lib/household-draft"
import { DEMO_VILLAGE, DEMO_WORKER, HOUSEHOLDS, householdById, householdLabel } from "@/lib/households"
import { loadUiLang, saveUiLang, STRINGS, type UiLang } from "@/lib/i18n"
import { parseIntent } from "@/lib/intent"
import { loadMode } from "@/lib/mode"
import type { PatientQuery } from "@/lib/triage/types"
import { makeCard } from "@/lib/card"
import { CHECKLIST_SOURCE, DANGER_SIGNS, REFER_TO_PHC } from "@/lib/risk"
import { shareText } from "@/lib/share"
import type { Correction, Household, SavedVisit, SpeechLanguage, VisitCard, VisitFields } from "@/lib/types"
import { browserSttSupported, listenInBrowser, speakInBrowser } from "@/lib/voice/browser"
import { openWavRecorder } from "@/lib/voice/record"

const SAMPLE = "BP 140 by 90, weight 58 kilo, iron tablets di, pete dard hai"

function show(value: string | number | boolean | null | undefined): string {
  if (value == null || value === "") return "—"
  if (typeof value === "boolean") return value ? "yes" : "no"
  return String(value)
}

function voiceLang(language: SpeechLanguage): string {
  if (language === "kn") return "kn-IN"
  if (language === "en") return "en-IN"
  return "hi-IN"
}

const DEMO_MEENA = "BP 140 by 90, weight 58 kilo, iron tablets di, pete dard hai"
const HELLO = { hi: "Namaste, didi", kn: "Namaskara, akka", en: "Hello" } as const
const WHICH_HOUSE = { hi: "Kis ghar ka daura?", kn: "Yaava mane?", en: "Which household?" } as const
const DUE_TITLE = { hi: "Aaj kahan jaana hai", kn: "Ivattu yaava mane", en: "Visits due today" } as const
const NONE_DUE = { hi: "Aaj koi ghar due nahi.", kn: "Ivattu yaava mane illa.", en: "No visits due today." } as const
const SAVED_TITLE = { hi: "Aaj save kiye", kn: "Ivattu save aadavu", en: "Saved today" } as const
const SIGNS_TITLE = { hi: "Khatre ke lakshan", kn: "Apaayada lakshanagalu", en: "Danger signs" } as const
const DUE_WORD = {
  overdue: { hi: "Der ho gayi", kn: "Tadavaagide", en: "Overdue" },
  today: { hi: "Aaj", kn: "Ivattu", en: "Today" },
} as const

const DEMO_RAMESH = "TB follow up, 3 doses missed, haemoptysis"

export default function Home({ gnaniConfigured }: { gnaniConfigured: boolean }) {
  const [householdId, setHouseholdId] = useState(HOUSEHOLDS[0]?.id ?? "")
  const [uiLang, setUiLang] = useState<UiLang>("hi")
  const [extraHouseholds, setExtraHouseholds] = useState<Household[]>([])
  const [houseDraft, setHouseDraft] = useState<HouseholdDraft | null>(null)
  const [draft, setDraft] = useState("")
  const [utterances, setUtterances] = useState<string[]>([])
  const [card, setCard] = useState<VisitCard | null>(null)
  const [extractor, setExtractor] = useState<string>("")
  const [visits, setVisits] = useState<SavedVisit[]>([])
  const [listening, setListening] = useState(false)
  const [noMic, setNoMic] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [savedNote, setSavedNote] = useState("")
  const [pending, setPending] = useState(0)
  const [typing, setTyping] = useState(false)
  const [inbox, setInbox] = useState<{ now: number; this_week: number; urgent: PatientQuery[] } | null>(null)
  const [online, setOnline] = useState(true)
  const [syncedToast, setSyncedToast] = useState(false)
  const stopRef = useRef<(() => void) | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const revision = useRef(0)
  const correctionsRef = useRef<Correction[]>([])
  const pauseSync = useRef(false)

  useEffect(() => {
    if (loadMode() === "patient") window.location.replace("/patient")
  }, [])

  useEffect(() => {
    const stored = loadUiLang()
    setUiLang(stored)
    applyLargeText()
    if (!browserSttSupported() && !gnaniConfigured) setNoMic(true)
    if (!navigator.onLine || (!browserSttSupported() && !gnaniConfigured)) setTyping(true)
    const savedHouses = window.localStorage.getItem("ashavaani-households")
    if (savedHouses) {
      try {
        setExtraHouseholds(JSON.parse(savedHouses) as Household[])
      } catch {
        setExtraHouseholds([])
      }
    }
    if (!window.sessionStorage.getItem("ashavaani-greeted")) {
      window.sessionStorage.setItem("ashavaani-greeted", "1")
      if (navigator.onLine) speakInBrowser(STRINGS[stored].greeting, stored === "kn" ? "kn-IN" : stored === "en" ? "en-IN" : "hi-IN")
    }
  }, [])

  useEffect(() => {
    listToday().then(setVisits).catch(() => setError("Could not open the visit store on this phone."))
    let stop = false
    let syncing = false
    async function syncNow() {
      if (stop || syncing || pauseSync.current) return
      const seen = revision.current
      setOnline(navigator.onLine)
      if (!navigator.onLine) {
        const waiting = await listPending().catch(() => [])
        if (!stop && revision.current === seen) setPending(waiting.length)
        return
      }
      syncing = true
      try {
        const waiting = await listPending()
        if (waiting.length === 0) {
          if (!stop && revision.current === seen) setPending(0)
        } else {
          const response = await fetch("/api/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ visits: waiting }),
            signal: AbortSignal.timeout(8000),
          })
          if (response.ok) {
            const data = (await response.json()) as { ids?: string[] }
            await markSynced(data.ids ?? [])
            if (!stop && revision.current === seen) {
              const left = (await listPending()).length
              setPending(left)
              setVisits(await listToday())
              if (left === 0) setSyncedToast(true)
            }
          }
        }
      } catch {
        const waiting = await listPending().catch(() => [])
        if (!stop && revision.current === seen) setPending(waiting.length)
      } finally {
        syncing = false
      }
      if (stop) return
      try {
        const response = await fetch("/api/asha/queries", { signal: AbortSignal.timeout(5000) })
        if (response.ok && !stop) setInbox((await response.json()) as { now: number; this_week: number; urgent: PatientQuery[] })
      } catch {
        /* the inbox panel waits for the next sync */
      }
    }
    void syncNow()
    const onOnline = () => {
      setOnline(true)
      void syncNow()
    }
    const onOffline = () => {
      setOnline(false)
      setTyping(true)
    }
    const onFocus = () => void syncNow()
    window.addEventListener("online", onOnline)
    window.addEventListener("offline", onOffline)
    window.addEventListener("focus", onFocus)
    document.addEventListener("visibilitychange", onFocus)
    const timer = window.setInterval(() => void syncNow(), 5000)
    return () => {
      stop = true
      window.removeEventListener("online", onOnline)
      window.removeEventListener("offline", onOffline)
      window.removeEventListener("focus", onFocus)
      document.removeEventListener("visibilitychange", onFocus)
      window.clearInterval(timer)
    }
  }, [])

  function stopSpeaking() {
    audioRef.current?.pause()
    if ("speechSynthesis" in window) window.speechSynthesis.cancel()
  }

  async function speak(text: string, language: SpeechLanguage) {
    stopSpeaking()
    const lang = voiceLang(language)
    const rate = window.localStorage.getItem("ashavaani-speed") === "slow" ? 0.7 : 1
    if (!gnaniConfigured) {
      speakInBrowser(text, lang, rate)
      return
    }
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language }),
      })
      if (!response.ok || !(response.headers.get("content-type") || "").includes("audio")) {
        speakInBrowser(text, lang)
        return
      }
      const url = URL.createObjectURL(await response.blob())
      const audio = new Audio(url)
      audioRef.current = audio
      await audio.play()
    } catch {
      speakInBrowser(text, lang)
    }
  }

  async function save(current: VisitCard, lines: string[]) {
    const row: SavedVisit = {
      ...current,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      synced: false,
      transcript: lines.join(" | "),
      worker: DEMO_WORKER,
      ward: household?.ward ?? null,
      corrections: correctionsRef.current,
    }
    correctionsRef.current = []
    await saveVisit(row)
    revision.current += 1
    setVisits((currentVisits) => [row, ...currentVisits])
    setPending((await listPending()).length)
    setCard(null)
    setUtterances([])
    setDraft("")
    setExtractor("")
    const copy = STRINGS[uiLang]
    setSavedNote(navigator.onLine ? copy.saved : `${copy.saved} ${copy.offlinePending}`)
    if (navigator.onLine) void speak(copy.saved, uiLang)
    else void speak(`${copy.saved} ${copy.offlinePending}`, uiLang)
  }

  async function runTranscript(text: string, currentCard: VisitCard | null, lines: string[], householdOverride?: string) {
    const clean = text.trim()
    if (!clean) {
      setError("No speech heard. Type the visit below.")
      return
    }
    const allHouseholds = [...extraHouseholds, ...HOUSEHOLDS]
    const intent = parseIntent(clean, allHouseholds)
    const freshHouse = parseNewHousehold(clean)
    if (freshHouse) {
      setHouseDraft(freshHouse)
      setSavedNote(freshHouse.readback)
      void speak(freshHouse.readback, "hi")
      return
    }
    if (intent.kind === "confirm" && houseDraft) {
      const created: Household = {
        id: `hh-${houseDraft.name.toLowerCase()}-${Date.now()}`,
        name: houseDraft.name,
        age: 25,
        village: DEMO_VILLAGE,
        status: houseDraft.pregnant ? "pregnant" : "general",
        pregnant: houseDraft.pregnant,
        pregnancy_week: houseDraft.pregnancy_week,
        note: houseDraft.ward ? `ward ${houseDraft.ward}` : "new household",
        ward: houseDraft.ward,
      }
      const next = [created, ...extraHouseholds]
      setExtraHouseholds(next)
      window.localStorage.setItem("ashavaani-households", JSON.stringify(next))
      setHouseholdId(created.id)
      setHouseDraft(null)
      setCard(null)
      setSavedNote(`${created.name} ghar save ho gaya.`)
      return
    }
    if (intent.kind === "pending") {
      const waiting = await listPending()
      const line = STRINGS[uiLang].pendingAnswer(waiting.length)
      setSavedNote(line)
      void speak(line, uiLang)
      return
    }
    if (intent.kind === "due") {
      const names = dueNames(HOUSEHOLDS, visits)
      const line = names.length > 0 ? `Aaj jaana hai: ${names.join(", ")}.` : "Aaj koi ghar due nahi."
      setSavedNote(line)
      void speak(line, "hi")
      return
    }
    if (intent.kind === "replay") {
      if (currentCard) void speak(currentCard.readback, currentCard.language)
      return
    }
    if (intent.kind === "confirm") {
      if (!currentCard) {
        setError(STRINGS[uiLang].greeting)
        return
      }
      await save(currentCard, [...lines, clean])
      return
    }
    const nextHouseholdId = householdOverride ?? intent.householdId ?? householdId
    if (nextHouseholdId !== householdId) setHouseholdId(nextHouseholdId)
    const household = allHouseholds.find((item) => item.id === nextHouseholdId)
    const previous = currentCard && currentCard.household_id === nextHouseholdId ? currentCard : null
    const priorLines = previous ? lines : []
    if (!household) {
      setError("Pick a household first.")
      return
    }
    setBusy(true)
    setError("")
    setSavedNote("")
    try {
      let nextCard: VisitCard | null = null
      let nextExtractor = "rules"
      if (navigator.onLine) {
        try {
          const response = await fetch("/api/extract", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ transcript: clean, household_id: nextHouseholdId, previous }),
            signal: AbortSignal.timeout(3000),
          })
          const data = (await response.json()) as { message?: string; extractor?: string; card?: VisitCard }
          if (response.ok && data.card) {
            nextCard = data.card
            nextExtractor = data.extractor || "rules"
          }
        } catch {
          nextCard = null
        }
      }
      if (!nextCard) {
        nextCard = extractWithRules({ transcript: clean, household, previous })
        nextExtractor = "rules"
      }
      if (previous) {
        const changed = (Object.keys(previous.fields) as (keyof VisitFields)[]).filter(
          (key) => JSON.stringify(previous.fields[key]) !== JSON.stringify(nextCard.fields[key]),
        )
        if (changed.length > 0) correctionsRef.current = [...correctionsRef.current, { utterance: clean, changed }]
      } else {
        correctionsRef.current = []
      }
      setCard(nextCard)
      setExtractor(nextExtractor)
      setUtterances([...priorLines, clean])
      void speak(nextCard.readback, nextCard.language)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read that")
    } finally {
      setBusy(false)
    }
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
      if (gnaniConfigured) {
        const recorder = await openWavRecorder()
        stopRef.current = recorder.stop
        const blob = await recorder.done
        stopRef.current = null
        const body = new FormData()
        body.append("audio", blob, "clip.wav")
        body.append("language", uiLang === "kn" ? "kn-IN,hi-IN,en-IN" : uiLang === "en" ? "en-IN,hi-IN" : "hi-IN,kn-IN,en-IN")
        const response = await fetch("/api/stt", { method: "POST", body })
        const data = (await response.json()) as { ok?: boolean; transcript?: string; message?: string }
        if (!data.ok) throw new Error(data.message || "Speech recognition failed")
        heard = data.transcript || ""
      } else {
        if (!browserSttSupported()) {
          throw new Error("This browser has no speech recognition. Type the transcript instead.")
        }
        const session = listenInBrowser(uiLang === "kn" ? "kn-IN" : uiLang === "en" ? "en-IN" : "hi-IN")
        stopRef.current = session.stop
        heard = await session.done
        stopRef.current = null
      }
      await runTranscript(heard, card, utterances)
    } catch (cause) {
      stopRef.current = null
      const message = cause instanceof Error ? cause.message : ""
      if (!navigator.onLine || /network/i.test(message)) {
        setError("Offline: type the visit or use on-device dictation")
        document.getElementById("transcript")?.focus()
      } else {
        setError(message || "Microphone failed. Type the transcript instead.")
      }
    } finally {
      setListening(false)
    }
  }

  const copy = STRINGS[uiLang]
  const allHouseholds = [...extraHouseholds, ...HOUSEHOLDS]
  const ordered = dueHouseholds(allHouseholds, visits)
  const dueRows = ordered.filter((row) => row.kind === "today" || row.kind === "overdue")
  const household = allHouseholds.find((item) => item.id === householdId) ?? ordered[0]?.household ?? HOUSEHOLDS[0]
  const fields: VisitFields | null = card?.fields ?? null
  function startFromInbox(id: string) {
    setHouseholdId(id)
    setCard(null)
    setUtterances([])
    setSavedNote("")
    window.setTimeout(() => document.getElementById("visit")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0)
  }

  function chooseLang(lang: UiLang) {
    setUiLang(lang)
    saveUiLang(lang)
  }

  function editCard(patch: Partial<VisitFields>) {
    if (!card) return
    const owner = allHouseholds.find((item) => item.id === card.household_id)
    if (!owner) return
    const nextFields: VisitFields = {
      ...card.fields,
      complaints: [...(card.fields.complaints ?? [])],
      vaccines_given: [...(card.fields.vaccines_given ?? [])],
      ...patch,
    }
    setCard(makeCard(owner, card.visit_type, card.language, nextFields))
  }

  async function shareVisit(visit: SavedVisit) {
    const text = shareText(visit)
    const nav = navigator as Navigator & { share?: (data: { text: string }) => Promise<void> }
    if (nav.share) {
      try {
        await nav.share({ text })
        return
      } catch {
        /* fall through to WhatsApp */
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener")
  }

  function downloadFhir(visit: SavedVisit) {
    const blob = new Blob([JSON.stringify(fhirBundle(visit), null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `visit-${visit.id}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="app">
      <header className="top">
        <div className="title-row">
          <p className="brand">AshaVaani</p>
          <span id="net-status" className={online ? "net on" : "net off"}>{online ? "Online" : "Offline"}</span>
          {pending > 0 ? <span className="badge" id="pending-sync">{pending} pending</span> : null}
        </div>
        <LangSwitch lang={uiLang} onChange={chooseLang} />
        <h1 className="hello" id="greeting">{HELLO[uiLang]}</h1>
      </header>
      <OfflineBanner />

      {online ? null : <div className="notice" id="offline-note">{copy.offlinePending} {copy.speechNote}</div>}
      {error ? <div className="error">{error}</div> : null}
      {syncedToast ? <p className="saved" id="synced-toast">Synced ✓</p> : null}
      {savedNote ? <div className="saved" id="saved-note">{savedNote}</div> : null}

      <section id="escalation-queue">
        {inbox && inbox.now > 0 ? (
          <div className="alert">
            <h2>
              <Icon name="alert" />
              <span id="asha-notify">Need you now</span>
              <span className="count-pill" id="escalation-badge" aria-label={`${inbox.now} patients`}>{inbox.now}</span>
            </h2>
            <ul>
              {inbox.urgent.map((item) => (
                <li key={item.id}>
                  <strong>{item.household_name}</strong>
                  <div>{item.text}</div>
                  <div className="row">
                    <button type="button" className="ghost" onClick={() => startFromInbox(item.household_id)}><Icon name="mic" />Start visit</button>
                  </div>
                </li>
              ))}
            </ul>
            <p className="fine"><a href="/inbox" id="inbox-link">Open the inbox</a></p>
          </div>
        ) : (
          <p className="all-clear">
            <Icon name="check" />
            <span>
              {inbox ? "No patient needs you urgently." : "Patient questions show here when online."}
              {inbox && inbox.this_week > 0 ? <> <a href="/inbox" id="inbox-link">{inbox.this_week} asked for a visit this week</a>.</> : null}
            </span>
          </p>
        )}
      </section>

      <section className="panel" id="visit">
        <label htmlFor="household" className="block-title">{WHICH_HOUSE[uiLang]}</label>
        <select
          id="household"
          value={householdId}
          onChange={(event) => {
            setHouseholdId(event.target.value)
            setCard(null)
            setUtterances([])
            setExtractor("")
            setSavedNote("")
          }}
        >
          {ordered.map((row) => (
            <option key={row.household.id} value={row.household.id}>
              {row.kind === "overdue" || row.kind === "today" ? "due · " : ""}
              {householdLabel(row.household)}
            </option>
          ))}
        </select>
        <div className="mic-stage">
          <button type="button" id="mic" data-state={listening ? "listening" : busy ? "processing" : "idle"} className="mic" aria-pressed={listening} onClick={() => void onMic()} disabled={busy || !online || noMic}>
            <Icon name={listening ? "stop" : "mic"} size={64} />
          </button>
          <p className="mic-hint">{listening ? copy.stop : copy.mic}</p>
          {listening ? <p id="listening-state" className="fine">Listening…</p> : null}
          {noMic ? <p id="no-mic" className="fine">This browser has no microphone speech. Type the visit below.</p> : null}
        </div>
        <details className="type-toggle" open={typing} onToggle={(event) => setTyping((event.target as HTMLDetailsElement).open)}>
          <summary><Icon name="keyboard" />{copy.type}</summary>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void runTranscript(draft, card, utterances)
            }}
          >
            <label htmlFor="transcript" className="fine">{copy.speechNote}</label>
            <textarea id="transcript" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={DEMO_MEENA} />
            <div className="row">
              <button className="primary wide" id="fill-card" type="submit" disabled={busy || listening}>
                {card ? copy.correct : copy.fill}
              </button>
            </div>
          </form>
          <div className="row">
            <button type="button" className="ghost" id="demo-visit-1" onClick={() => { setHouseholdId("hh-meena"); setDraft(DEMO_MEENA); void runTranscript(DEMO_MEENA, null, [], "hh-meena") }}>
              {copy.demo1}
            </button>
            <button type="button" className="ghost" id="demo-visit-2" onClick={() => { setHouseholdId("hh-ramesh"); setDraft(DEMO_RAMESH); void runTranscript(DEMO_RAMESH, null, [], "hh-ramesh") }}>
              {copy.demo2}
            </button>
          </div>
        </details>
        {utterances.length > 0 ? (
          <p className="heard">
            <span>Heard: </span>
            {utterances.join(" · ")}
          </p>
        ) : null}
      </section>

      {houseDraft ? (
        <section className="panel visit-card" id="new-household">
          <h2>Naya ghar</h2>
          <p className="readback" id="house-readback">{houseDraft.readback}</p>
          <div className="row">
            <button type="button" className="primary" id="confirm-household" onClick={() => void runTranscript("haan", null, [])}>
              <Icon name="check" />Sahi hai
            </button>
          </div>
        </section>
      ) : null}

      {card && fields ? (
        <section className="panel visit-card" aria-live="polite">
          <h2>Visit card</h2>
          {card.high_risk.flag ? <div className="risk-flag" id="fired-rules"><Icon name="alert" /><span>{card.high_risk.message}. {card.high_risk.reasons.join(", ")}</span></div> : <div className="calm">No danger sign on the checklist.</div>}
          <p>{card.household_name} · {card.visit_type} · {card.language}</p>
          <p className="fine">{household?.pregnant ? `pregnant, ${household.pregnancy_week} weeks` : household?.note}</p>
          <label htmlFor="field-sys">BP</label>
          <div className="row">
            <input id="field-sys" inputMode="numeric" aria-label="BP systolic" value={fields.bp_systolic ?? ""} onChange={(event) => editCard({ bp_systolic: event.target.value === "" ? null : Number(event.target.value) })} />
            <input id="field-dia" inputMode="numeric" aria-label="BP diastolic" value={fields.bp_diastolic ?? ""} onChange={(event) => editCard({ bp_diastolic: event.target.value === "" ? null : Number(event.target.value) })} />
          </div>
          <label htmlFor="field-weight">Weight kg</label>
          <input id="field-weight" inputMode="decimal" value={fields.weight_kg ?? ""} onChange={(event) => editCard({ weight_kg: event.target.value === "" ? null : Number(event.target.value) })} />
          <label htmlFor="field-hb">Hb</label>
          <input id="field-hb" inputMode="decimal" value={fields.hb ?? ""} onChange={(event) => editCard({ hb: event.target.value === "" ? null : Number(event.target.value) })} />
          <label htmlFor="field-iron">Iron / IFA</label>
          <select id="field-iron" value={fields.iron_tablets == null ? "" : fields.iron_tablets ? "yes" : "no"} onChange={(event) => editCard({ iron_tablets: event.target.value === "" ? null : event.target.value === "yes" })}>
            <option value="">—</option>
            <option value="yes">yes</option>
            <option value="no">no</option>
          </select>
          <label htmlFor="field-week">Pregnancy week</label>
          <input id="field-week" inputMode="numeric" value={fields.pregnancy_week ?? ""} onChange={(event) => editCard({ pregnancy_week: event.target.value === "" ? null : Number(event.target.value) })} />
          <label htmlFor="field-complaints">Complaints</label>
          <input id="field-complaints" value={formatComplaints(fields.complaints)} onChange={(event) => editCard({ complaints: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} />
          <label htmlFor="field-vaccines">Vaccines</label>
          <input id="field-vaccines" value={(fields.vaccines_given ?? []).join(", ")} onChange={(event) => editCard({ vaccines_given: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} />
          <label htmlFor="field-tb">TB doses missed</label>
          <input id="field-tb" inputMode="numeric" value={fields.tb_doses_missed ?? ""} onChange={(event) => editCard({ tb_doses_missed: event.target.value === "" ? null : Number(event.target.value) })} />
          <p className="readback" id="readback">{card.readback}</p>
          <div className="row" id="confirm-row">
            <button type="button" className="ghost" id="confirm-replay" onClick={() => void speak(card.readback, card.language)}><Icon name="speaker" />{copy.replay}</button>
            <button type="button" className="ghost" id="confirm-correct" onClick={() => { setTyping(true); window.setTimeout(() => document.getElementById("transcript")?.focus(), 0) }}><Icon name="keyboard" />{copy.correct}</button>
            <button type="button" className="primary" id="confirm-save" onClick={() => void save(card, utterances)}><Icon name="check" />{copy.save}</button>
          </div>
          <p className="fine">{extractor}</p>
        </section>
      ) : null}

      <section className="panel" id="due-list">
        <h2>{DUE_TITLE[uiLang]}</h2>
        {dueRows.length === 0 ? <p className="fine">{NONE_DUE[uiLang]}</p> : null}
        <div className="due">
          {dueRows.map((row) => (
            <button
              key={row.household.id}
              type="button"
              className={`due-row ${row.kind}`}
              onClick={() => {
                setHouseholdId(row.household.id)
                setCard(null)
                setUtterances([])
                document.getElementById("visit")?.scrollIntoView({ behavior: "smooth", block: "start" })
              }}
            >
              <Icon name="home" size={30} />
              <span>
                <strong>{row.household.name}</strong>
                <span className="when">{DUE_WORD[row.kind === "overdue" ? "overdue" : "today"][uiLang]}</span>
                <span className="meta"> · {row.household.note}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>{SAVED_TITLE[uiLang]}</h2>
        {visits.length === 0 ? <p className="fine">{copy.noVisits}</p> : null}
        <ul className="visits">
          {visits.map((visit) => (
            <li key={visit.id}>
              <strong><a href={`/history?household=${visit.household_id}`}>{visit.household_name}</a></strong>
              {visit.high_risk.flag ? <span className="tag">{REFER_TO_PHC}</span> : null}
              <div className="meta">
                {new Date(visit.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                {" · "}
                {visit.visit_type}
                {" · "}
                {visit.synced ? "synced" : "not synced"}
              </div>
              <div className="row">
                {visit.high_risk.flag ? (
                  <button type="button" className="ghost" data-share={visit.id} onClick={() => void shareVisit(visit)}>{copy.share}</button>
                ) : null}
                <button type="button" className="ghost" data-fhir={visit.id} onClick={() => downloadFhir(visit)}>{copy.fhir}</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <details className="more" open={Boolean(card?.high_risk.flag)}>
        <summary><Icon name="alert" />{SIGNS_TITLE[uiLang]}</summary>
        <ul className="checks" id="checklist">
          {DANGER_SIGNS.map((sign) => {
            const hit = card?.high_risk.reasons.includes(sign) ?? false
            return (
              <li key={sign} className={hit ? "hit" : undefined}>
                {hit ? "●" : "○"} {copy.signs[sign] ?? sign}
              </li>
            )
          })}
        </ul>
        <p className="fine" id="checklist-source">{CHECKLIST_SOURCE} {REFER_TO_PHC}</p>
      </details>

      <p className="demo-strip"><strong>DEMO</strong> fictional households, not real patients. No Aadhaar. {DEMO_VILLAGE}.{gnaniConfigured ? "" : " Browser voice."}</p>
      <button type="button" className="ghost wide" id="demo-reset" onClick={() => void resetDemo()}>Demo reset</button>
      <div className="row"><ModeSwitch current="asha" /></div>
      <AshaNav current="home" />
    </main>
  )
}
