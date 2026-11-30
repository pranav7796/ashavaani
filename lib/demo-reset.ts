import { clearLocalVisits } from "./db"

const CONFIRM = "Demo data mita dein? Visits and patient questions on this phone and the supervisor list will clear. The demo village stays."

/** Clears this phone and the server demo rows, then reloads the built-in village. */
export async function resetDemo(): Promise<void> {
  if (!window.confirm(CONFIRM)) return
  await clearLocalVisits()
  for (const key of Object.keys(window.localStorage)) {
    if (key === "ashavaani-patient-queue" || key === "ashavaani-households" || key.startsWith("ashavaani-meds-")) {
      window.localStorage.removeItem(key)
    }
  }
  if (navigator.onLine) {
    await fetch("/api/demo/reset", { method: "POST" }).catch(() => undefined)
  }
  window.localStorage.setItem("ashavaani-mode", "asha")
  window.location.assign("/")
}
