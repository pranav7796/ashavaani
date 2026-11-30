/** Longer phrases first. Native-script words become the roman tokens the parser knows. */
const PHRASES: [string, string][] = [
  ["आज किसके घर", " aaj kiske ghar "],
  ["तेज़ बुखार", " tez bukhaar "],
  ["तेज बुखार", " tez bukhaar "],
  // Speech-to-text often writes these joined, with no space.
  ["सिरदर्द", " sir dard "],
  ["सरदर्द", " sir dard "],
  ["धुंधला", " dhundhla "],
  ["धुंधली", " dhundhla "],
  ["धुँधला", " dhundhla "],
  ["प्रेग्नेंट", " pregnant "],
  ["प्रेगनेंट", " pregnant "],
  ["गर्भवती", " garbhavati "],
  ["महीने", " mahine "],
  ["महीना", " mahina "],
  ["बाय", " by "],
  ["पेट में दर्द", " pete dard "],
  ["पेट दर्द", " pete dard "],
  ["सिर दर्द", " sir dard "],
  ["सर दर्द", " sir dard "],
  ["ब्लड प्रेशर", " blood pressure "],
  ["रक्तचाप", " blood pressure "],
  ["बच्चा नहीं हिल", " bachcha nahi hil "],
  ["सही है", " sahi hai "],
  ["ठीक है", " theek hai "],
  ["हो गया", " ho gaya "],
  ["नहीं", " nahi "],
  ["एक सौ पचास", " 150 "],
  ["महीने", " mahine "],
  ["महिने", " mahine "],
  ["महीना", " mahina "],
  ["महिना", " mahina "],
  ["प्रेग्नेंट", " pregnant "],
  ["प्रेगनेंट", " pregnant "],
  ["गर्भवती", " pregnant "],
  ["पचास", " pachas "],
  ["बाय", " by "],
  ["सौ", " sau "],
  ["एक", " ek "],
  ["छह", " chhe "],
  ["बीपी", " bp "],
  ["वजन", " weight "],
  ["किलो", " kilo "],
  ["आयरन", " iron "],
  ["गोलियां", " tablet "],
  ["गोली", " tablet "],
  ["दिया", " di "],
  ["दिये", " di "],
  ["दिए", " di "],
  ["बुखार", " bukhaar "],
  ["खून", " khoon "],
  ["रक्त", " rakta "],
  ["दौरा", " daura "],
  ["मिर्गी", " mirgi "],
  ["हफ्ते", " hafte "],
  ["सप्ताह", " hafte "],
  ["सूजन", " sujan "],
  ["उल्टी", " ulti "],
  ["चक्कर", " chakkar "],
  ["हाँ", " haan "],
  ["हां", " haan "],
  ["कल", " kal "],
  ["ಹೊಟ್ಟೆ ನೋವು", " hottu novu "],
  ["ತಲೆ ನೋವು", " tale novu "],
  ["ರಕ್ತದೊತ್ತಡ", " blood pressure "],
  ["ಬಿಪಿ", " bp "],
  ["ತೂಕ", " weight "],
  ["ಕಿಲೋ", " kilo "],
  ["ಮಾತ್ರೆ", " tablet "],
  ["ಕೊಟ್ಟಿದ್ದೇನೆ", " kottide "],
  ["ಕೊಟ್ಟಿದೆ", " kottide "],
  ["ಜ್ವರ", " jwara "],
  ["ರಕ್ತಸ್ರಾವ", " bleeding "],
  ["ವಾರ", " weeks "],
  ["ಹೌದು", " haudu "],
  ["ಸರಿ ಇದೆ", " sari ide "],
  ["ಸರಿ", " sari "],
  ["ಇಲ್ಲ", " illa "],
  ["ಎಷ್ಟು", " eshtu "],
]

const DEVANAGARI_DIGITS = "०१२३४५६७८९"

function foldDigits(raw: string): string {
  return raw.replace(/[०-९]/g, (digit) => String(DEVANAGARI_DIGITS.indexOf(digit)))
}

export function normalizeSpeech(raw: string): string {
  let text = ` ${foldDigits(raw).trim()} `
  for (const [from, to] of PHRASES) text = text.split(from).join(to)
  text = text.toLowerCase()
  text = text.replace(/(\d)\s*\/\s*(\d)/g, "$1 by $2")
  text = text.replace(/(\d)\.(\d)/g, "$1#$2")
  text = text.replace(/[।,.!;:?\\|()[\]"'’`~]/g, " ")
  text = text.replace(/(\d)#(\d)/g, "$1.$2")
  return text.replace(/\s+/g, " ").trim()
}

export function isConfirmation(raw: string): boolean {
  const text = normalizeSpeech(raw)
  if (/^(haan|han|yes|yeah|haudu|howdu|houdu|sari)( (sahi|theek|thik)( hai)?)?$/.test(text)) return true
  if (/^(sahi|theek|thik|okay|ok|correct|confirmed)( hai)?$/.test(text)) return true
  if (text === "sahi hai" || text === "theek hai" || text === "thik hai" || text === "sari ide" || text === "haan ji") {
    return true
  }
  if (text === "sahi hai save karo" || text === "yes save" || text === "save karo") return true
  return false
}
