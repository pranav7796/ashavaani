import { chromium } from "playwright"
import fs from "node:fs"

const base = process.env.E2E_BASE || "http://127.0.0.1:3010"
const chrome = process.env.CHROME_PATH || "/usr/local/bin/google-chrome"
const shots = process.env.E2E_SHOTS || "/opt/cursor/artifacts"
fs.mkdirSync(shots, { recursive: true })

const browser = await chromium.launch({ executablePath: chrome, headless: true })
const context = await browser.newContext({ viewport: { width: 480, height: 900 } })
const warm = await context.newPage()
await warm.goto(base + "/", { waitUntil: "domcontentloaded" })
await warm.waitForFunction(async () => {
  const ready = await navigator.serviceWorker?.ready
  if (!ready?.active) return false
  const cache = await caches.open("ashavaani-v6")
  return Boolean(await cache.match("/"))
})
const localStt = await warm.evaluate(() => {
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Ctor) return false
  return "processLocally" in new Ctor()
})
await context.setOffline(true)
const page = await context.newPage()
await page.goto(base + "/", { waitUntil: "domcontentloaded" })
await page.waitForFunction(() => document.getElementById("net-status")?.textContent === "Offline")
await page.screenshot({ path: `${shots}/offline-cold.png` })
const cold = await page.evaluate(() => ({
  status: document.getElementById("net-status")?.textContent,
  greeting: document.getElementById("greeting")?.textContent || "",
}))
await page.click("#transcript")
await page.fill("#transcript", "BP 150 by 100, 6 months pregnant, swelling")
await page.click("#fill-card")
await page.waitForSelector("#fired-rules")
const flagged = await page.locator("#fired-rules").innerText()
const readback = await page.locator("#readback").innerText()
await page.screenshot({ path: `${shots}/offline-flag.png` })
await page.click("#confirm-save")
await page.waitForSelector("#pending-sync")
const pending = await page.locator("#pending-sync").innerText()
await page.screenshot({ path: `${shots}/offline-pending.png` })
await context.setOffline(false)
await page.evaluate(() => window.dispatchEvent(new Event("online")))
await page.waitForSelector("#synced-toast", { timeout: 15000 })
const toast = await page.locator("#synced-toast").innerText()
const pendingGone = await page.locator("#pending-sync").count()
await page.goto(base + "/supervisor", { waitUntil: "domcontentloaded" })
const supervisor = await page.locator("body").innerText()
await page.screenshot({ path: `${shots}/offline-supervisor.png` })
console.log(JSON.stringify({ localStt, cold, flagged, readback, pending, toast, pendingGone, supervisorHasFlag: supervisor.includes("Refer to PHC today") }, null, 2))
if (cold.status !== "Offline" || !flagged.includes("140/90") || pending.trim() !== "1 pending" || toast !== "Synced ✓" || pendingGone !== 0 || !supervisor.includes("Refer to PHC today")) {
  process.exit(1)
}

await context.setOffline(true)
await page.goto(base + "/patient", { waitUntil: "domcontentloaded" })
await page.waitForFunction(() => document.getElementById("net-status")?.textContent === "Offline")
await page.click("#pick-hh-meena")
await page.waitForSelector("#patient-dashboard")
await page.screenshot({ path: `${shots}/patient-dashboard.png` })
const symptom = "bahut tez sir dard aur dhundhla dikh raha hai, 7 mahine pregnant"
await page.fill("#patient-transcript", symptom)
await page.click("#patient-send")
await page.waitForSelector("#answer.level-emergency")
const notice = await page.locator("#reply").innerText()
await page.waitForSelector("#patient-pending")
const patientPending = (await page.locator("#patient-pending").innerText()).trim()
await page.screenshot({ path: `${shots}/patient-escalation.png` })
await context.setOffline(false)
await page.evaluate(() => window.dispatchEvent(new Event("online")))
await page.waitForSelector("#synced-toast", { timeout: 20000 })
const patientToast = await page.locator("#synced-toast").innerText()
await page.click("#mode-asha")
await page.waitForSelector("#escalation-queue")
await page.waitForFunction((line) => document.getElementById("escalation-queue")?.textContent?.includes(line), symptom, { timeout: 20000 })
const queue = await page.locator("#escalation-queue").innerText()
await page.locator("#escalation-queue").screenshot({ path: `${shots}/asha-queue.png` })
await page.goto(base + "/inbox", { waitUntil: "domcontentloaded" })
const inboxNow = await page.locator("#inbox-now").innerText()
await page.goto(base + "/supervisor", { waitUntil: "domcontentloaded" })
const supervisorEsc = await page.locator("#supervisor-escalations").innerText()
await page.goto(base + "/patient", { waitUntil: "domcontentloaded" })
// Online, typing is folded under "Type instead" so the mic leads.
if (!(await page.locator("#patient-transcript").isVisible())) await page.click("#patient-dashboard summary")
await page.fill("#patient-transcript", "loha ki goli khane ka tarika")
await page.click("#patient-send")
await page.waitForSelector("#answer.level-self_care")
const cardText = await page.locator("#reply").innerText()
const cardSource = await page.locator("#answer-source").innerText()
await page.screenshot({ path: `${shots}/patient-card.png` })
console.log(JSON.stringify({ notice, patientPending, patientToast, queueHasSymptom: queue.includes(symptom), inboxHasSymptom: inboxNow.includes(symptom), supervisorHasEscalation: supervisorEsc.includes(symptom), cardSource, cardText: cardText.slice(0, 80) }, null, 2))
if (!notice.includes("108") || patientPending !== "1 pending" || patientToast !== "Synced ✓" || !queue.includes(symptom) || !inboxNow.includes(symptom) || !supervisorEsc.includes(symptom) || !cardSource.includes("anemiamuktbharat.info") || !cardText.includes("IFA")) {
  process.exit(1)
}
await browser.close()
