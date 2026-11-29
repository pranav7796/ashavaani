export type UiLang = "hi" | "kn" | "en"

const KEY = "ashavaani-ui-lang"

export function loadUiLang(): UiLang {
  if (typeof window === "undefined") return "hi"
  const value = window.localStorage.getItem(KEY)
  return value === "kn" || value === "en" ? value : "hi"
}

export function saveUiLang(lang: UiLang): void {
  window.localStorage.setItem(KEY, lang)
}

export const STRINGS: Record<
  UiLang,
  {
    greeting: string
    mic: string
    stop: string
    today: string
    demo1: string
    demo2: string
    replay: string
    correct: string
    save: string
    saved: string
    offlinePending: string
    settings: string
    history: string
    type: string
    fill: string
    speechNote: string
    noVisits: string
    share: string
    fhir: string
    disclaimer: string
    reset: string
    resetDone: string
    pendingAnswer: (count: number) => string
    signs: Record<string, string>
  }
> = {
  hi: {
    greeting: "Namaste, main AshaVaani hoon. Kis ghar ka daura shuru karein?",
    mic: "Bolne ke liye dabayein",
    stop: "Ruko",
    today: "Aaj ke ghar",
    demo1: "Demo visit 1: Meena ANC, high-risk",
    demo2: "Demo visit 2: Ramesh TB, refer",
    replay: "Phir se sunao",
    correct: "Theek karo",
    save: "Save karo",
    saved: "Daura save ho gaya.",
    offlinePending: "Network nahi hai, pending sync.",
    settings: "Settings",
    history: "History",
    type: "Type karein",
    fill: "Card bharo",
    speechNote: "Speech ke liye network chahiye. Typing offline chalti hai.",
    noVisits: "Aaj koi daura nahi.",
    share: "Share",
    fhir: "Download FHIR-like JSON",
    disclaimer: "Documentation and reminder aid. Not a diagnostic or prescribing tool. Demo data only. Never enter Aadhaar.",
    reset: "Reset demo data",
    resetDone: "Demo data reset.",
    pendingAnswer: (count) => `${count} visit pending hain.`,
    signs: {
      "Pregnant and BP 140/90 or higher": "Garbhvati aur BP 140/90 ya usse zyada",
      "Severe anaemia in pregnancy (Hb below 7)": "Garbh mein Hb 7 se kam",
      Bleeding: "Khoon",
      "Convulsions or fits": "Daura ya fits",
      "Severe headache with blurred vision": "Tez sir dard aur dhundhla dikhai",
      "Swelling of face or hands": "Chehre ya haath ki sujan",
      "No fetal movement": "Baby ki harkat nahi",
      "Newborn not feeding, fever, or fast breathing": "Navjaat: doodh nahi, bukhaar, ya tez saans",
      "TB: 3 or more missed doses, or haemoptysis": "TB: 3 ya usse zyada dose chhoot, ya haemoptysis",
    },
  },
  kn: {
    greeting: "Namaskara, nanu AshaVaani. Yaava mane darshana shuru maadona?",
    mic: "Matanaadalu ottiri",
    stop: "Nillisi",
    today: "Ivattu mane",
    demo1: "Demo visit 1: Meena ANC, high-risk",
    demo2: "Demo visit 2: Ramesh TB, refer",
    replay: "Matte kelisi",
    correct: "Saripadisi",
    save: "Save maadi",
    saved: "Darshana save aayitu.",
    offlinePending: "Network illa, pending sync.",
    settings: "Settings",
    history: "History",
    type: "Type maadi",
    fill: "Card tumbisi",
    speechNote: "Speech ge network beku. Typing offline kelasa maadutte.",
    noVisits: "Ivattu darshana illa.",
    share: "Share",
    fhir: "Download FHIR-like JSON",
    disclaimer: "Documentation and reminder aid. Not a diagnostic or prescribing tool. Demo data only. Never enter Aadhaar.",
    reset: "Reset demo data",
    resetDone: "Demo data reset.",
    pendingAnswer: (count) => `${count} visit pending ide.`,
    signs: {
      "Pregnant and BP 140/90 or higher": "Garbhini mattu BP 140/90 athava hechchu",
      "Severe anaemia in pregnancy (Hb below 7)": "Garbhiniyalli Hb 7 ginta kadime",
      Bleeding: "Rakta",
      "Convulsions or fits": "Fits",
      "Severe headache with blurred vision": "Tale novu mattu kammi kanasu",
      "Swelling of face or hands": "Mukha athava kai sujan",
      "No fetal movement": "Baby chaluvike illa",
      "Newborn not feeding, fever, or fast breathing": "Navajaata: haalu illa, jwara, athava vegavaada usir",
      "TB: 3 or more missed doses, or haemoptysis": "TB: 3 athava hechchu dose miss, athava haemoptysis",
    },
  },
  en: {
    greeting: "Hello, I am AshaVaani. Which household visit should we start?",
    mic: "Tap to speak",
    stop: "Stop",
    today: "Today's households",
    demo1: "Demo visit 1: Meena ANC, high-risk",
    demo2: "Demo visit 2: Ramesh TB, refer",
    replay: "Replay",
    correct: "Correct",
    save: "Save",
    saved: "Visit saved.",
    offlinePending: "No network, pending sync.",
    settings: "Settings",
    history: "History",
    type: "Type a visit",
    fill: "Fill the card",
    speechNote: "Speech needs a network. Typing works offline.",
    noVisits: "No visits saved today.",
    share: "Share",
    fhir: "Download FHIR-like JSON",
    disclaimer: "Documentation and reminder aid. Not a diagnostic or prescribing tool. Demo data only. Never enter Aadhaar.",
    reset: "Reset demo data",
    resetDone: "Demo data reset.",
    pendingAnswer: (count) => `${count} visits pending.`,
    signs: {
      "Pregnant and BP 140/90 or higher": "Pregnant and BP 140/90 or higher",
      "Severe anaemia in pregnancy (Hb below 7)": "Severe anaemia in pregnancy (Hb below 7)",
      Bleeding: "Bleeding",
      "Convulsions or fits": "Convulsions or fits",
      "Severe headache with blurred vision": "Severe headache with blurred vision",
      "Swelling of face or hands": "Swelling of face or hands",
      "No fetal movement": "No fetal movement",
      "Newborn not feeding, fever, or fast breathing": "Newborn not feeding, fever, or fast breathing",
      "TB: 3 or more missed doses, or haemoptysis": "TB: 3 or more missed doses, or haemoptysis",
    },
  },
}
