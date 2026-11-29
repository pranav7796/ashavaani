import { householdById, HOUSEHOLDS } from "./households"
import { isConfirmation, normalizeSpeech } from "./speech-text"
import type { Household } from "./types"

export type Intent =
  | { kind: "pending" }
  | { kind: "due" }
  | { kind: "replay" }
  | { kind: "confirm" }
  | { kind: "visit"; householdId?: string }

function matchHousehold(text: string, households: Household[]): Household | undefined {
  let best: Household | undefined
  let bestLength = 0
  for (const household of households) {
    const first = household.name.split(" ")[0]?.toLowerCase() ?? ""
    if (first.length < 3) continue
    if (new RegExp(`\\b${first}\\b`).test(text) && first.length > bestLength) {
      best = household
      bestLength = first.length
    }
  }
  return best
}

export function parseIntent(raw: string, households: Household[] = HOUSEHOLDS): Intent {
  const text = normalizeSpeech(raw)
  if (/\b(kitne visit pending|kitne pending|how many pending|eshtu pending|eshtu visit)\b/.test(text)) {
    return { kind: "pending" }
  }
  if (/aaj kiske ghar|aaj ke visit|today s visits|todays visits|ivattu yaava mane|ivattu yaar mane/.test(text)) {
    return { kind: "due" }
  }
  if (/\b(naya ghar|new household|hosa mane)\b/.test(text)) return { kind: "visit" }
  if (/^(replay|phir se sunao|phir se suno|dubara sunao)$/.test(text)) return { kind: "replay" }
  if (isConfirmation(raw)) return { kind: "confirm" }
  const household = matchHousehold(text, households)
  return { kind: "visit", householdId: household?.id }
}

export function householdFromIntent(id: string | undefined): Household | undefined {
  return id ? householdById(id) : undefined
}
