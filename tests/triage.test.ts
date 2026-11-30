import assert from "node:assert/strict"
import test from "node:test"
import { HOUSEHOLDS } from "../lib/households.ts"
import { CONTENT_VERSION, TOPICS, topicById } from "../lib/triage/content.ts"
import { triageWithRules } from "../lib/triage/rules.ts"
import { mergeVerdict } from "../lib/triage/triage.ts"

const meena = HOUSEHOLDS.find((household) => household.id === "hh-meena")! // pregnant, 20 weeks
const lalita = HOUSEHOLDS.find((household) => household.id === "hh-lalita")! // pregnant, 12 weeks
const radha = HOUSEHOLDS.find((household) => household.id === "hh-radha")! // postnatal
const ramesh = HOUSEHOLDS.find((household) => household.id === "hh-ramesh")! // TB
const kamala = HOUSEHOLDS.find((household) => household.id === "hh-kamala")! // child

test("bleeding in pregnancy is an emergency with 108 advice", () => {
  const result = triageWithRules({ text: "khoon aa raha hai", household: meena, lang: "hi" })
  assert.equal(result.level, "emergency")
  assert.equal(result.notify, "now")
  assert.ok(result.reasons.includes("Bleeding"))
  assert.match(result.reply, /108/)
})

test("Devanagari headache with blurred vision in pregnancy is an emergency", () => {
  // Gnani writes सिरदर्द joined; it must still match the danger sign.
  const result = triageWithRules({ text: "बहुत तेज सिरदर्द और धुंधला दिख रहा है, 7 महीने pregnant", household: meena, lang: "hi" })
  assert.equal(result.level, "emergency")
  assert.match(result.reply, /108/)
})

test("anaemia and blood-test wording is not read as bleeding", () => {
  const anaemia = triageWithRules({ text: "khoon ki kami ke liye iron ki goli kab lun", household: meena, lang: "hi" })
  assert.equal(anaemia.level, "self_care")
  assert.equal(anaemia.topic, "iron")
  const test = triageWithRules({ text: "khoon ki jaanch kab hogi", household: meena, lang: "hi" })
  assert.notEqual(test.level, "emergency")
})

test("routine iron question is answered from the library", () => {
  const result = triageWithRules({ text: "Iron ki goli kab lun?", household: meena, lang: "hi" })
  assert.equal(result.level, "self_care")
  assert.equal(result.notify, "digest")
  assert.equal(result.topic, "iron")
  assert.match(result.reply, /IFA/)
})

test("vomiting is covered in early pregnancy but sent for a visit later", () => {
  const early = triageWithRules({ text: "subah ulti aati hai, kya yeh normal hai", household: lalita, lang: "hi" })
  assert.equal(early.level, "self_care")
  assert.equal(early.topic, "nausea_early")
  const later = triageWithRules({ text: "subah ulti aati hai", household: meena, lang: "hi" })
  assert.equal(later.level, "visit")
})

test("fever in pregnancy is urgent", () => {
  const result = triageWithRules({ text: "mujhe bukhaar hai", household: meena, lang: "hi" })
  assert.equal(result.level, "urgent")
})

test("newborn fever from a postnatal mother is an emergency", () => {
  const result = triageWithRules({ text: "baby ko bukhaar hai", household: radha, lang: "hi" })
  assert.equal(result.level, "emergency")
})

test("patient-side danger signs: breathing, self-harm", () => {
  assert.equal(triageWithRules({ text: "I can't breathe properly", household: meena, lang: "en" }).level, "emergency")
  const distress = triageWithRules({ text: "jeena nahi chahti", household: radha, lang: "hi" })
  assert.equal(distress.level, "emergency")
  assert.match(distress.reply, /14416/)
})

test("an unclear message goes to the ASHA, not answered", () => {
  const result = triageWithRules({ text: "kal shaadi hai", household: ramesh, lang: "hi" })
  assert.equal(result.level, "visit")
  assert.ok(result.reasons.includes("Not understood, ASHA to follow up"))
})

test("TB question in Kannada reply", () => {
  const result = triageWithRules({ text: "TB dawai roz tagobeka", household: ramesh, lang: "kn" })
  assert.equal(result.topic, "tb_dose")
  assert.match(result.reply, /aushadhi/)
})

test("the LLM can raise a level but never lower one", () => {
  const rules = triageWithRules({ text: "mujhe bukhaar hai", household: meena, lang: "hi" })
  const calm = mergeVerdict(rules, { topic: "nutrition_pregnancy", symptoms: [], danger: false, reason: "" }, meena, "hi")
  assert.equal(calm.level, "urgent")
  const routine = triageWithRules({ text: "Iron ki goli kab lun?", household: meena, lang: "hi" })
  const raised = mergeVerdict(routine, { topic: "iron", symptoms: [], danger: true, reason: "mentions dizziness" }, meena, "hi")
  assert.equal(raised.level, "urgent")
})

