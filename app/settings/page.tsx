"use client"

import { useEffect, useState } from "react"
import { clearLocalVisits } from "@/lib/db"
import { loadUiLang, saveUiLang, STRINGS, type UiLang } from "@/lib/i18n"

export default function SettingsPage() {
  const [uiLang, setUiLang] = useState<UiLang>("hi")
  const [note, setNote] = useState("")
  useEffect(() => setUiLang(loadUiLang()), [])
  const copy = STRINGS[uiLang]

  function chooseLang(lang: UiLang) {
    setUiLang(lang)
    saveUiLang(lang)
  }

  async function resetDemo() {
    try {
      await clearLocalVisits()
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
        <p><a href="/">AshaVaani</a></p>
      </header>
      <div className="row" id="language-switch">
        <button type="button" id="lang-hi" className={uiLang === "hi" ? "lang on" : "lang"} onClick={() => chooseLang("hi")}>हिंदी</button>
        <button type="button" id="lang-kn" className={uiLang === "kn" ? "lang on" : "lang"} onClick={() => chooseLang("kn")}>ಕನ್ನಡ</button>
        <button type="button" id="lang-en" className={uiLang === "en" ? "lang on" : "lang"} onClick={() => chooseLang("en")}>English</button>
      </div>
      <section className="panel">
        <button type="button" className="ghost" id="reset-demo" onClick={() => void resetDemo()}>{copy.reset}</button>
        {note ? <p className="saved" id="saved-note">{note}</p> : null}
      </section>
      <p className="notice" id="disclaimer">{copy.disclaimer}</p>
    </main>
  )
}
