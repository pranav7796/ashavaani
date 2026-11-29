/** One list, always shown with a comma and a space between items. */
export function complaintItems(value: unknown): string[] {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? [value] : []
  return raw
    .flatMap((item) => String(item).split(","))
    .map((item) => item.trim())
    .filter(Boolean)
}

export function formatComplaints(value: unknown): string {
  return complaintItems(value).join(", ")
}
