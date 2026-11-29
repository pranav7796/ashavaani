import type { BrowserListen } from "./types"

type Recognition = {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  start: () => void
  stop: () => void
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
}

function RecognitionCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null
  const host = window as Window & {
    SpeechRecognition?: new () => Recognition
    webkitSpeechRecognition?: new () => Recognition
  }
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null
}

export function browserSttSupported(): boolean {
  return RecognitionCtor() != null
}

export function listenInBrowser(language: string): BrowserListen {
  const Ctor = RecognitionCtor()
  if (!Ctor) {
    return {
      stop: () => undefined,
      done: Promise.reject(new Error("This browser has no speech recognition. Type the transcript instead.")),
    }
  }
  const recognition = new Ctor()
  recognition.lang = language
  recognition.interimResults = false
  recognition.maxAlternatives = 1
  recognition.continuous = false
  let settled = false
  const done = new Promise<string>((resolve, reject) => {
    recognition.onresult = (event) => {
      settled = true
      resolve(event.results[0]?.[0]?.transcript ?? "")
    }
    recognition.onerror = (event) => {
      settled = true
      reject(new Error(event.error || "Speech recognition failed"))
    }
    recognition.onend = () => {
      if (!settled) reject(new Error("No speech heard. Type the transcript instead."))
    }
  })
  recognition.start()
  return { stop: () => recognition.stop(), done }
}

export function speakInBrowser(text: string, language: string, rate = 1): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = language
  utterance.rate = rate
  const voices = window.speechSynthesis.getVoices()
  const local = voices.find((item) => item.localService && item.lang.toLowerCase().startsWith(language.slice(0, 2)))
  const anyLocal = voices.find((item) => item.localService)
  const chosen = local ?? anyLocal
  if (chosen) utterance.voice = chosen
  window.speechSynthesis.speak(utterance)
}
