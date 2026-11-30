import type { UiLang } from "../i18n"
import type { Household, HouseholdStatus } from "../types"

/**
 * Order matters: the first matching topic wins, so the ASHA request comes last.
 *
 * The only advice AshaVaani gives a patient on its own. The LLM never writes advice;
 * it can only point at one of these topics.
 *
 * DRAFT CONTENT. A medical officer must review every line, and a native speaker the
 * Hindi and Kannada, before real patients use this. General guidance only: no doses
 * beyond "as your ANM told you", no diagnosis, no treatment.
 */
export type Topic = {
  id: string
  /** English label for the ASHA inbox. */
  title: string
  /** Who the topic is for. Empty means everyone. */
  audience: HouseholdStatus[]
  /** Matched against the normalized, lower-case message. */
  match: RegExp
  /** Plain phrases, any script, matched as substrings of the raw or normalized message. */
  keywords?: string[]
  /** Where the advice comes from. */
  source: string
  /** Lowest level this topic can give, for topics that always need the ASHA. */
  minLevel?: "visit"
  /**
   * Non-danger symptoms this topic answers by itself, such as vomiting in early pregnancy.
   * Danger signs are never covered.
   */
  covers?: { symptoms: string[]; when: (household: Household) => boolean }
  reply: Record<UiLang, string>
}

const early = (household: Household) =>
  household.pregnant && household.pregnancy_week != null && household.pregnancy_week <= 16

