import assert from "node:assert/strict"
import test from "node:test"
import { ESCALATION_NOTICE } from "../lib/escalation.ts"
import { HOUSEHOLDS } from "../lib/households.ts"
import { CARD_DISCLAIMER, INFO_CARDS, INFO_CARD_VERSION } from "../lib/info-cards.ts"
import { triagePatient } from "../lib/triage.ts"

const meena = HOUSEHOLDS.find((household) => household.id === "hh-meena")!
const kamala = HOUSEHOLDS.find((household) => household.id === "hh-kamala")!
const ramesh = HOUSEHOLDS.find((household) => household.id === "hh-ramesh")!

test("red flag from the checklist escalates with the fixed notice", () => {
  const result = triagePatient("bahut tez sir dard aur dhundhla dikh raha hai, 7 mahine pregnant", meena)
  assert.equal(result.outcome, "escalate")
  if (result.outcome !== "escalate") return
  assert.equal(result.kind, "red_flag")
  assert.equal(result.notice, ESCALATION_NOTICE)
  assert.ok(result.reasons.some((reason) => reason.includes("blurred vision")))
})

test("routine questions match the same approved card in Hindi, Kannada, and English", () => {
  const hi = triagePatient("loha ki goli khane ka tarika", meena)
  const kn = triagePatient("kabbinad tablet tinuvudu", meena)
  const en = triagePatient("how do I take iron tablets with food", meena)
  assert.equal(hi.outcome, "card")
  assert.equal(kn.outcome, "card")
  assert.equal(en.outcome, "card")
  if (hi.outcome !== "card" || kn.outcome !== "card" || en.outcome !== "card") return
  assert.equal(hi.card.id, "ifa-food")
  assert.equal(kn.card.id, "ifa-food")
  assert.equal(en.card.id, "ifa-food")
  const card = INFO_CARDS.find((item) => item.id === "ifa-food")!
  assert.equal(hi.card.text.hi, card.text.hi)
  assert.equal(kn.card.text.kn, card.text.kn)
  assert.equal(en.card.text.en, card.text.en)
})

test("unclear and worried escalate and never return free text", () => {
  const unclear = triagePatient("mujhe kaunsi dawai chahiye", meena)
  const worried = triagePatient("iron tablet, I am worried", meena)
  assert.equal(unclear.outcome, "escalate")
  assert.equal(worried.outcome, "escalate")
  if (unclear.outcome !== "escalate" || worried.outcome !== "escalate") return
  assert.equal(unclear.kind, "unclear")
  assert.equal(worried.kind, "unclear")
  assert.equal(unclear.notice, ESCALATION_NOTICE)
  assert.equal(worried.notice, ESCALATION_NOTICE)
  assert.equal(JSON.stringify(unclear).includes(" mg"), false)
  assert.equal(JSON.stringify(worried).includes("diagnosis"), false)
})

test("approved cards are a fixed versioned list", () => {
  assert.equal(INFO_CARD_VERSION, "2026-11-30.1")
  assert.ok(INFO_CARDS.length >= 8 && INFO_CARDS.length <= 10)
  for (const card of INFO_CARDS) {
    assert.equal(card.disclaimer, CARD_DISCLAIMER)
    assert.match(card.source, /https:\/\//)
    assert.ok(card.text.hi.length > 20)
    assert.ok(card.text.kn.length > 20)
    assert.ok(card.text.en.length > 20)
  }
})

test("newborn and TB checklist hits escalate", () => {
  const newborn = triagePatient("not feeding, fever", kamala)
  const tb = triagePatient("TB follow up, 3 doses missed, haemoptysis", ramesh)
  const anaemia = triagePatient("hb 6.2", meena)
  assert.equal(newborn.outcome, "escalate")
  assert.equal(tb.outcome, "escalate")
  assert.equal(anaemia.outcome, "escalate")
  if (newborn.outcome === "escalate") assert.equal(newborn.kind, "red_flag")
  if (tb.outcome === "escalate") assert.ok(tb.reasons.some((reason) => reason.includes("TB")))
  if (anaemia.outcome === "escalate") assert.ok(anaemia.reasons.some((reason) => reason.includes("Hb below 7")))
})
