"use client"

export function ModeSwitch({ current }: { current: "asha" | "patient" }) {
  return (
    <div className="row" id="mode-switch">
      <a
        id="mode-asha"
        className={current === "asha" ? "lang on" : "lang"}
        href="/"
        onClick={() => window.localStorage.setItem("ashavaani-mode", "asha")}
      >
        ASHA
      </a>
      <a
        id="mode-patient"
        className={current === "patient" ? "lang on" : "lang"}
        href="/patient"
        onClick={() => window.localStorage.setItem("ashavaani-mode", "patient")}
      >
        Patient / family
      </a>
    </div>
  )
}
