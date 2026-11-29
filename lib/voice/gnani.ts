import type { ServerVoiceProvider, SttResult, TtsResult } from "./types"

/**
 * Gnani.ai, server-side only. The key stays in GNANI_API_KEY.
 *
 * Reading of the docs (not called live in this repo; no key in the demo):
 * - STT: POST https://api.vachana.ai/stt/v3
 *   multipart field audio_file, header X-API-Key-ID.
 *   model prisma-v3.0, format transcribe (ITN writes numbers as digits),
 *   language_code a comma list of up to 4 locales such as hi-IN,kn-IN,en-IN.
 *   Success JSON: { success, transcript, detected_language_code }.
 *   https://docs.gnani.ai/api/STT/speech-to-text
 * - TTS: POST https://api.vachana.ai/api/v1/tts/inference
 *   JSON body, header X-API-Key-ID. 200 is raw audio (audio/wav for container wav).
 *   model timbre-v3.0, voice Lakshmi (an example voice in the Timbre v3 table).
 *   https://docs.gnani.ai/api/TTS/tts-inference
 *
 * REST STT accepts clips up to 30 seconds and the formats WAV, MP3, OGG, FLAC, AAC, M4A.
 * The browser records WAV because WebM is not in that list.
 */

const STT_URL = "https://api.vachana.ai/stt/v3"
const TTS_URL = "https://api.vachana.ai/api/v1/tts/inference"

function key(): string | undefined {
  const value = process.env.GNANI_API_KEY?.trim()
  return value || undefined
}

async function errorMessage(response: Response): Promise<string> {
  const text = await response.text().catch(() => "")
  return `Gnani HTTP ${response.status}${text ? `: ${text.slice(0, 280)}` : ""}`
}

async function transcribe(file: File, languageCode: string): Promise<SttResult> {
  if (!key()) return { ok: false, provider: "gnani", message: "Gnani key not set, using browser voice" }
  if (file.size === 0) return { ok: false, provider: "gnani", message: "Empty audio" }
  const body = new FormData()
  body.append("audio_file", file, file.name || "clip.wav")
  body.append("model", "prisma-v3.0")
  body.append("language_code", languageCode || "hi-IN,kn-IN,en-IN")
  body.append("format", "transcribe")
  let response: Response
  try {
    response = await fetch(STT_URL, {
      method: "POST",
      signal: AbortSignal.timeout(20000),
      headers: { "X-API-Key-ID": key()! },
      body,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "request failed"
    return { ok: false, provider: "gnani", message }
  }
  const payload = (await response.json().catch(() => null)) as {
    success?: boolean
    transcript?: string
    detected_language_code?: string
    error?: { message?: string }
    detail?: unknown
  } | null
  if (!response.ok || !payload?.success) {
    const detail = payload?.error?.message || (payload ? JSON.stringify(payload.detail ?? payload).slice(0, 280) : "")
    return { ok: false, provider: "gnani", message: detail || (await errorMessage(response)) }
  }
  return {
    ok: true,
    provider: "gnani",
    transcript: payload.transcript ?? "",
    language: payload.detected_language_code,
  }
}

function ttsLanguage(language: string): string {
  if (language === "kn" || language === "kn-IN") return "kn-IN"
  if (language === "hi" || language === "hi-IN") return "hi-IN"
  return "auto"
}

async function synthesize(text: string, language: string): Promise<TtsResult> {
  if (!key()) return { ok: false, provider: "gnani", message: "Gnani key not set, using browser voice" }
  let response: Response
  try {
    response = await fetch(TTS_URL, {
      method: "POST",
      signal: AbortSignal.timeout(20000),
      headers: {
        "Content-Type": "application/json",
        "X-API-Key-ID": key()!,
      },
      body: JSON.stringify({
        text,
        voice: "Lakshmi",
        model: "timbre-v3.0",
        language: ttsLanguage(language),
        speed: 1,
        audio_config: {
          sample_rate: 24000,
          num_channels: 1,
          sample_width: 2,
          encoding: "linear_pcm",
          container: "wav",
        },
      }),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "request failed"
    return { ok: false, provider: "gnani", message }
  }
  const audio = new Uint8Array(await response.arrayBuffer())
  const contentType = response.headers.get("content-type") || "audio/wav"
  if (!response.ok || contentType.includes("json") || audio[0] === 0x7b) {
    const detail = new TextDecoder().decode(audio).slice(0, 280)
    return { ok: false, provider: "gnani", message: `Gnani HTTP ${response.status}: ${detail}` }
  }
  return { ok: true, provider: "gnani", audio, contentType }
}

export const gnaniProvider: ServerVoiceProvider = {
  id: "gnani",
  transcribe,
  synthesize,
}
