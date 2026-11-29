import assert from "node:assert/strict"
import test from "node:test"
import { extractWithRules } from "../lib/extract/rules.ts"
import { HOUSEHOLDS } from "../lib/households.ts"

const meena = HOUSEHOLDS.find((household) => household.id === "hh-meena")!

function bp(transcript: string) {
  return extractWithRules({ transcript, household: meena }).fields
}

test("ek sau chalis by nabbe is 140/90", () => {
  const fields = bp("ek sau chalis by nabbe")
  assert.equal(fields.bp_systolic, 140)
  assert.equal(fields.bp_diastolic, 90)
})

test("nooru nalavattu by tombattu is 140/90", () => {
  const fields = bp("nooru nalavattu by tombattu")
  assert.equal(fields.bp_systolic, 140)
  assert.equal(fields.bp_diastolic, 90)
})

test("one hundred forty by ninety is 140/90", () => {
  const fields = bp("one hundred forty by ninety")
  assert.equal(fields.bp_systolic, 140)
  assert.equal(fields.bp_diastolic, 90)
})

test("BP 140/90 and 140 over 90", () => {
  assert.equal(bp("BP 140/90").bp_systolic, 140)
  assert.equal(bp("BP 140/90").bp_diastolic, 90)
  assert.equal(bp("140 over 90").bp_systolic, 140)
  assert.equal(bp("140 over 90").bp_diastolic, 90)
})