export const TOPICS: Topic[] = [
  {
    id: "iron",
    source: "Anemia Mukt Bharat, MoHFW. https://anemiamuktbharat.info/",
    keywords: ["iron tablet", "iron tablets", "ifa", "folic", "loha ki goli", "loha goli", "kabbinad tablet", "kabbinad matre", "ಐಎಫ್ಎ", "आयरन"],
    title: "Iron (IFA) tablets",
    audience: ["pregnant", "postnatal"],
    match: /(iron|ifa|lal goli|laal goli|khoon ki goli|anaemia|anemia|kabbina)/,
    reply: {
      hi: "Iron (IFA) ki goli roz ek lein, khana khane ke baad. Chai, coffee ya doodh ke saath nahi, paani ya nimbu paani ke saath lein. Potty kaali aana aam baat hai. Pet mein bahut takleef ya ulti ho to ASHA ko batayein.",
      kn: "Iron (IFA) maatre dinakke ondu, oota aada mele tagolli. Tea, coffee athava haalina jothe beda, neeru athava nimbe neerina jothe tagolli. Malavu kappu aagodu saamanya. Hotte tumba novu athava vaanti aadare ASHA avarige tilisi.",
      en: "Take one iron (IFA) tablet daily, after a meal. Take it with water or lemon water, not with tea, coffee, or milk. Black stools are common. If you have a lot of stomach upset or vomiting, tell your ASHA.",
    },
  },
  {
    id: "calcium",
    source: "Anemia Mukt Bharat and MoHFW antenatal care guidance. https://anemiamuktbharat.info/",
    title: "Calcium tablets",
    audience: ["pregnant", "postnatal"],
    match: /(calcium|kalsiyam|safed goli)/,
    reply: {
      hi: "Calcium ki goli utni lein jitni ANM ne batayi hai. Iron ki goli ke saath ek hi samay par na lein, beech mein kuch ghante ka antar rakhein.",
      kn: "Calcium maatre ANM heliddashtu tagolli. Iron maatre jothe ondE samayadalli beda, naduve kelavu ghante antara irali.",
      en: "Take calcium as your ANM told you. Do not take it at the same time as the iron tablet; keep a few hours between them.",
    },
  },
  {
    id: "nutrition_pregnancy",
    source: "MoHFW maternal nutrition guidance. https://www.mohfw.gov.in/",
    keywords: ["pregnancy food", "what to eat", "kya khaye", "garbh mein khana", "poshaka aahara", "enu tinnuvudu", "nutrition in pregnancy", "ಆಹಾರ"],
    title: "Food in pregnancy",
    audience: ["pregnant"],
    match: /(kya khaun|kya khana|khana kya|diet|food|nutrition|what (should i|to) eat|khaana|ahaara|enu tinnabeku|oota)/,
    reply: {
      hi: "Roz ek baar zyada khana khayein. Dal, hari patte wali sabzi, doodh ya dahi, mausam ke phal, aur agar khaati hain to anda. Din bhar paani piyein aur aaram karein. Sharab aur tambaku bilkul nahi.",
      kn: "Dinakke ondu hechchu oota maadi. Bele, soppu tarakaari, haalu athava mosaru, hannu, mattu tinnuvavaraadare motte. Dinavidi neeru kudiyiri mattu vishraanti tagolli. Madya mattu tambaaku beda.",
      en: "Eat one extra meal a day: dal, green leafy vegetables, milk or curd, seasonal fruit, and eggs if you eat them. Drink water through the day and rest. No alcohol or tobacco.",
    },
  },
  {
    id: "nausea_early",
    source: "WHO recommendations on antenatal care. https://www.who.int/publications/i/item/9789241549912",
    title: "Nausea in early pregnancy",
    audience: ["pregnant"],
    match: /(ulti|ji machla|jee machla|vomit|nausea|morning sickness|vaanti|vakarike)/,
    covers: { symptoms: ["vomiting"], when: early },
    reply: {
      hi: "Pehle teen mahine mein ji machlana aur halki ulti aam hai. Thoda-thoda, baar-baar khayein. Subah uthte hi sukha khana jaise roti ya biscuit lein. Paani pite rahein. Agar kuch bhi pet mein na tike, peshab kam ho, ya chakkar aaye to ASHA ko turant batayein.",
      kn: "Modala mooru tingalalli vakarike mattu swalpa vaanti saamanya. Swalpa swalpa, aagaaga tinni. Beligge eddaga roti athava biscuit tinni. Neeru kudiyuttiri. Enu hotteyalli nillade iddare, mootra kadime aadare, athava tale suttidare takshana ASHA avarige tilisi.",
      en: "Nausea and mild vomiting are common in the first three months. Eat small amounts often. Eat something dry, like roti or a biscuit, when you wake up. Keep drinking water. If nothing stays down, you pass little urine, or you feel dizzy, tell your ASHA at once.",
    },
  },
  {
    id: "discomforts",
    source: "WHO recommendations on antenatal care. https://www.who.int/publications/i/item/9789241549912",
    title: "Common pregnancy discomforts",
    audience: ["pregnant"],
    match: /(kamar dard|kamar mein dard|back pain|pair mein (ainthan|khinchav|cramp)|cramp|acidity|seene mein jalan|heartburn|kabz|qabz|constipation|baar baar peshab|sonta novu|bennu novu|malabaddhate)/,
    reply: {
      hi: "Pregnancy mein halka kamar dard, pair mein ainthan, acidity aur kabz aam hain. Aaram karein, thoda-thoda khayein, paani aur hari sabzi zyada lein, aur khana khate hi na letein. Dard tez ho, lagaatar ho, ya khoon aaye to ASHA ko turant batayein.",
      kn: "Garbhadalli swalpa bennu novu, kaalu sedetha, acidity mattu malabaddhate saamanya. Vishraanti tagolli, swalpa swalpa tinni, neeru mattu soppu hechchu tagolli, oota aada takshana malagabedi. Novu jaasti aadare, nillade iddare, athava rakta bandare takshana ASHA avarige tilisi.",
      en: "Mild back pain, leg cramps, acidity, and constipation are common in pregnancy. Rest, eat small meals, have more water and green vegetables, and do not lie down right after eating. If pain is severe or constant, or there is any bleeding, tell your ASHA at once.",
    },
  },
  {
    id: "pregnancy_normal",
    source: "WHO recommendations on antenatal care. https://www.who.int/publications/i/item/9789241549912",
    keywords: ["is this normal", "is it normal", "normal hai", "kya yeh normal", "kya ye normal", "normal ide", "idu normal", "morning sickness", "common in pregnancy"],
    title: "Is this normal? (pregnancy)",
    audience: ["pregnant"],
    minLevel: "visit",
    match: /(normal hai|is (this|it) normal|normal ide|idu normal|aam baat)/,
    reply: {
      hi: "हल्की मतली, सीने में जलन, या थकान गर्भावस्था में हो सकती है। तेज सिरदर्द और धुंधला दिखना, चेहरे या हाथ की सूजन, खून, दौरे, या बच्चे की हलचल न होना चेकलिस्ट पर है। आशा को बताएँ या पीएचसी जाएँ।",
      kn: "ಸಣ್ಣ ವಾಕರಿಕೆ, ಎದೆ ಉರಿ, ಅಥವಾ ಆಯಾಸ ಗರ್ಭದಲ್ಲಿ ಆಗಬಹುದು. ತೀವ್ರ ತಲೆನೋವು ಮತ್ತು ಮಂಜು, ಮುಖ ಅಥವಾ ಕೈ ಊತ, ರಕ್ತ, ಗಾಳಿ, ಅಥವಾ ಮಗು ಚಲಿಸದಿರುವುದು ಚೆಕ್‌ಲಿಸ್ಟ್‌ನಲ್ಲಿದೆ. ಆಶಾಗೆ ಹೇಳಿ ಅಥವಾ ಪಿಎಚ್‌ಸಿಗೆ ಹೋಗಿ.",
      en: "Mild nausea, heartburn, or tiredness can happen in pregnancy. Severe headache with blurred vision, face or hand swelling, bleeding, fits, or no baby movement are on the danger-sign checklist. Tell your ASHA or go to the PHC.",
    },
  },
  {
    id: "anc_checkup",
    source: "NHM antenatal care. https://nhm.gov.in/",
    keywords: ["anc visit", "next checkup", "next check up", "agla checkup", "jaanch kab", "garbh jaanch", "mch card", "pariksha yavaga"],
    title: "ANC check-ups",
    audience: ["pregnant"],
    match: /(checkup|check up|jaanch|janch|\banc\b|agla visit|next visit|pariksha|tapasane)/,
    reply: {
      hi: "Pregnancy mein har jaanch zaroori hai: BP, wazan, khoon aur peshab ki jaanch. Agli jaanch ki date upar dikh rahi hai. Date yaad na rahe to ASHA se puchhein.",
      kn: "Garbhadalli prati tapasane mukhya: BP, tooka, raktha mattu mootra pariksha. Mundina tapasane dinaanka mele kaanisuttide. Nenapu illadiddare ASHA avarannu keli.",
      en: "Every pregnancy check-up matters: BP, weight, blood and urine tests. Your next check-up date is shown above. Ask your ASHA if you are unsure.",
    },
  },
  {
    id: "breastfeeding",
    source: "WHO breastfeeding and newborn care. https://www.who.int/health-topics/breastfeeding",
    keywords: ["breastfeeding", "breast milk", "stanpan", "skin to skin", "doodh pilana", "edahalu", "newborn warmth", "ಎದೆಹಾಲು"],
    title: "Breastfeeding",
    audience: ["postnatal", "child"],
    match: /(doodh pila|doodh .{0,20}pila|stanpan|breastfeed|breast feed|feeding|maa ka doodh|ghutti|shahad|honey|edehaalu|haalu kudisu)/,
    reply: {
      hi: "Pehle chhe mahine sirf maa ka doodh pilayein: paani, shahad, ghutti ya bahar ka doodh nahi. Din-raat mein 8 se 12 baar, dono taraf se pilayein. Bachcha doodh na piye to yeh khatre ka lakshan hai, turant ASHA ko batayein.",
      kn: "Modala aaru tingalu kevala edehaalu maatra: neeru, jenu, ghutti athava horagina haalu beda. Hagalu-raatri 8 rinda 12 baari, eraDu kaDeyinda kudisi. Magu haalu kudiyadiddare adu apaayada lakshana, takshana ASHA avarige tilisi.",
      en: "For the first six months give only breast milk: no water, honey, ghutti, or other milk. Feed 8 to 12 times a day and night, from both sides. If the baby stops feeding, that is a danger sign: tell your ASHA at once.",
    },
  },
  {
    id: "newborn_care",
    source: "WHO breastfeeding and newborn care. https://www.who.int/health-topics/breastfeeding",
    keywords: ["breastfeeding", "breast milk", "stanpan", "skin to skin", "doodh pilana", "edahalu", "newborn warmth", "ಎದೆಹಾಲು"],
    title: "Newborn care",
    audience: ["postnatal", "child"],
    match: /(naal|nabhi|cord|nahla|nahana|bath|garam rakh|warm|newborn care|baby care|hokkulu|snaana)/,
    reply: {
      hi: "Bachche ko garam rakhein, maa ki chhaati se lagakar. Naal ko sukha aur saaf rakhein, us par kuch na lagayein. Bachche ko chhoone se pehle haath dhoyein. Bukhaar, doodh na peena, tez saans, ya naal laal hokar mawaad aaye to turant ASHA ko batayein.",
      kn: "Maguvannu bechchagiDi, taayiya edege taagisi. Hokkulu oNagi mattu shuddhavaagi irali, adara mele enu haakabedi. Maguvannu muttuva munna kai toLeyiri. Jwara, haalu kudiyade iruvudu, vegavaada usiru, athava hokkulu kempaagi keevu bandare takshana ASHA avarige tilisi.",
      en: "Keep the baby warm, skin to skin with the mother. Keep the cord stump dry and clean, and put nothing on it. Wash your hands before touching the baby. If the baby has fever, stops feeding, breathes fast, or the cord turns red with pus, tell your ASHA at once.",
    },
  },
  {
    id: "postnatal_mother",
    source: "WHO recommendations on maternal and newborn care for a positive postnatal experience. https://www.who.int/publications/i/item/9789240045989",
    keywords: ["postnatal", "after delivery", "prasav ke baad", "delivery ke baad", "janam ke baad", "herige", "sutaka", "ಹೆರಿಗೆ"],
    title: "Mother's care after delivery",
    audience: ["postnatal"],
    match: /(delivery ke baad|prasav ke baad|after delivery|after birth|postnatal|aaram|\brest\b|heriGeya nantara|baaNanthi)/,
    reply: {
      hi: "Delivery ke baad aaram karein, roz ek baar zyada khana khayein, aur iron ki goli chhe mahine tak lete rahein. Tez khoon behna, bukhaar, badboo wala paani, ya stan mein laali aur dard ho to turant ASHA ko batayein.",
      kn: "HeriGeya nantara vishraanti tagolli, dinakke ondu hechchu oota maadi, mattu iron maatre aaru tingalu tagolli. Jaasti rakta, jwara, durvaasane iruva neeru, athava edeyalli kempu mattu novu iddare takshana ASHA avarige tilisi.",
      en: "After delivery, rest, eat one extra meal a day, and keep taking iron tablets for six months. If you have heavy bleeding, fever, foul-smelling discharge, or a red, painful breast, tell your ASHA at once.",
    },
  },
  {
    id: "vaccines",
    source: "Universal Immunization Programme, NHM. https://nhm.gov.in/",
    keywords: ["immunisation", "immunization", "vaccine", "teeka", "tika", "polio", "lasika", "lasheekarana", "टीका", "ಲಸಿಕೆ"],
    title: "Child vaccines",
    audience: ["child", "postnatal"],
    match: /(teeka|tika|vaccine|vaccination|injection|bcg|opv|polio|penta|rota|measles|\bmr\b|lasike)/,
    reply: {
      hi: "Bachche ke saare teeke samay par lagwayein. Agle teeke ki date upar dikh rahi hai, ya ASHA se puchhein. Mother-child card saath le jaayein.",
      kn: "Maguvina ella lasike samayakke haakisi. Mundina lasike dinaanka mele kaanisuttide, athava ASHA avarannu keli. Taayi-magu card jothege tegedukoLLi.",
      en: "Get every vaccine for your child on time. The next vaccine date is shown above, or ask your ASHA. Take the mother-child card with you.",
    },
  },
  {
    id: "tb_dose",
    source: "National TB Elimination Programme. https://tbcindia.gov.in/",
    keywords: ["tb dose", "tb doses", "tb tablet", "tb ki dawai", "dots", "tuberculosis", "kshaya", "tb ausadha", "टीबी", "ಕ್ಷಯ"],
    title: "TB medicine",
    audience: ["tb"],
    match: /(\btb\b|dawai|dawa|goli|dose|dots|tablet|medicine|aushadhi|maatre)/,
    reply: {
      hi: "TB ki dawai roz lein, ek bhi din na chhodein, aur poora course karein. Achha lagne par bhi band na karein. Peshab ka rang laal-naarangi hona aam hai. Aankh ya chamdi peeli ho, ulti ho, ya chakte nikle to turant ASHA ko batayein.",
      kn: "TB aushadhi pratidina tagolli, ondu dinavoo bidabedi, poorna course maadi. Chennaagi anisidaru nillisabedi. Mootra kempu-kittale banna aagodu saamanya. KaNNu athava charma haladi aadare, vaanti aadare, athava gulle bandare takshana ASHA avarige tilisi.",
      en: "Take your TB medicine every day without missing a day, and finish the full course. Do not stop when you feel better. Red-orange urine is common. If your eyes or skin turn yellow, you vomit, or a rash appears, tell your ASHA at once.",
    },
  },
  {
    id: "med_reminder",
    source: "NHM ASHA training. https://nhm.gov.in/",
    keywords: ["medicine reminder", "dawai yaad", "goli yaad", "aushadhi yaad", "maddu reminder", "forget my medicine", "yaad dilao", "ಔಷಧ ನೆನಪು"],
    title: "Remembering medicines",
    audience: [],
    match: /(dawai yaad|goli yaad|bhool jaati|bhool jata|forget (my )?(medicine|tablet)|remember (my )?(medicine|tablet)|marethu)/,
    reply: {
      hi: "दवा सुबह नज़र आने वाली जगह रखें। नाम एक बार अपनी आशा के साथ बोलें। इस कार्ड से दवा शुरू, बंद, या बदलें नहीं।",
      kn: "ಔಷಧವನ್ನು ಬೆಳಿಗ್ಗೆ ಕಣ್ಣಿಗೆ ಬೀಳುವ ಜಾಗದಲ್ಲಿ ಇಡಿ. ಹೆಸರನ್ನು ಒಮ್ಮೆ ನಿಮ್ಮ ಆಶಾ ಜೊತೆ ಹೇಳಿ. ಈ ಕಾರ್ಡಿನಿಂದ ಔಷಧ ಶುರು, ನಿಲ್ಲಿಸುವುದು, ಅಥವಾ ಬದಲಾವಣೆ ಮಾಡಬೇಡಿ.",
      en: "Keep the medicine where you will see it in the morning. Say the name once with your ASHA. Do not start, stop, or change a medicine from this card.",
    },
  },
  {
    id: "asha_request",
    source: "NHM ASHA programme. https://nhm.gov.in/",
    title: "Asked for the ASHA",
    audience: [],
    minLevel: "visit",
    match: /(\basha\b.*\b(bulao|bula do|aa jao|aao|milna|visit|come|banni|baro)\b|didi ko bula|call (my )?asha|ghar (aao|aa jao))/,
    reply: {
      hi: "Aapki ASHA ko bata diya gaya hai. Woh is hafte aapse milengi.",
      kn: "Nimma ASHA avarige tilisalaagide. Avaru ee vaara nimmannu bhetiyaaguttare.",
      en: "Your ASHA has been told. She will visit you this week.",
    },
  },
]

/** Bump when any reply or rule in this file changes, so reviewed versions can be named. */
export const CONTENT_VERSION = "2026-11-30.2"

export const CONTENT_NOTE = "Draft content for review, not medical advice"

export function topicById(id: string | null | undefined): Topic | undefined {
  return TOPICS.find((topic) => topic.id === id)
}

export function topicFits(topic: Topic, household: Household): boolean {
  return topic.audience.length === 0 || topic.audience.includes(household.status)
}

function hits(topic: Topic, normalized: string, raw: string): boolean {
  if (topic.match.test(normalized)) return true
  return (topic.keywords ?? []).some((word) => {
    const needle = word.toLowerCase()
    return normalized.includes(needle) || raw.includes(needle)
  })
}

/** First topic whose words appear and whose audience fits this household. */
export function matchTopic(normalized: string, household: Household, raw = normalized): Topic | null {
  const lowerRaw = raw.toLowerCase()
  return TOPICS.find((topic) => topicFits(topic, household) && hits(topic, normalized, lowerRaw)) ?? null
}
