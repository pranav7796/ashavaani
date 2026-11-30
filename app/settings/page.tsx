"use client"

import { useEffect, useState } from "react"
import { AshaNav, PatientNav } from "@/components/BottomNav"
import { Icon } from "@/components/Icon"
import { LangSwitch } from "@/components/LangSwitch"
import { ModeSwitch } from "@/components/ModeSwitch"
import { applyLargeText } from "@/lib/display"
import { clearLocalVisits } from "@/lib/db"
import { loadUiLang, saveUiLang, STRINGS, type UiLang } from "@/lib/i18n"
import { loadMode, type AppMode } from "@/lib/mode"

export default function SettingsPage() {
  const [uiLang, setUiLang] = useState<UiLang>("hi")
  const [note, setNote] = useState("")
  const [large, setLarge] = useState(false)
  const [slow, setSlow] = useState(false)
  const [mode, setMode] = useState<AppMode>("asha")
  useEffect(() => {
    setMode(loadMode() ?? "asha")
    setUiLang(loadUiLang())
    setLarge(window.localStorage.getItem("ashavaani-large") === "1")
    setSlow(window.localStorage.getItem("ashavaani-speed") === "slow")
    applyLargeText()
  }, [])
  const copy = STRINGS[uiLang]

  function chooseLang(lang: UiLang) {
    setUiLang(lang)
    saveUiLang(lang)
  }

  async function resetDemo() {
    try {
      await clearLocalVisits()
      for (const key of Object.keys(window.localStorage)) {
        if (key === "ashavaani-patient-queue" || key.startsWith("ashavaani-meds-")) window.localStorage.removeItem(key)
      }
      if (navigator.onLine) {
        await fetch("/api/demo/reset", { method: "POST" })
        await new Promise((resolve) => window.setTimeout(resolve, 400))
        await fetch("/api/demo/reset", { method: "POST" })
      }
      setNote(copy.resetDone)
    } catch {
      setNote(copy.resetDone)
    }
  }

  const words = SETTINGS_WORDS[uiLang]

  function toggleLarge() {
    const on = !large
    setLarge(on)
    window.localStorage.setItem("ashavaani-large", on ? "1" : "0")
    document.documentElement.dataset.large = on ? "1" : ""
  }

  function toggleSlow() {
    const on = !slow
    setSlow(on)
    window.localStorage.setItem("ashavaani-speed", on ? "slow" : "normal")
  }

  return (
    <main className="app">
      <header className="top">
        <p className="brand">AshaVaani</p>
        <h1 className="hello">{copy.settings}</h1>
      </header>

      <section className="panel">
        <h2><Icon name="globe" />{words.language}</h2>
        <LangSwitch lang={uiLang} onChange={chooseLang} />
      </section>

      <section className="panel">
        <h2><Icon name="person" />{words.who}</h2>
        <ModeSwitch current={mode} />
      </section>

      <section className="panel">
        <h2><Icon name="speaker" />{words.easier}</h2>
        <div className="meds">
          <button type="button" className="med" id="large-text" role="switch" aria-checked={large} aria-pressed={large} onClick={toggleLarge}>
            <span className="box"><Icon name="check" size={26} /></span>
            <span>{words.large}</span>
          </button>
          <button type="button" className="med" id="slow-speech" role="switch" aria-checked={slow} aria-pressed={slow} onClick={toggleSlow}>
            <span className="box"><Icon name="check" size={26} /></span>
            <span>{words.slow}</span>
          </button>
        </div>
      </section>

      <section className="panel">
        <button type="button" className="ghost wide" id="reset-demo" onClick={() => void resetDemo()}>{copy.reset}</button>
        {note ? <p className="saved" id="saved-note">{note}</p> : null}
      </section>
      <p className="foot" id="disclaimer">{copy.disclaimer}</p>
      {mode === "patient" ? <PatientNav lang={uiLang} current="settings" /> : <AshaNav current="settings" />}
    </main>
  )
}

const SETTINGS_WORDS: Record<UiLang, { language: string; who: string; easier: string; large: string; slow: string }> = {
  hi: { language: "Bhasha", who: "Phone kaun chala raha hai", easier: "Aasaan banayein", large: "Bade akshar", slow: "Dheere bolkar sunao" },
  kn: { language: "Bhaashe", who: "Phone yaaru balasuttaare", easier: "Sulabha maadi", large: "Dodda akshara", slow: "Nidhaanavaagi heli" },
  en: { language: "Language", who: "Who is using this phone", easier: "Make it easier", large: "Large text", slow: "Read aloud slowly" },
}
