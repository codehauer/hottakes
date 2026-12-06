import Anthropic, { CredentialsError } from '@anthropic-ai/sdk'
import { HttpError } from './surveys.server'
import type { ChoiceConfig, QuestionType, SliderConfig, TextConfig } from './types'
import type { Lang } from './i18n'

/** A question the AI read off the whiteboard photo; not saved yet. */
export interface WhiteboardDraft {
  type: QuestionType
  prompt: string
  config: SliderConfig | ChoiceConfig | TextConfig
}

const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const
type MediaType = (typeof MEDIA_TYPES)[number]
/** The API caps images at 5 MB; the client downsizes before uploading. */
const MAX_BASE64_LENGTH = Math.ceil((5 * 1024 * 1024 * 4) / 3)

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['questions'],
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['type', 'prompt', 'options', 'leftLabel', 'midLabel', 'rightLabel', 'placeholder'],
        properties: {
          type: { type: 'string', enum: ['slider', 'radio', 'checkbox', 'text'] },
          prompt: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          leftLabel: { type: 'string' },
          midLabel: { type: 'string' },
          rightLabel: { type: 'string' },
          placeholder: { type: 'string' },
        },
      },
    },
  },
} as const

interface RawQuestion {
  type: QuestionType
  prompt: string
  options: string[]
  leftLabel: string
  midLabel: string
  rightLabel: string
  placeholder: string
}

const SYSTEM = `You transcribe a photo of a whiteboard into questions for "Hot Takes", a party survey app where guests rate controversial opinions and answer questions.

Every question has one of four types:
- slider: a statement or opinion guests rate on a scale. Needs leftLabel, midLabel, rightLabel (e.g. "Totally disagree" / "Meh" / "Totally agree", or the two poles written on the board such as "Cats" / "Both" / "Dogs").
- radio: exactly one answer from a list of options.
- checkbox: any number of answers from a list (the board says "multiple", "pick all", "mehrere", or the options are clearly not exclusive).
- text: an open question answered in free text. placeholder is an optional short hint.

How to read the board:
- Transcribe every question or hot take on the board, in reading order. Skip titles, doodles, crossed-out items and notes that are clearly not questions.
- Keep the wording and language of the board. Fix obvious spelling slips from handwriting; do not rephrase.
- Options listed under a question (bullets, letters, boxes, a vs. b) belong to it. "X or Y?" with two clear alternatives is a radio question with those options, unless the board marks it as a scale.
- A bare statement or opinion without options is a slider. A "why/what/who/how" question without options is text.
- Use the board's own markers for the type when it has any (e.g. "Slider", "Skala", "MC", "Freitext").
- Fields that do not apply to a question's type are an empty string or an empty array. Slider labels must not be empty; when the board gives none, write fitting ones in the board's language.
- If the photo shows no readable questions, return an empty list.`

function parseDataUrl(dataUrl: string): { mediaType: MediaType; data: string } {
  const m = /^data:([a-z/+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl)
  if (!m || !MEDIA_TYPES.includes(m[1] as MediaType)) throw new HttpError(400, 'Unsupported image format')
  if (m[2].length > MAX_BASE64_LENGTH) throw new HttpError(413, 'Image too large')
  return { mediaType: m[1] as MediaType, data: m[2] }
}

function toDraft(q: RawQuestion): WhiteboardDraft | null {
  const prompt = q.prompt.trim()
  if (!prompt) return null
  const options = q.options.map((o) => o.trim()).filter(Boolean)
  if (q.type === 'radio' || q.type === 'checkbox') {
    // A choice question needs two options; without them it is best kept as free text.
    if (options.length < 2) return { type: 'text', prompt, config: { placeholder: '' } }
    return { type: q.type, prompt, config: { options: options.map((label, i) => ({ id: `newwb${i}`, label })) } }
  }
  if (q.type === 'slider') {
    return {
      type: 'slider',
      prompt,
      config: { leftLabel: q.leftLabel.trim(), midLabel: q.midLabel.trim(), rightLabel: q.rightLabel.trim() },
    }
  }
  return { type: 'text', prompt, config: { placeholder: q.placeholder.trim() } }
}

function userText(lang: Lang): string {
  return `Transcribe the questions on this whiteboard. If you have to invent slider labels, write them in ${lang === 'de' ? 'German' : 'English'} unless the board is in another language.`
}

/** Parses the model's JSON answer; tolerant of code fences and missing fields, which small local models produce. */
function parseQuestions(text: string): WhiteboardDraft[] {
  const json = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new HttpError(502, 'whiteboard.failed')
  }
  const list = (parsed as { questions?: unknown })?.questions
  if (!Array.isArray(list)) throw new HttpError(502, 'whiteboard.failed')
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  return list
    .map((q): RawQuestion => {
      const type = ['slider', 'radio', 'checkbox', 'text'].includes(q?.type) ? (q.type as QuestionType) : 'text'
      return {
        type,
        prompt: str(q?.prompt),
        options: Array.isArray(q?.options) ? q.options.map(str) : [],
        leftLabel: str(q?.leftLabel),
        midLabel: str(q?.midLabel),
        rightLabel: str(q?.rightLabel),
        placeholder: str(q?.placeholder),
      }
    })
    .map(toDraft)
    .filter((d): d is WhiteboardDraft => d !== null)
}

