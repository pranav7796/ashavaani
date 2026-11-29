import { normalizeSpeech } from "./speech-text"

export type HouseholdDraft = {
  name: string
  ward: string | null
  pregnant: boolean
  pregnancy_week: number | null
  readback: string
}

/** "naya ghar: Sunita, ward 3, pregnant 4 mahine" waits for a confirm. */
export function parseNewHousehold(raw: string): HouseholdDraft | null {
  const text = normalizeSpeech(raw)
  if (!/\b(naya ghar|new household|hosa mane)\b/.test(text)) return null
  const name = text.match(/\b(?:naya ghar|new household|hosa mane)\s+([a-z]+)/)?.[1]
  if (!name) return null
  const ward = text.match(/\bward\s+(\d+)\b/)?.[1] ?? null
  const month = text.match(/\b(\d+)\s+mahine\b/)
  const pregnant = /\b(pregnant|garbh|pregnancy)\b/.test(text)
  const weeks = month && Number(month[1]) >= 1 && Number(month[1]) <= 10 ? Number(month[1]) * 4 : null
  const nice = name.charAt(0).toUpperCase() + name.slice(1)
  const bits = [nice]
  if (ward) bits.push(`ward ${ward}`)
  if (pregnant) bits.push(weeks ? `pregnant ${weeks} weeks` : "pregnant")
  return { name: nice, ward, pregnant, pregnancy_week: weeks, readback: `${bits.join(", ")}. Sahi hai?` }
}
