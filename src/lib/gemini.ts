const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite"

function getApiKeys(): string[] {
  return [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
  ].filter((k): k is string => Boolean(k))
}

async function callGeminiWithKey(
  key: string,
  systemPrompt: string,
  userMessage: string,
  temperature: number
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: `${systemPrompt}\n\n${userMessage}` }],
        },
      ],
      generationConfig: {
        temperature,
        topP: 0.95,
        topK: 40,
        maxOutputTokens: 8192,
      },
    }),
  })

  if (response.ok) {
    const data = await response.json()
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!text) throw new Error("Gemini: no se recibió texto en la respuesta")
    return extractJson(text)
  }

  const errorBody = await response.text()
  const shortMsg = errorBody.slice(0, 500)

  if (response.status === 429 || response.status === 503) {
    throw new RateLimitError(shortMsg)
  }

  throw new Error(`Gemini API error (${response.status}): ${shortMsg}`)
}

class RateLimitError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "RateLimitError"
  }
}

export async function callGemini(
  systemPrompt: string,
  userMessage: string,
  temperature = 0.2
): Promise<string> {
  const keys = getApiKeys()
  const maxRetries = 5
  const baseDelay = 2000

  if (keys.length === 0) {
    throw new Error(
      "No hay API keys de Gemini configuradas. Define GEMINI_API_KEY, GEMINI_API_KEY_2 y/o GEMINI_API_KEY_3 en .env.local"
    )
  }

  console.log(`[Gemini DEBUG] Key activa: ${keys[0].substring(0, 12)}... (longitud: ${keys[0].length})`)

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const result = await callGeminiWithKey(keys[0], systemPrompt, userMessage, temperature)
      return result
    } catch (err) {
      if (err instanceof RateLimitError) {
        console.warn(`[Gemini] Key agotada (intento ${attempt + 1}/${maxRetries})`)
        if (attempt < maxRetries - 1) {
          const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000
          console.warn(`[Gemini] Reintentando en ${(delay / 1000).toFixed(1)}s...`)
          await sleep(delay)
        }
        continue
      }
      throw err
    }
  }

  throw new Error(
    `Key de Gemini agotada tras ${maxRetries} intentos.\nVerifica que la key sea válida o genera una nueva.`
  )
}

/* Rotación de keys comentada para pruebas con una sola key
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const errors: string[] = []

    for (let i = 0; i < keys.length; i++) {
      try {
        const result = await callGeminiWithKey(keys[i], systemPrompt, userMessage, temperature)
        if (i > 0) {
          console.warn(`[Gemini] Key ${i + 1} usada (key anterior agotada)`)
        }
        return result
      } catch (err) {
        if (err instanceof RateLimitError) {
          errors.push(`Key ${i + 1}: cuota agotada (intento ${attempt + 1}/${maxRetries})`)
          continue
        }
        throw err
      }
    }

    if (attempt < maxRetries - 1) {
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000
      console.warn(
        `[Gemini] Intento ${attempt + 1}/${maxRetries} falló (${errors.length} keys agotadas). Reintentando en ${(delay / 1000).toFixed(1)}s...`
      )
      await sleep(delay)
    }
  }
*/

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

function extractJson(text: string): string {
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (jsonMatch) {
    return jsonMatch[1].trim()
  }

  const braceMatch = text.match(/{[\s\S]*}/)
  if (braceMatch) {
    return braceMatch[0].trim()
  }

  return text.trim()
}
