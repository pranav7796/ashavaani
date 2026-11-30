import assert from "node:assert/strict"
import test from "node:test"
import { extractWithRules } from "../lib/extract/rules.ts"
import { HOUSEHOLDS } from "../lib/households.ts"
import { parseIntent } from "../lib/intent.ts"
import { parseNewHousehold } from "../lib/household-draft.ts"

const meena = HOUSEHOLDS.find((household) => household.id === "hh-meena")!
const ramesh = HOUSEHOLDS.find((household) => household.id === "hh-ramesh")!

test("Hindi visit read-back and high-risk flag", () => {
  const card = extractWithRules({
    transcript: "BP 140 by 90, weight 58 kilo, iron tablets di, pete dard hai",
    household: meena,
  })
  assert.equal(card.language, "hi")
  assert.equal(card.high_risk.flag, true)
  assert.equal(
    card.readback,
    "Meena, ANC visit. BP 140/90, wazan 58 kg, iron tablets di gayi, shikayat: pete dard. BP 140/90 hai, isliye high-risk flag. Aaj ANM ya PHC ko refer karein. Sahi hai?",
  )
})

test("Hindi correction keeps the rest of the same card", () => {
  const first = extractWithRules({
    transcript: "BP 140 by 90, weight 58 kilo, iron tablets di, pete dard hai",
    household: meena,
  })
  const next = extractWithRules({ transcript: "BP 130 by 80, nahi 140", household: meena, previous: first })
  assert.equal(next.fields.bp_systolic, 130)
  assert.equal(next.fields.bp_diastolic, 80)
  assert.equal(next.fields.weight_kg, 58)
  assert.equal(next.high_risk.flag, false)
  assert.deepEqual(next.fields.complaints, ["stomach pain"])
})

test("Kannada visit reads back in Kannada", () => {
  const card = extractWithRules({
    transcript: "BP 150 by 100, weight 62 kilo, iron tablet kottide, hottu novu ide",
    household: meena,
  })
  assert.equal(card.language, "kn")
  assert.match(card.readback, /Sari ide\?$/)
  assert.match(card.readback, /tuka 62 kg/)
})

test("Hindi sample visit fills the same card in Latin and Devanagari", () => {
  const lines = [
    "BP 150 by 100, 6 mahine pregnant, pair mein sujan",
    "बीपी 150 बाय 100, 6 महीने प्रेग्नेंट, पैर में सूजन",
    "बीपी १५० बाय १००, ६ महीने प्रेग्नेंट, पैर में सूजन",
  ]
  for (const line of lines) {
    const card = extractWithRules({ transcript: line, household: meena })
    assert.equal(card.language, "hi", line)
    assert.equal(card.fields.bp_systolic, 150, line)
    assert.equal(card.fields.bp_diastolic, 100, line)
    assert.equal(card.fields.pregnancy_week, 24, line)
    assert.equal(card.high_risk.flag, true, line)
    assert.ok(card.high_risk.reasons.some((reason) => reason.includes("140/90")), line)
    assert.ok(card.high_risk.reasons.some((reason) => reason.includes("Swelling")), line)
    assert.match(card.readback, /Sahi hai\?$/, line)
  }
})

test("six months pregnant with BP 150 and swelling is high risk", () => {
  const card = extractWithRules({
    transcript: "BP 150 by 100, 6 months pregnant, swelling",
    household: meena,
  })
  assert.equal(card.fields.bp_systolic, 150)
  assert.equal(card.fields.bp_diastolic, 100)
  assert.equal(card.fields.pregnancy_week, 24)
  assert.equal(card.high_risk.flag, true)
  assert.ok(card.high_risk.reasons.some((reason) => reason.includes("140/90")))
  assert.ok(card.high_risk.reasons.some((reason) => reason.includes("Swelling")))
})

test("Devanagari speech-to-text visit gets the same BP flag", () => {
  const card = extractWithRules({
    transcript: "बीपी 150 बाय 100, 6 महीने प्रेग्नेंट, पैर में सूजन",
    household: meena,
  })
  assert.equal(card.fields.bp_systolic, 150)
  assert.equal(card.fields.bp_diastolic, 100)
  assert.equal(card.fields.pregnancy_week, 24)
  assert.ok(card.high_risk.reasons.some((reason) => reason.includes("140/90")))
})

test("Devanagari due-list question is the due intent", () => {
  assert.equal(parseIntent("आज किसके घर जाना है?").kind, "due")
})

test("English visit reads back in English", () => {
  const card = extractWithRules({
    transcript: "weight 58 kg, gave iron tablets, stomach pain",
    household: meena,
  })
  assert.equal(card.language, "en")
  assert.equal(card.fields.iron_tablets, true)
  assert.deepEqual(card.fields.complaints, ["stomach pain"])
  assert.match(card.readback, /Is this correct\?$/)
})

test("mixed Devanagari and Kannada is marked mixed", () => {
  const card = extractWithRules({ transcript: "पेट दर्द ಕೊಟ್ಟಿದೆ", household: meena })
  assert.equal(card.language, "mixed")
})

test("a different household does not keep the previous card", () => {
  const meenaCard = extractWithRules({ transcript: "BP 150 by 100, weight 62 kilo", household: meena })
  const rameshCard = extractWithRules({
    transcript: "TB follow up, 3 doses missed, haemoptysis",
    household: ramesh,
    previous: meenaCard,
  })
  assert.equal(rameshCard.fields.bp_systolic, null)
  assert.equal(rameshCard.fields.weight_kg, null)
  assert.equal(rameshCard.high_risk.flag, true)
})

test("intents for pending, due list, and confirm", () => {
  assert.equal(parseIntent("kitne visit pending hain?").kind, "pending")
  assert.equal(parseIntent("how many pending?").kind, "pending")
  assert.equal(parseIntent("aaj kiske ghar jaana hai").kind, "due")
  assert.equal(parseIntent("today's visits").kind, "due")
  assert.equal(parseIntent("ivattu yaava mane").kind, "due")
  assert.equal(parseIntent("sahi hai, save karo").kind, "confirm")
  assert.equal(parseIntent("start visit for Meena").householdId, "hh-meena")
})

test("new household waits for confirm", () => {
  const draft = parseNewHousehold("naya ghar: Sunita, ward 3, pregnant 4 mahine")
  assert.equal(draft?.name, "Sunita")
  assert.equal(draft?.ward, "3")
  assert.equal(draft?.pregnancy_week, 16)
  assert.match(draft?.readback ?? "", /Sahi hai\?/)
})
