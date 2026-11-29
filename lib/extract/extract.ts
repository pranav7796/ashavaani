import { isConfirmation } from "../speech-text"
import type { Household, VisitCard } from "../types"
import { extractWithLlm, llmConfigured } from "./llm"
import { extractWithRules } from "./rules"

export type ExtractResult = {
  extractor: "llm" | "rules"
  llm_fallback: boolean
  confirmed: boolean
  card: VisitCard
}

/** One entry point. Uses the LLM when LLM_API_KEY is set, otherwise the built-in parser. */
export async function extractVisit(input: {
  transcript: string
  household: Household
  previous?: VisitCard | null
}): Promise<ExtractResult> {
  const previous =
    input.previous && input.previous.household_id === input.household.id ? input.previous : null
  const scoped = { ...input, previous }
  if (previous && isConfirmation(input.transcript)) {
    return { extractor: "rules", llm_fallback: false, confirmed: true, card: previous }
  }
  if (llmConfigured()) {
    try {
      const card = await extractWithLlm(scoped)
      return { extractor: "llm", llm_fallback: false, confirmed: false, card }
    } catch {
      const card = extractWithRules(scoped)
      return { extractor: "rules", llm_fallback: true, confirmed: false, card }
    }
  }
  return { extractor: "rules", llm_fallback: false, confirmed: false, card: extractWithRules(scoped) }
}
