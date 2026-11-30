/** Large text is on only when Settings stored "1". */
export function largeTextDataset(stored: string | null): "1" | "" {
  return stored === "1" ? "1" : ""
}

export function applyLargeText(): void {
  if (typeof document === "undefined" || typeof localStorage === "undefined") return
  document.documentElement.dataset.large = largeTextDataset(localStorage.getItem("ashavaani-large"))
}
