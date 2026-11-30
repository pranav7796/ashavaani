/** One OpenAI-compatible chat call, shared by card extraction and patient triage. Server-side only. */

export type LlmEndpoint = { url: string; model: string; key: string; anthropic: boolean }

export function llmEndpoint(): LlmEndpoint | null {
  const key = process.env.LLM_API_KEY?.trim()
  if (!key) return null
  const base = (process.env.LLM_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/$/, "")
  const model = process.env.LLM_MODEL?.trim() || "gpt-4o-mini"
  const url = `${base}/chat/completions`
  return { url, model, key, anthropic: new URL(url).hostname.endsWith("anthropic.com") }
}

export function llmConfigured(): boolean {
  return llmEndpoint() != null
}

/** Sends a system and a user message and returns the parsed JSON reply. Throws on any failure. */
export async function chatJson(system: string, user: string, timeoutMs = 20000): Promise<unknown> {
  const target = llmEndpoint()
  if (!target) throw new Error("LLM_API_KEY not set")
  // Anthropic's OpenAI-compatible endpoint rejects temperature on current Claude
  // models and only accepts json_schema for response_format, so send neither.
  // The system prompt asks for JSON and the code fences are stripped below.
  const tuning = target.anthropic ? {} : { temperature: 0, response_format: { type: "json_object" } }
  const response = await fetch(target.url, {
    method: "POST",
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      Authorization: `Bearer ${target.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: target.model,
      ...tuning,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  })
  if (!response.ok) throw new Error(`LLM HTTP ${response.status}`)
  const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] }
  const content = payload.choices?.[0]?.message?.content
  if (!content) throw new Error("LLM returned an empty message")
  return JSON.parse(content.trim().replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/\s*```$/, ""))
}
