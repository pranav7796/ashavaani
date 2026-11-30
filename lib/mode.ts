export type AppMode = "asha" | "patient"

const KEY = "ashavaani-mode"

export function loadMode(): AppMode | null {
  if (typeof window === "undefined") return null
  const value = window.localStorage.getItem(KEY)
  return value === "asha" || value === "patient" ? value : null
}

export function saveMode(mode: AppMode): void {
  window.localStorage.setItem(KEY, mode)
}
