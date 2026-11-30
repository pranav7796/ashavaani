"use client"

import { saveMode, type AppMode } from "@/lib/mode"

/** Who is holding the phone: the ASHA, or a patient and their family. */
export function ModeSwitch({ current }: { current: AppMode }) {
  return (
    <div className="seg" id="mode-switch" role="group" aria-label="Who is using the phone">
      <a id="mode-asha" className={current === "asha" ? "on" : undefined} href="/" onClick={() => saveMode("asha")}>
        ASHA
      </a>
      <a id="mode-patient" className={current === "patient" ? "on" : undefined} href="/patient" onClick={() => saveMode("patient")}>
        Patient / family
      </a>
    </div>
  )
}
