import assert from "node:assert/strict"
import test from "node:test"
import { extractWithRules } from "../lib/extract/rules.ts"
import { HOUSEHOLDS } from "../lib/households.ts"

const meena = HOUSEHOLDS.find((household) => household.id === "hh-meena")!
const kamala = HOUSEHOLDS.find((household) => household.id === "hh-kamala")!

test("Hb below 7 in pregnancy refers for severe anaemia", () => {
  const card = extractWithRules({ transcript: "hb 6.2", household: meena })
  assert.equal(card.high_risk.flag, true)
  assert.ok(card.high_risk.reasons.some((reason) => reason.includes("Hb below 7")))
})

test("blurred vision fires the headache danger sign", () => {
  const card = extractWithRules({ transcript: "sir dard hai, blurred vision", household: meena })
  assert.ok(card.high_risk.reasons.some((reason) => reason.includes("blurred vision")))
})

test("newborn not feeding fires the newborn sign", () => {
  const card = extractWithRules({ transcript: "not feeding, fast breathing", household: kamala })
  assert.equal(card.visit_type, "child")
  assert.ok(card.high_risk.reasons.some((reason) => reason.includes("Newborn")))
})
