import { gnaniProvider } from "@/lib/voice/gnani"

export const runtime = "nodejs"

export async function POST(request: Request) {
  if (!process.env.GNANI_API_KEY?.trim()) {
    return Response.json({
      ok: false,
      fallback: "browser",
      message: "Gnani key not set, using browser voice",
    })
  }
  const form = await request.formData()
  const audio = form.get("audio")
  if (!(audio instanceof File)) {
    return Response.json({ ok: false, provider: "gnani", message: "Missing audio file" }, { status: 400 })
  }
  const language = typeof form.get("language") === "string" ? String(form.get("language")) : "hi-IN,kn-IN,en-IN"
  const result = await gnaniProvider.transcribe(audio, language)
  return Response.json(result, { status: result.ok ? 200 : 502 })
}
