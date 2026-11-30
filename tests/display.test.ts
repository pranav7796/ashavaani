import assert from "node:assert/strict"
import test from "node:test"
import { largeTextDataset } from "../lib/display.ts"

test("large text applies only when the setting is stored as 1", () => {
  assert.equal(largeTextDataset("1"), "1")
  assert.equal(largeTextDataset("0"), "")
  assert.equal(largeTextDataset(null), "")
})