/**
 * Which model reads the photo. WHITEBOARD_PROVIDER=anthropic|local picks one explicitly;
 * without it, a set LOCAL_AI_URL means local, otherwise Anthropic.
 */
function provider(): 'anthropic' | 'local' {
  const p = process.env.WHITEBOARD_PROVIDER?.trim().toLowerCase()
  if (p === 'local' || p === 'anthropic') return p
  return process.env.LOCAL_AI_URL ? 'local' : 'anthropic'
}

export async function extractWhiteboardQuestions(imageDataUrl: string, lang: Lang): Promise<WhiteboardDraft[]> {
  const image = parseDataUrl(imageDataUrl)
  return provider() === 'local' ? extractWithLocal(image, lang) : extractWithAnthropic(image, lang)
}

// --- Anthropic (Claude) -------------------------------------------------------

let client: Anthropic | undefined

async function extractWithAnthropic(image: { mediaType: MediaType; data: string }, lang: Lang): Promise<WhiteboardDraft[]> {
  let response: Anthropic.Beta.BetaMessage
  try {
    client ??= new Anthropic()
    response = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: image.mediaType, data: image.data } },
            { type: 'text', text: userText(lang) },
          ],
        },
      ],
    })
  } catch (e) {
    if (e instanceof CredentialsError || e instanceof Anthropic.AuthenticationError)
      throw new HttpError(503, 'whiteboard.noApiKey')
    if (e instanceof Anthropic.RateLimitError) throw new HttpError(429, 'whiteboard.busy')
    if (e instanceof Anthropic.APIError) throw new HttpError(502, 'whiteboard.failed')
    throw e
  }

  if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') {
    throw new HttpError(502, 'whiteboard.failed')
  }
  const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
  return parseQuestions(text)
}

// --- Local model (OpenAI-compatible API: Ollama, LM Studio, llama.cpp, vLLM, …) ---

const LOCAL_DEFAULT_URL = 'http://localhost:11434/v1'
const LOCAL_DEFAULT_MODEL = 'qwen3-vl:4b-instruct'

async function extractWithLocal(image: { mediaType: MediaType; data: string }, lang: Lang): Promise<WhiteboardDraft[]> {
  const baseUrl = (process.env.LOCAL_AI_URL || LOCAL_DEFAULT_URL).replace(/\/+$/, '')
  const model = process.env.LOCAL_AI_MODEL || LOCAL_DEFAULT_MODEL
  const timeoutMs = Number(process.env.LOCAL_AI_TIMEOUT_MS) || 300_000
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (process.env.LOCAL_AI_API_KEY) headers.authorization = `Bearer ${process.env.LOCAL_AI_API_KEY}`

  let res: Response
  try {
    res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 8000,
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'whiteboard_questions', strict: true, schema: SCHEMA },
        },
        messages: [
          { role: 'system', content: `${SYSTEM}\n\nAnswer with JSON only, in the form {"questions": [...]}.` },
          {
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: `data:${image.mediaType};base64,${image.data}` } },
              { type: 'text', text: userText(lang) },
            ],
          },
        ],
      }),
    })
  } catch (e) {
    console.error('[whiteboard] local AI not reachable at', baseUrl, e)
    throw new HttpError(503, 'whiteboard.localUnavailable')
  }

  if (!res.ok) {
    console.error('[whiteboard] local AI answered', res.status, await res.text().catch(() => ''))
    if (res.status === 429) throw new HttpError(429, 'whiteboard.busy')
    if (res.status === 404) throw new HttpError(503, 'whiteboard.localUnavailable')
    throw new HttpError(502, 'whiteboard.failed')
  }

  const body = (await res.json().catch(() => null)) as {
    choices?: { message?: { content?: string | null }; finish_reason?: string }[]
  } | null
  const choice = body?.choices?.[0]
  if (!choice?.message?.content || choice.finish_reason === 'length') throw new HttpError(502, 'whiteboard.failed')
  return parseQuestions(choice.message.content)
}
