"use client"

import { saveMode, type AppMode } from "@/lib/mode"

export function ModeSwitch({ current }: { current: AppMode }) {
  return (
    <div className="row" id="mode-switch">
      <a id="mode-asha" className={current === "asha" ? "lang on" : "lang"} href="/" onClick={() => saveMode("asha")}>
        ASHA
      </a>
      <a id="mode-patient" className={current === "patient" ? "lang on" : "lang"} href="/patient" onClick={() => saveMode("patient")}>
        Patient / family
      </a>
    </div>
  )
}
