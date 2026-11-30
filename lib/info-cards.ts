import data from "./info-cards.json"

export type CardLang = "hi" | "kn" | "en"

export type InfoCard = {
  id: string
  title: Record<CardLang, string>
  text: Record<CardLang, string>
  keywords: string[]
  source: string
  disclaimer: string
}

export const INFO_CARD_VERSION = data.version
export const INFO_CARDS = data.cards as InfoCard[]
export const CARD_DISCLAIMER = "Approved demo content - reviewed list, not medical advice"

export function matchInfoCard(transcript: string): InfoCard | null {
  const text = transcript.toLowerCase()
  let best: { card: InfoCard; score: number } | null = null
  for (const card of INFO_CARDS) {
    let score = 0
    for (const keyword of card.keywords) {
      const needle = keyword.toLowerCase()
      if (needle && text.includes(needle)) score += needle.length
    }
    if (score > 0 && (!best || score > best.score)) best = { card, score }
  }
  return best?.card ?? null
}

export function infoCardById(id: string): InfoCard | undefined {
  return INFO_CARDS.find((card) => card.id === id)
}
