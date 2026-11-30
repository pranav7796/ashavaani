import type { UiLang } from "./i18n"
import type { QueryStatus, TriageLevel } from "./triage/types"

type PatientCopy = {
  title: string
  whoAreYou: string
  demoPick: string
  ask: string
  askHint: string
  mic: string
  stop: string
  send: string
  emergency: string
  call108: string
  today: string
  medicines: string
  taken: string
  nextCheckup: string
  nextVaccine: string
  noDate: string
  myQuestions: string
  none: string
  changeUser: string
  ashaMode: string
  waiting: string
  offline: string
  listenAgain: string
  level: Record<TriageLevel, string>
  status: Record<QueryStatus | "ai" | "queued", string>
  meds: { iron: string; calcium: string; tb: string }
  samples: string[]
  disclaimer: string
}

export const PATIENT_STRINGS: Record<UiLang, PatientCopy> = {
  hi: {
    title: "AshaVaani · Mere liye",
    whoAreYou: "App kaun chala raha hai?",
    demoPick: "Demo: ek ghar chunein. Asli app mein login hoga.",
    ask: "Apni takleef ya sawaal boliye",
    askHint: "Jaise: iron ki goli kab lun? ya mujhe bukhaar hai",
    mic: "Bolne ke liye dabayein",
    stop: "Ruko",
    send: "Bhejo",
    emergency: "Khoon behna, daura, tez sir dard, saans ki dikkat? Turant:",
    call108: "108 call karein",
    today: "Aaj",
    medicines: "Aaj ki dawai",
    taken: "Le li",
    nextCheckup: "Agli jaanch",
    nextVaccine: "Agla teeka",
    noDate: "ASHA se puchhein",
    myQuestions: "Mere sawaal",
    none: "Abhi koi sawaal nahi.",
    changeUser: "Ghar badlein",
    ashaMode: "ASHA mode",
    waiting: "Soch rahi hoon...",
    offline: "Network nahi hai. Salah phone par hi di gayi hai. Network aate hi ASHA ko bheja jayega.",
    listenAgain: "Phir se sunao",
    level: { emergency: "Khatra: abhi jaayein", urgent: "Aaj dikhayein", visit: "ASHA is hafte milengi", self_care: "Salah" },
    status: { open: "ASHA ko bataya", seen: "ASHA ne dekha", resolved: "Hal ho gaya", ai: "AshaVaani ne jawab diya", queued: "Network ka intezaar" },
    meds: { iron: "Iron (IFA) goli", calcium: "Calcium goli", tb: "TB ki dawai" },
    samples: ["Iron ki goli kab lun?", "Subah ulti aati hai, kya yeh normal hai?", "Bachche ko kitni baar doodh pilaun?", "Mujhe bukhaar hai aur pet dard hai", "Khoon aa raha hai"],
    disclaimer: "AshaVaani aam salah aur yaad dilane ke liye hai. Yeh doctor nahi hai, ilaaj ya dawai nahi batata. Demo data.",
  },
  kn: {
    title: "AshaVaani · Nanage",
    whoAreYou: "Yaaru app balasuttiddaare?",
    demoPick: "Demo: ondu mane aayke maadi. Nija app nalli login iruttade.",
    ask: "Nimma tondare athava prashne heli",
    askHint: "Udaa: iron maatre yaavaga tagolli? athava nanage jwara ide",
    mic: "Matanaadalu ottiri",
    stop: "Nillisi",
    send: "Kalisi",
    emergency: "Rakta, fits, tumba tale novu, usirina tondare? Takshana:",
    call108: "108 ge call maadi",
    today: "Ivattu",
    medicines: "Ivattina aushadhi",
    taken: "Tagonde",
    nextCheckup: "Mundina tapasane",
    nextVaccine: "Mundina lasike",
    noDate: "ASHA avarannu keli",
    myQuestions: "Nanna prashnegalu",
    none: "Innu prashne illa.",
    changeUser: "Mane badalisi",
    ashaMode: "ASHA mode",
    waiting: "Yochisuttiddene...",
    offline: "Network illa. Salahe phone nalle kodalaagide. Network banda takshana ASHA avarige kalisalaaguttade.",
    listenAgain: "Matte kelisi",
    level: { emergency: "Apaaya: ee kshana hogi", urgent: "Ivattu torisi", visit: "ASHA ee vaara bharuttare", self_care: "Salahe" },
    status: { open: "ASHA ge tilisalaagide", seen: "ASHA nodiddaare", resolved: "Parihaara aaytu", ai: "AshaVaani uttarisitu", queued: "Network kaayuttide" },
    meds: { iron: "Iron (IFA) maatre", calcium: "Calcium maatre", tb: "TB aushadhi" },
    samples: ["Iron maatre yaavaga tagolli?", "Beligge vaanti aagutte, idu saamanyave?", "Maguvige eshtu baari haalu kudisali?", "Nanage jwara mattu hotte novu ide", "Rakta baruttide"],
    disclaimer: "AshaVaani saamaanya salahe mattu nenapisuvikege maatra. Idu doctor alla, chikitse athava aushadhi heLuvudilla. Demo data.",
  },
  en: {
    title: "AshaVaani · For me",
    whoAreYou: "Who is using the app?",
    demoPick: "Demo: pick a household. The real app would have a login.",
    ask: "Tell us how you feel, or ask a question",
    askHint: "For example: when do I take the iron tablet? or I have a fever",
    mic: "Tap to speak",
    stop: "Stop",
    send: "Send",
    emergency: "Bleeding, fits, severe headache, trouble breathing? Right away:",
    call108: "Call 108",
    today: "Today",
    medicines: "Today's medicines",
    taken: "Taken",
    nextCheckup: "Next check-up",
    nextVaccine: "Next vaccine",
    noDate: "Ask your ASHA",
    myQuestions: "My questions",
    none: "No questions yet.",
    changeUser: "Change household",
    ashaMode: "ASHA mode",
    waiting: "Thinking...",
    offline: "No network. The advice came from the phone. Your ASHA will be told when the network is back.",
    listenAgain: "Listen again",
    level: { emergency: "Danger: go now", urgent: "Get seen today", visit: "ASHA will visit this week", self_care: "Advice" },
    status: { open: "ASHA told", seen: "ASHA has seen it", resolved: "Resolved", ai: "Answered by AshaVaani", queued: "Waiting for network" },
    meds: { iron: "Iron (IFA) tablet", calcium: "Calcium tablet", tb: "TB medicine" },
    samples: ["When should I take the iron tablet?", "I vomit in the morning, is this normal?", "How often should I breastfeed?", "I have fever and stomach pain", "I am bleeding"],
    disclaimer: "AshaVaani gives general advice and reminders. It is not a doctor and does not diagnose or prescribe. Demo data.",
  },
}
