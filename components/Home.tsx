"use client"

import { useEffect, useRef, useState } from "react"
import { clearLocalVisits, listPending, listToday, markSynced, saveVisit } from "@/lib/db"
import { extractWithRules } from "@/lib/extract/rules"
import { DEMO_VILLAGE, DEMO_WORKER, HOUSEHOLDS, householdById, householdLabel } from "@/lib/households"
import { DANGER_SIGNS, REFER_TO_PHC } from "@/lib/risk"
import { isConfirmation } from "@/lib/speech-text"
import type { SavedVisit, SpeechLanguage, VisitCard, VisitFields } from "@/lib/types"
import { browserSttSupported, listenInBrowser, speakInBrowser } from "@/lib/voice/browser"
import { openWavRecorder } from "@/lib/voice/record"

const SAMPLE = "BP 140 by 90, weight 58 kilo, iron tablets di, pete dard hai"

function show(value: string | number | boolean | null | undefined): string {
  if (value == null || value === "") return "—"
  if (typeof value === "boolean") return value ? "yes" : "no"
  return String(value)
}

function voiceLang(language: SpeechLanguage): "hi-IN" | "kn-IN" {
  return language === "kn" ? "kn-IN" : "hi-IN"
}

export default function Home({ gnaniConfigured }: { gnaniConfigured: boolean }) {
  const [householdId, setHouseholdId] = useState(HOUSEHOLDS[0]?.id ?? "")
  const [speechLang, setSpeechLang] = useState<"hi-IN" | "kn-IN">("hi-IN")
  const [draft, setDraft] = useState(SAMPLE)
  const [utterances, setUtterances] = useState<string[]>([])
  const [card, setCard] = useState<VisitCard | null>(null)
  const [extractor, setExtractor] = useState<string>("")
  const [visits, setVisits] = useState<SavedVisit[]>([])
  const [listening, setListening] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [savedNote, setSavedNote] = useState("")
  const [pending, setPending] = useState(0)
  const [online, setOnline] = useState(true)
  const stopRef = useRef<(() => void) | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const revision = useRef(0)
  const pauseSync = useRef(false)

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
          return
        }
        const response = await fetch("/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visits: waiting }),
          signal: AbortSignal.timeout(8000),
        })
        if (!response.ok) return
        const data = (await response.json()) as { ids?: string[] }
        await markSynced(data.ids ?? [])
        if (stop || revision.current !== seen) return
        setPending((await listPending()).length)
        setVisits(await listToday())
      } catch {
        const waiting = await listPending().catch(() => [])
        if (!stop && revision.current === seen) setPending(waiting.length)
      } finally {
        syncing = false
      }
    }
    void syncNow()
    const onOnline = () => {
      setOnline(true)
      void syncNow()
    }
    const onOffline = () => setOnline(false)
    window.addEventListener("online", onOnline)
    window.addEventListener("offline", onOffline)
    const timer = window.setInterval(() => void syncNow(), 5000)
    return () => {
      stop = true
      window.removeEventListener("online", onOnline)
      window.removeEventListener("offline", onOffline)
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
    if (!gnaniConfigured) {
      speakInBrowser(text, lang)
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
    }
    await saveVisit(row)
    revision.current += 1
    setVisits((currentVisits) => [row, ...currentVisits])
    setPending((await listPending()).length)
    setCard(null)
    setUtterances([])
    setDraft("")
    setExtractor("")
    setSavedNote(`Saved ${current.household_name} on this phone. Not synced.`)
    stopSpeaking()
  }

  async function resetDemo() {
    pauseSync.current = true
    revision.current += 1
    setError("")
    try {
      await clearLocalVisits()
      setVisits([])
      setPending(0)
      setCard(null)
      setUtterances([])
      setDraft(SAMPLE)
      setExtractor("")
      if (navigator.onLine) {
        await fetch("/api/demo/reset", { method: "POST" })
        await new Promise((resolve) => window.setTimeout(resolve, 400))
        await fetch("/api/demo/reset", { method: "POST" })
      }
      setSavedNote("Demo data reset.")
    } catch {
      setSavedNote("Demo data reset on this phone.")
    } finally {
      pauseSync.current = false
    }
  }

  async function runTranscript(text: string, currentCard: VisitCard | null, lines: string[]) {
    const clean = text.trim()
    if (!clean) {
      setError("No speech heard. Type the visit below.")
      return
    }
    if (isConfirmation(clean)) {
      if (!currentCard) {
        setError("Say the visit first. Confirm with haan after the card is read back.")
        return
      }
      await save(currentCard, [...lines, clean])
      return
    }
    const household = householdById(householdId)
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
            body: JSON.stringify({ transcript: clean, household_id: householdId, previous: currentCard }),
            signal: AbortSignal.timeout(4000),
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
        nextCard = extractWithRules({ transcript: clean, household, previous: currentCard })
        nextExtractor = "rules"
      }
      setCard(nextCard)
      setExtractor(nextExtractor)
      setUtterances([...lines, clean])
      if (navigator.onLine) void speak(nextCard.readback, nextCard.language)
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
    if (!navigator.onLine) {
      setError("Speech needs a network. Type the visit instead.")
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
        body.append("language", speechLang === "kn-IN" ? "kn-IN,hi-IN,en-IN" : "hi-IN,kn-IN,en-IN")
        const response = await fetch("/api/stt", { method: "POST", body })
        const data = (await response.json()) as { ok?: boolean; transcript?: string; message?: string }
        if (!data.ok) throw new Error(data.message || "Speech recognition failed")
        heard = data.transcript || ""
      } else {
        if (!browserSttSupported()) {
          throw new Error("This browser has no speech recognition. Type the transcript instead.")
        }
        const session = listenInBrowser(speechLang)
        stopRef.current = session.stop
        heard = await session.done
        stopRef.current = null
      }
      await runTranscript(heard, card, utterances)
    } catch (cause) {
      stopRef.current = null
      setError(cause instanceof Error ? cause.message : "Microphone failed. Type the transcript instead.")
    } finally {
      setListening(false)
    }
  }

  const household = householdById(householdId) ?? HOUSEHOLDS[0]
  const fields: VisitFields | null = card?.fields ?? null

  return (
    <main className="app">
      <header className="top">
        <div className="title-row">
          <h1>AshaVaani</h1>
          {pending > 0 ? <span className="badge" id="pending-sync">{pending} pending</span> : null}
        </div>
        <p>Voice field register for ASHA / ANM · {DEMO_VILLAGE}</p>
        <p><a href="/supervisor">Supervisor view</a></p>
      </header>

      <div className="banner">DEMO DATA — fictional households, not real patients. No Aadhaar.</div>
      {gnaniConfigured ? null : (
        <div className="notice">Gnani key not set, using browser voice. Speech needs a network. Typing works offline.</div>
      )}
      {online ? null : (
        <div className="notice" id="offline-note">You are offline. Typing and the on-phone parser still work. Speech needs a network.</div>
      )}
      {error ? <div className="error">{error}</div> : null}
      {savedNote ? <div className="saved">{savedNote}</div> : null}

      <section className="panel">
        <h2>Danger signs</h2>
        <p className="fine">Tick is from this checklist only. Any ticked line means {REFER_TO_PHC}.</p>
        <ul className="checks">
          {DANGER_SIGNS.map((sign) => {
            const hit = card?.high_risk.reasons.includes(sign) ?? false
            return (
              <li key={sign} className={hit ? "hit" : undefined}>
                {hit ? "●" : "○"} {sign}
              </li>
            )
          })}
        </ul>
        <p className="fine">Not treatment advice.</p>
      </section>

      <section className="panel">
        <label htmlFor="household">Household</label>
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
          {HOUSEHOLDS.map((item) => (
            <option key={item.id} value={item.id}>
              {householdLabel(item)}
            </option>
          ))}
        </select>
        <div className="row">
          <button type="button" className={speechLang === "hi-IN" ? "lang on" : "lang"} onClick={() => setSpeechLang("hi-IN")}>
            Hindi hi-IN
          </button>
          <button type="button" className={speechLang === "kn-IN" ? "lang on" : "lang"} onClick={() => setSpeechLang("kn-IN")}>
            Kannada kn-IN
          </button>
        </div>
        <div className="row">
          <button type="button" className={listening ? "mic live" : "mic"} onClick={() => void onMic()} disabled={busy || !online}>
            {listening ? "Stop" : "Tap to speak"}
          </button>
        </div>
        <p className="fine" id="speech-note">
          {listening ? "Listening… up to 30 seconds." : "Speech needs a network. Typing works offline, with no microphone."}
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void runTranscript(draft, card, utterances)
          }}
        >
          <label htmlFor="transcript">Typed transcript</label>
          <textarea
            id="transcript"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={SAMPLE}
          />
          <div className="row">
            <button className="primary" type="submit" disabled={busy || listening}>
              {card ? "Correct or confirm" : "Fill the card"}
            </button>
            {card ? (
              <button className="ghost" type="button" onClick={() => void save(card, utterances)} disabled={busy}>
                Save visit
              </button>
            ) : null}
          </div>
        </form>
        {utterances.length > 0 ? (
          <p className="heard">
            <span>Heard: </span>
            {utterances.join(" · ")}
          </p>
        ) : null}
      </section>

      {card && fields ? (
        <section className="panel" aria-live="polite">
          <h2>Visit card</h2>
          {card.high_risk.flag ? <div className="risk-flag">{card.high_risk.message}</div> : <div className="calm">No danger sign on the checklist.</div>}
          <dl>
            <dt>Household</dt>
            <dd>{card.household_name}</dd>
            <dt>Visit</dt>
            <dd>{card.visit_type}</dd>
            <dt>Language</dt>
            <dd>{card.language}</dd>
            <dt>Register</dt>
            <dd>
              {household?.pregnant ? `pregnant, ${household.pregnancy_week} weeks` : household?.note}
            </dd>
            <dt>BP</dt>
            <dd>
              {fields.bp_systolic == null ? "—" : `${fields.bp_systolic} / ${fields.bp_diastolic}`}
            </dd>
            <dt>Weight</dt>
            <dd>{show(fields.weight_kg)}{fields.weight_kg != null ? " kg" : ""}</dd>
            <dt>Hb</dt>
            <dd>{show(fields.hb)}</dd>
            <dt>Iron / IFA</dt>
            <dd>{show(fields.iron_tablets)}</dd>
            <dt>Pregnancy week</dt>
            <dd>{show(fields.pregnancy_week)}</dd>
            <dt>Complaints</dt>
            <dd>{fields.complaints.length ? fields.complaints.join(", ") : "—"}</dd>
            <dt>Next date</dt>
            <dd>{show(fields.next_date)}</dd>
          </dl>
          {card.high_risk.reasons.length > 0 ? <p className="fine">{card.high_risk.reasons.join(" · ")}</p> : null}
          <p className="readback">{card.readback}</p>
          <p className="fine">Parser: {extractor}. Say “haan” or “sahi hai”, or tap Save visit. Nothing is stored before that.</p>
        </section>
      ) : null}

      <section className="panel">
        <h2>Today&apos;s visits</h2>
        {visits.length === 0 ? <p className="fine">No visits saved today.</p> : null}
        <ul className="visits">
          {visits.map((visit) => (
            <li key={visit.id}>
              <strong>{visit.household_name}</strong>
              {visit.high_risk.flag ? <span className="tag">{REFER_TO_PHC}</span> : null}
              <div className="meta">
                {new Date(visit.created_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                {" · "}
                {visit.visit_type}
                {" · "}
                {visit.synced ? "synced" : "not synced"}
              </div>
            </li>
          ))}
        </ul>
        <div className="row">
          <button type="button" className="ghost" id="reset-demo" onClick={() => void resetDemo()}>
            Reset demo data
          </button>
        </div>
      </section>
    </main>
  )
}