test("an AI symptom does not undo a topic that covers it", () => {
  const rules = triageWithRules({ text: "subah ulti aati hai, kya yeh normal hai", household: lalita, lang: "hi" })
  const merged = mergeVerdict(rules, { topic: "nausea_early", symptoms: ["morning vomiting"], danger: false, reason: "" }, lalita, "hi")
  assert.equal(merged.level, "self_care")
  const danger = mergeVerdict(rules, { topic: "nausea_early", symptoms: ["vomiting"], danger: true, reason: "cannot keep water down" }, lalita, "hi")
  assert.equal(danger.level, "urgent")
})

test("the LLM can fill a topic only when the rules matched nothing", () => {
  const rules = triageWithRules({ text: "गर्भ में क्या खाना चाहिए", household: meena, lang: "hi" })
  const merged = mergeVerdict(rules, { topic: "nutrition_pregnancy", symptoms: [], danger: false, reason: "" }, meena, "hi")
  assert.equal(merged.level, "self_care")
  assert.equal(merged.topic, "nutrition_pregnancy")
  const withSymptom = mergeVerdict(rules, { topic: "nutrition_pregnancy", symptoms: ["weakness"], danger: false, reason: "weak" }, meena, "hi")
  assert.equal(withSymptom.level, "visit")
})

// Cases carried over from the first patient mode (PR #2).

test("checklist red flag in Hindi is an emergency", () => {
  const result = triageWithRules({ text: "bahut tez sir dard aur dhundhla dikh raha hai, 7 mahine pregnant", household: meena, lang: "hi" })
  assert.equal(result.level, "emergency")
  assert.ok(result.reasons.some((reason) => reason.includes("blurred vision")))
})

test("the iron question matches the same topic in Hindi, Kannada, and English", () => {
  const iron = topicById("iron")!
  for (const [text, lang] of [
    ["loha ki goli khane ka tarika", "hi"],
    ["kabbinad tablet tinuvudu", "kn"],
    ["how do I take iron tablets with food", "en"],
    ["आयरन की गोली", "hi"],
  ] as const) {
    const result = triageWithRules({ text, household: meena, lang })
    assert.equal(result.topic, "iron", text)
    assert.equal(result.level, "self_care", text)
    assert.ok(result.reply.startsWith(iron.reply[lang]), text)
  }
})

test("unclear and worried messages go to the ASHA, with no dose in the reply", () => {
  const unclear = triageWithRules({ text: "mujhe kaunsi dawai chahiye", household: meena, lang: "hi" })
  const worried = triageWithRules({ text: "iron tablet, I am worried", household: meena, lang: "en" })
  assert.equal(unclear.level, "visit")
  assert.equal(worried.level, "visit")
  assert.ok(worried.reasons.includes("Patient is worried"))
  for (const result of [unclear, worried]) assert.equal(/\d+\s*mg/.test(result.reply), false)
})

test("a bare \"is this normal?\" goes to the ASHA with the general answer", () => {
  const result = triageWithRules({ text: "kya ye normal hai", household: meena, lang: "hi" })
  assert.equal(result.topic, "pregnancy_normal")
  assert.equal(result.level, "visit")
})

test("every topic names a source and has all three languages", () => {
  assert.match(CONTENT_VERSION, /^\d{4}-\d{2}-\d{2}\.\d+$/)
  for (const topic of TOPICS) {
    assert.match(topic.source, /https:\/\//, topic.id)
    for (const lang of ["hi", "kn", "en"] as const) assert.ok(topic.reply[lang].length > 20, `${topic.id} ${lang}`)
    assert.equal(/\d+\s*mg/.test(topic.reply.en), false, topic.id)
  }
})

test("newborn, TB, and anaemia checklist hits are emergencies", () => {
  assert.equal(triageWithRules({ text: "not feeding, fever", household: kamala, lang: "en" }).level, "emergency")
  const tb = triageWithRules({ text: "TB follow up, 3 doses missed, haemoptysis", household: ramesh, lang: "en" })
  assert.equal(tb.level, "emergency")
  assert.ok(tb.reasons.some((reason) => reason.includes("TB")))
  const anaemia = triageWithRules({ text: "hb 6.2", household: meena, lang: "en" })
  assert.equal(anaemia.level, "emergency")
  assert.ok(anaemia.reasons.some((reason) => reason.includes("Hb below 7")))
})
