import { extractWithRules } from "../extract/rules"
import type { UiLang } from "../i18n"
import { DANGER_SIGNS } from "../risk"
import { normalizeSpeech } from "../speech-text"
import type { Household } from "../types"
import { matchTopic, type Topic } from "./content"
import { higher, notifyFor, type TriageLevel, type TriageResult } from "./types"

/**
 * Patient-side danger signs the visit checklist does not cover.
 * Sources: WHO maternal and newborn danger signs; Tele-MANAS (14416) for distress.
 */
const EXTRA_SIGNS: {
  label: string
  level: TriageLevel
  re: RegExp
  only?: (household: Household) => boolean
  reply?: "distress"
}[] = [
  {
    label: "Difficulty breathing",
    level: "emergency",
    re: /(saans lene mein (dikkat|taklif|takleef|pareshani)|saans nahi aa|saans phool|breathing (difficulty|problem)|difficulty breathing|can ?t breathe|cannot breathe|usiraata kashta|usiru kashta)/,
  },
  { label: "Fainted or unconscious", level: "emergency", re: /(behosh|unconscious|\bfaint(ed)?\b|prajne tappi|prajne illa)/ },
  { label: "Chest pain", level: "emergency", re: /(seene mein dard|chhati mein dard|chest pain|ede novu)/ },
  {
    label: "Severe abdominal pain",
    level: "emergency",
    re: /(tez pet dard|tez pete dard|bahut pet dard|bahut pete dard|severe (stomach|abdominal) pain|tumba hotte novu)/,
  },
  {
    label: "Leaking fluid in pregnancy",
    level: "emergency",
    re: /(paani (gir|nikal|aa|beh) (raha|gaya|rahi)|water broke|leaking (fluid|water)|neeru hog|neeru sor)/,
    only: (household) => household.pregnant,
  },
  {
    label: "Thoughts of self-harm",
    level: "emergency",
    re: /(marna chah|mar jaana chah|jeena nahi chah|khudkushi|aatmahatya|atmahatya|suicide|kill myself|end my life|saayabeku)/,
    reply: "distress",
  },
  {
    label: "Baby looks yellow",
    level: "urgent",
    re: /(peela|peeli|jaundice|yellow|haladi)/,
    only: (household) => household.status === "postnatal" || household.status === "child",
  },
]

/** How far a non-danger symptom raises the level, by who reports it. */
function symptomLevel(symptom: string, household: Household): TriageLevel {
  const mother = household.pregnant || household.status === "postnatal"
  if (symptom === "high fever") return "urgent"
  if (symptom === "fever") return mother || household.status === "child" ? "urgent" : "visit"
  if (symptom === "stomach pain") return household.pregnant ? "urgent" : "visit"
  return "visit"
}

/** Worry is the ASHA's to answer, whatever else the message asks. */
const WORRY = /worried|\bworry\b|chinta|चिंता|ಚಿಂತ|pareshan|pareshaan|dar lag|darr lag|chinte|anxiety|scared/i

const BABY = /\b(baby|bachcha|bachche|bacchi|bachchi|shishu|navjaat|newborn|munna|munni|magu|maguvige)\b/

/** "khoon ki kami" means anaemia and "khoon ki jaanch" a blood test, not bleeding. */
function prepare(raw: string): string {
  return raw
    .replace(/khoon ki kami|khoon kam|khun ki kami/gi, " anaemia ")
    .replace(/khoon ki jaanch|khoon ki janch|khoon jaanch|khoon test/gi, " blood test ")
    .replace(/खून की कमी/g, " anaemia ")
    .replace(/खून की जांच/g, " blood test ")
}

