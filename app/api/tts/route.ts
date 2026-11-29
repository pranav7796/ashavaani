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
  const body = (await request.json().catch(() => null)) as { text?: unknown; language?: unknown } | null
  const text = typeof body?.text === "string" ? body.text.trim() : ""
  const language = typeof body?.language === "string" ? body.language : "auto"
  if (!text) return Response.json({ ok: false, provider: "gnani", message: "Missing text" }, { status: 400 })
  const result = await gnaniProvider.synthesize(text, language)
  if (!result.ok) return Response.json(result, { status: 502 })
  return new Response(Buffer.from(result.audio), {
    headers: {
      "Content-Type": result.contentType,
      "Cache-Control": "no-store",
    },
  })
}
