import {
  SLIDER_MAX,
  VIBES,
  VIBE_WEIGHT_MAX,
  isGridPoint,
  type AnswerValue,
  type ChoiceConfig,
  type GridConfig,
  type Question,
  type SliderConfig,
  type Vibe,
  type VibeScores,
} from './types'

/**
 * The "holy trinity" (atzig / fotzig / mausig, see https://atzigfotzigmausig.de/).
 *
 * A guest's vibe is computed from their answers to the host's own questions. The host
 * assigns vibe points (0–5 per vibe) to:
 *  - every option of a single/multiple choice question (picked options add their points),
 *  - both ends of a slider (the answer gets a linear blend of the two ends),
 *  - both ends of each axis of a 2D grid (each axis is blended like a slider; the two add up).
 * Free-text answers can't be scored and never contribute.
 */

export const VIBE_EMOJI: Record<Vibe, string> = {
  atzig: '🚬',
  fotzig: '😈',
  mausig: '🐭',
}

export function emptyScores(): VibeScores {
  return { atzig: 0, fotzig: 0, mausig: 0 }
}

export function totalOf(s: VibeScores): number {
  return s.atzig + s.fotzig + s.mausig
}

function add(into: VibeScores, w: VibeScores | undefined, factor = 1) {
  if (!w) return
  for (const v of VIBES) into[v] += (w[v] ?? 0) * factor
}

/** Clamp untrusted weights to integers 0..VIBE_WEIGHT_MAX; undefined if all zero. */
export function sanitizeWeights(raw: unknown): VibeScores | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const out = emptyScores()
  for (const v of VIBES) {
    const n = Number((raw as Record<string, unknown>)[v])
    out[v] = Number.isFinite(n) ? Math.round(Math.min(VIBE_WEIGHT_MAX, Math.max(0, n))) : 0
  }
  return totalOf(out) > 0 ? out : undefined
}

/** Does this question contribute to the vibe at all? */
export function questionHasVibes(q: Question): boolean {
  if (q.type === 'slider') {
    const c = q.config as SliderConfig
    return !!(c.vibesLeft || c.vibesRight)
  }
  if (q.type === 'grid') {
    const c = q.config as GridConfig
    return !!(c.vibesLeft || c.vibesRight || c.vibesBottom || c.vibesTop)
  }
  if (q.type === 'radio' || q.type === 'checkbox') return (q.config as ChoiceConfig).options.some((o) => o.vibes)
  return false
}

/** Vibe points one answer contributes; null if it contributes nothing. */
export function answerContribution(q: Question, value: AnswerValue | undefined): VibeScores | null {
  if (value === undefined) return null
  const out = emptyScores()
  if (q.type === 'slider' && typeof value === 'number') {
    const c = q.config as SliderConfig
    const p = value / SLIDER_MAX
    add(out, c.vibesLeft, 1 - p)
    add(out, c.vibesRight, p)
  } else if (q.type === 'grid' && isGridPoint(value)) {
    const c = q.config as GridConfig
    const px = value.x / SLIDER_MAX
    const py = value.y / SLIDER_MAX
    add(out, c.vibesLeft, 1 - px)
    add(out, c.vibesRight, px)
    add(out, c.vibesBottom, 1 - py)
    add(out, c.vibesTop, py)
  } else if (q.type === 'radio' || q.type === 'checkbox') {
    const picked = new Set(Array.isArray(value) ? value : [value])
    for (const o of (q.config as ChoiceConfig).options) if (picked.has(o.id)) add(out, o.vibes)
  }
  for (const v of VIBES) out[v] = Math.round(out[v] * 10) / 10
  return totalOf(out) > 0 ? out : null
}

export function scoreResponse(questions: Question[], answers: Record<number, AnswerValue>) {
  const scores = emptyScores()
  const contributions: Record<number, VibeScores> = {}
  for (const q of questions) {
    const c = answerContribution(q, answers[q.id])
    if (c) {
      contributions[q.id] = c
      add(scores, c)
    }
  }
  for (const v of VIBES) scores[v] = Math.round(scores[v] * 10) / 10
  return { scores, contributions, vibe: dominantVibe(scores) }
}

/** Winning vibe; ties are broken in the fixed order atzig > fotzig > mausig. */
export function dominantVibe(scores: VibeScores): Vibe | null {
  if (totalOf(scores) <= 0) return null
  return VIBES.reduce<Vibe>((best, v) => (scores[v] > scores[best] ? v : best), 'atzig')
}
