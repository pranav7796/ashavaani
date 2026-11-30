import type { UiLang } from "../i18n"
import { chatJson, llmConfigured } from "../llm-client"
import { DANGER_SIGNS } from "../risk"
import type { Household } from "../types"
import { TOPICS, topicById, topicFits } from "./content"
import { composeReply, triageWithRules, type RulesTriage } from "./rules"
import { higher, notifyFor, type TriageResult } from "./types"

const SYSTEM = `You read one message from a pregnant woman, a new mother, a parent, or a TB patient in rural India, or a family member writing for them.
The message may be Hindi, Kannada, English, or mixed, in any script or romanized.
You do not give advice. You only classify the message.
Return only JSON:
{"topic": string, "symptoms": string[], "danger": boolean, "reason": string}
- topic: one of ${TOPICS.map((topic) => `"${topic.id}"`).join(", ")}, or "unknown" when none fits.
- symptoms: short English names of any symptom the message describes, [] when none.
- danger: true if the message could describe any of these, or anything else that needs a health worker today:
${[...DANGER_SIGNS, "Difficulty breathing", "Fainted or unconscious", "Chest pain", "Severe abdominal pain", "Leaking fluid in pregnancy", "Thoughts of self-harm", "Baby looks yellow", "Fever in pregnancy, after delivery, or in a baby"].map((sign) => `  - ${sign}`).join("\n")}
  When you are unsure, danger is true.
- reason: one short English sentence for the health worker.`

type LlmVerdict = { topic: string | null; symptoms: string[]; danger: boolean; reason: string }

function asVerdict(value: unknown): LlmVerdict {
  const source = value && typeof value === "object" ? (value as Record<string, unknown>) : {}
  const topic = typeof source.topic === "string" && topicById(source.topic) ? source.topic : null
  const symptoms = Array.isArray(source.symptoms)
    ? source.symptoms.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 8)
    : []
  // Anything other than an explicit false counts as danger.
  const danger = source.danger !== false
  const reason = typeof source.reason === "string" ? source.reason.slice(0, 200) : ""
  return { topic, symptoms, danger, reason }
}

/**
 * Combines the rules with the LLM's reading.
 * The LLM can raise the level and add reasons. It can choose a topic only when the rules
 * matched nothing at all, and only when it reports no danger and no symptoms.
 */
export function mergeVerdict(rules: RulesTriage, verdict: LlmVerdict, household: Household, lang: UiLang): TriageResult {
  let level = rules.level
  const reasons = [...rules.reasons]
  let topicId = rules.topic
  let unmatched = rules.unmatched
  const symptoms = [...rules.symptoms, ...verdict.symptoms.filter((item) => !rules.symptoms.includes(item))]

  // A topic that answers its own symptoms (vomiting in early pregnancy) keeps them self-care
  // unless the LLM sees danger.
  const rulesTopic = topicById(rules.topic)
  const covered = Boolean(rulesTopic?.covers && rulesTopic.covers.when(household))
  if (verdict.danger) {
    level = higher(level, "urgent")
    reasons.push(`AI flagged: ${verdict.reason || "possible danger sign"}`)
  } else if (verdict.symptoms.length > 0 && !covered) {
    level = higher(level, "visit")
    if (verdict.reason) reasons.push(`AI: ${verdict.reason}`)
  }

  const topic = topicById(verdict.topic)
  if (rules.unmatched && topic && topicFits(topic, household) && !verdict.danger && verdict.symptoms.length === 0) {
    topicId = topic.id
    unmatched = false
    level = topic.id === "asha_request" ? "visit" : "self_care"
    reasons.push(`AI matched topic: ${topic.title}`)
  } else if (rules.unmatched && level !== rules.level) {
    unmatched = false
  }
  if (!unmatched) {
    const index = reasons.indexOf("Not understood, ASHA to follow up")
    if (index >= 0) reasons.splice(index, 1)
  }

  const distress = rules.reasons.includes("Thoughts of self-harm")
  return {
    level,
    notify: notifyFor(level),
    topic: topicId,
    reasons,
    symptoms,
    reply: composeReply(level, topicById(topicId) ?? null, lang, { distress, unmatched }),
    source: "rules+llm",
  }
}

function strip(rules: RulesTriage): TriageResult {
  const { unmatched: _unmatched, ...result } = rules
  return result
}

/** Server entry point: rules first, then the LLM when a key is set. Any LLM failure keeps the rules result. */
export async function triage(input: { text: string; household: Household; lang: UiLang }): Promise<TriageResult> {
  const rules = triageWithRules(input)
  // A rule already sent this to the top level. Nothing the LLM says could change it.
  if (rules.level === "emergency" || !llmConfigured()) return strip(rules)
  try {
    const verdict = asVerdict(
      await chatJson(
        SYSTEM,
        JSON.stringify({
          message: input.text,
          patient: {
            status: input.household.status,
            pregnant: input.household.pregnant,
            pregnancy_week: input.household.pregnancy_week,
          },
        }),
        12000,
      ),
    )
    return mergeVerdict(rules, verdict, input.household, input.lang)
  } catch {
    return strip(rules)
  }
}
