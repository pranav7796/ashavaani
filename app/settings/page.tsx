"use client"

import { useEffect, useState } from "react"
import { clearLocalVisits } from "@/lib/db"
import { loadUiLang, saveUiLang, STRINGS, type UiLang } from "@/lib/i18n"
import { loadMode, saveMode, type AppMode } from "@/lib/mode"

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

  return (
    <main className="app">
      <header className="top">
        <h1>{copy.settings}</h1>
        <p><a href={mode === "patient" ? "/patient" : "/"}>AshaVaani</a></p>
      </header>
      <section className="panel" id="mode-switch">
        <h2>Mode</h2>
        <div className="row">
          {(["asha", "patient"] as const).map((item) => (
            <button
              key={item}
              type="button"
              id={`mode-${item}`}
              className={mode === item ? "lang on" : "lang"}
              onClick={() => {
                saveMode(item)
                setMode(item)
              }}
            >
              {item === "asha" ? "ASHA worker" : "Patient / family"}
            </button>
          ))}
        </div>
      </section>
      <div className="row" id="language-switch">
        <button type="button" id="lang-hi" className={uiLang === "hi" ? "lang on" : "lang"} onClick={() => chooseLang("hi")}>हिंदी</button>
        <button type="button" id="lang-kn" className={uiLang === "kn" ? "lang on" : "lang"} onClick={() => chooseLang("kn")}>ಕನ್ನಡ</button>
        <button type="button" id="lang-en" className={uiLang === "en" ? "lang on" : "lang"} onClick={() => chooseLang("en")}>English</button>
      </div>
      <section className="panel">
        <label>
          <input
            id="large-text"
            type="checkbox"
            checked={large}
            onChange={(event) => {
              const on = event.target.checked
              setLarge(on)
              window.localStorage.setItem("ashavaani-large", on ? "1" : "0")
              document.documentElement.dataset.large = on ? "1" : ""
            }}
          />
          Large text
        </label>
        <label>
          <input
            id="slow-speech"
            type="checkbox"
            checked={slow}
            onChange={(event) => {
              const on = event.target.checked
              setSlow(on)
              window.localStorage.setItem("ashavaani-speed", on ? "slow" : "normal")
            }}
          />
          Slow read-back
        </label>
      </section>
      <section className="panel">
        <button type="button" className="ghost" id="reset-demo" onClick={() => void resetDemo()}>{copy.reset}</button>
        {note ? <p className="saved" id="saved-note">{note}</p> : null}
      </section>
      <p className="notice" id="disclaimer">{copy.disclaimer}</p>
    </main>
  )
}
