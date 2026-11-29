export type SttResult =
  | { ok: true; provider: "gnani"; transcript: string; language?: string }
  | { ok: false; provider: "gnani"; message: string }

export type TtsResult =
  | { ok: true; provider: "gnani"; audio: Uint8Array; contentType: string }
  | { ok: false; provider: "gnani"; message: string }

/** Server voice provider. A later Sarvam file can implement this same shape. */
export interface ServerVoiceProvider {
  id: string
  transcribe(file: File, languageCode: string): Promise<SttResult>
  synthesize(text: string, language: string): Promise<TtsResult>
}

export type BrowserListen = {
  stop: () => void
  done: Promise<string>
}