export const REPLIES: Record<"emergency" | "urgent" | "visit" | "unknown" | "distress" | "self_care_note", Record<UiLang, string>> = {
  emergency: {
    hi: "Yeh khatre ka lakshan ho sakta hai. Abhi PHC ya hospital jaayein. Ambulance ke liye 108 call karein. Aapki ASHA ko turant bata diya gaya hai.",
    kn: "Idu apaayada lakshana aagirabahudu. Ee kshana PHC athava aaspatrege hogi. Ambulance ge 108 ge call maadi. Nimma ASHA avarige takshana tilisalaagide.",
    en: "This could be a danger sign. Go to the PHC or hospital now. Call 108 for an ambulance. Your ASHA has been told right away.",
  },
  urgent: {
    hi: "Ise aaj hi dikhana zaroori hai. Aapki ASHA ko abhi bata diya gaya hai, woh aaj sampark karengi. Halat bigde to 108 call karein.",
    kn: "Idannu ivattE torisabeku. Nimma ASHA avarige ee kshana tilisalaagide, avaru ivattu samparkisuttare. Paristhiti hadagettare 108 ge call maadi.",
    en: "This needs to be seen today. Your ASHA has been told and will contact you today. If things get worse, call 108.",
  },
  visit: {
    hi: "Aapki ASHA ko bata diya gaya hai. Woh is hafte aapse milengi. Koi khatre ka lakshan ho to turant 108 call karein.",
    kn: "Nimma ASHA avarige tilisalaagide. Avaru ee vaara nimmannu bhetiyaaguttare. Apaayada lakshana kandare takshana 108 ge call maadi.",
    en: "Your ASHA has been told. She will visit you this week. If you see a danger sign, call 108 at once.",
  },
  unknown: {
    hi: "Main poori tarah samajh nahi paayi. Aapki ASHA ko bata diya gaya hai, woh aapse baat karengi.",
    kn: "Nanage sariyaagi arthavaagalilla. Nimma ASHA avarige tilisalaagide, avaru nimmojote maataaduttare.",
    en: "I could not fully understand. Your ASHA has been told and will talk to you.",
  },
  distress: {
    hi: "Aap akeli nahi hain. Abhi Tele-MANAS 14416 par muft baat karein, ya khatra ho to 108 call karein. Aapki ASHA ko turant bata diya gaya hai.",
    kn: "Neevu obbaNTiyalla. Ee kshana Tele-MANAS 14416 ge uchitavaagi maataadi, athava apaaya iddare 108 ge call maadi. Nimma ASHA avarige takshana tilisalaagide.",
    en: "You are not alone. Call Tele-MANAS on 14416 now, free, or call 108 if you are in danger. Your ASHA has been told right away.",
  },
  self_care_note: {
    hi: "Yeh aam salah hai, ilaaj nahi.",
    kn: "Idu saamaanya salahe, chikitse alla.",
    en: "This is general advice, not treatment.",
  },
}

export type RulesTriage = TriageResult & {
  /** True when no rule, symptom, or topic matched at all. The only case the LLM may fill in. */
  unmatched: boolean
}

export function composeReply(level: TriageLevel, topic: Topic | null, lang: UiLang, options: { distress?: boolean; unmatched?: boolean } = {}): string {
  if (options.distress) return REPLIES.distress[lang]
  if (level === "emergency") return REPLIES.emergency[lang]
  if (level === "urgent") return REPLIES.urgent[lang]
  if (level === "visit") {
    if (options.unmatched) return REPLIES.unknown[lang]
    if (topic?.id === "asha_request") return topic.reply[lang]
    return topic ? `${REPLIES.visit[lang]} ${topic.reply[lang]}` : REPLIES.visit[lang]
  }
  return topic ? `${topic.reply[lang]} ${REPLIES.self_care_note[lang]}` : REPLIES.unknown[lang]
}

/** Deterministic triage. Runs on the phone (offline) and on the server. */
export function triageWithRules(input: { text: string; household: Household; lang: UiLang }): RulesTriage {
  const raw = prepare(input.text)
  const text = normalizeSpeech(raw).toLowerCase()
  const card = extractWithRules({ transcript: raw, household: input.household })
  const symptoms = [...card.fields.complaints]
  const reasons: string[] = [...card.high_risk.reasons]
  let level: TriageLevel = reasons.length > 0 ? "emergency" : "self_care"
  let distress = false

  for (const sign of EXTRA_SIGNS) {
    if (sign.only && !sign.only(input.household)) continue
    if (!sign.re.test(text)) continue
    reasons.push(sign.label)
    level = higher(level, sign.level)
    if (sign.reply === "distress") distress = true
  }

  // A baby mentioned by a mother counts as a newborn for the newborn danger signs.
  const baby = BABY.test(text) && (input.household.status === "postnatal" || input.household.status === "child")
  if (baby && symptoms.some((item) => item === "fever" || item === "high fever" || item === "not feeding" || item === "fast breathing")) {
    if (!reasons.includes(DANGER_SIGNS[7])) reasons.push(DANGER_SIGNS[7])
    level = "emergency"
  }

  const topic = matchTopic(text, input.household, raw)
  const covered = topic?.covers && topic.covers.when(input.household) ? topic.covers.symptoms : []
  for (const symptom of symptoms) {
    if (covered.includes(symptom)) continue
    // Symptoms behind a danger sign are already named by it.
    if (level !== "emergency") reasons.push(`Symptom: ${symptom}`)
    level = higher(level, symptomLevel(symptom, input.household))
  }
  if (topic?.minLevel) {
    level = higher(level, topic.minLevel)
    reasons.push(topic.title)
  }
  if (WORRY.test(text) || WORRY.test(raw)) {
    level = higher(level, "visit")
    reasons.push("Patient is worried")
  }

  const unmatched = level === "self_care" && !topic
  if (unmatched) {
    level = "visit"
    reasons.push("Not understood, ASHA to follow up")
  }
  return {
    level,
    notify: notifyFor(level),
    topic: topic?.id ?? null,
    reasons,
    symptoms,
    reply: composeReply(level, topic, input.lang, { distress, unmatched }),
    source: "rules",
    unmatched,
  }
}
