import type { UiLang } from "./i18n"
import type { QueryStatus, TriageLevel } from "./triage/types"

export type TileId = "iron" | "food" | "nausea" | "checkup" | "breastfeed" | "babycare" | "mother" | "vaccine" | "tb" | "reminder" | "asha"

type PatientCopy = {
  hello: (name: string) => string
  helloSub: string
  tapToSpeak: string
  listening: string
  typeInstead: string
  orTap: string
  picker: string
  tiles: Record<TileId, { label: string; ask: string }>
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
    hello: (name) => `Namaste, ${name}`,
    helloSub: "Apni takleef ya sawaal boliye.",
    tapToSpeak: "Dabaiye aur boliye",
    listening: "Sun rahi hoon... boliye",
    typeInstead: "Likh kar poochhein",
    orTap: "Ya tasveer dabaiye",
    picker: "Aap kaun hain?",
    tiles: {
      iron: { label: "Iron goli", ask: "Iron ki goli kab lun?" },
      food: { label: "Kya khaun", ask: "Pregnancy mein kya khaun?" },
      nausea: { label: "Ulti, ji machlana", ask: "Ulti aati hai, kya yeh normal hai?" },
      checkup: { label: "Agli jaanch", ask: "Agli jaanch kab hai?" },
      breastfeed: { label: "Doodh pilana", ask: "Bachche ko doodh kaise pilaun?" },
      babycare: { label: "Bachche ki dekhbhal", ask: "Naal ki dekhbhal kaise karun?" },
      mother: { label: "Delivery ke baad", ask: "Delivery ke baad kya dhyan rakhun?" },
      vaccine: { label: "Teeka", ask: "Agla teeka kab hai?" },
      tb: { label: "TB dawai", ask: "TB ki dawai kaise lun?" },
      reminder: { label: "Dawai yaad", ask: "Dawai yaad kaise rakhun?" },
      asha: { label: "ASHA ko bulao", ask: "ASHA didi ko bulao" },
    },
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
    hello: (name) => `Namaskara, ${name}`,
    helloSub: "Nimma tondare athava prashne heli.",
    tapToSpeak: "Otti, maataadi",
    listening: "Keluttiddene... maataadi",
    typeInstead: "Bareyiri",
    orTap: "Athava chitra otti",
    picker: "Neevu yaaru?",
    tiles: {
      iron: { label: "Iron maatre", ask: "Iron maatre yaavaga tagolli?" },
      food: { label: "Enu tinnabeku", ask: "Garbhadalli enu tinnabeku?" },
      nausea: { label: "Vaanti, vakarike", ask: "Vaanti aagutte, idu normal ide?" },
      checkup: { label: "Mundina tapasane", ask: "Mundina tapasane yaavaga?" },
      breastfeed: { label: "Edehaalu", ask: "Maguvige edehaalu hege kudisali?" },
      babycare: { label: "Magu aaraike", ask: "Hokkulu hege nodikollali?" },
      mother: { label: "Herigeya nantara", ask: "Herigeya nantara enu maadabeku?" },
      vaccine: { label: "Lasike", ask: "Mundina lasike yaavaga?" },
      tb: { label: "TB aushadhi", ask: "TB aushadhi hege tagolli?" },
      reminder: { label: "Aushadhi nenapu", ask: "Maddu marethu hoguttade" },
      asha: { label: "ASHA avarannu kareyiri", ask: "ASHA akka banni" },
    },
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
    hello: (name) => `Hello, ${name}`,
    helloSub: "Tell us how you feel, or ask a question.",
    tapToSpeak: "Press and speak",
    listening: "Listening... speak now",
    typeInstead: "Type instead",
    orTap: "Or tap a picture",
    picker: "Who are you?",
    tiles: {
      iron: { label: "Iron tablet", ask: "When should I take the iron tablet?" },
      food: { label: "What to eat", ask: "What should I eat in pregnancy?" },
      nausea: { label: "Vomiting", ask: "I vomit in the morning, is this normal?" },
      checkup: { label: "Next check-up", ask: "When is my next checkup?" },
      breastfeed: { label: "Breastfeeding", ask: "How do I breastfeed my baby?" },
      babycare: { label: "Baby care", ask: "How do I care for the cord?" },
      mother: { label: "After delivery", ask: "What care do I need after delivery?" },
      vaccine: { label: "Vaccines", ask: "When is the next vaccine?" },
      tb: { label: "TB medicine", ask: "How do I take TB medicine?" },
      reminder: { label: "Remember medicine", ask: "How do I remember my medicine?" },
      asha: { label: "Call my ASHA", ask: "Call my ASHA" },
    },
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
