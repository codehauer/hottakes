export type QuestionType = 'slider' | 'grid' | 'radio' | 'checkbox' | 'text'

export const QUESTION_TYPES: QuestionType[] = ['slider', 'grid', 'radio', 'checkbox', 'text']

export interface ChoiceOption {
  id: string
  label: string
  /** Points this option adds to each vibe when picked (0–5 each). */
  vibes?: VibeScores
}

export interface SliderConfig {
  leftLabel: string
  midLabel: string
  rightLabel: string
  /** Vibe points at the far left / far right end; positions in between are blended linearly. */
  vibesLeft?: VibeScores
  vibesRight?: VibeScores
}

/** Two-dimensional scale: guests drag a point on an x/y plane. */
export interface GridConfig {
  xLeftLabel: string
  xRightLabel: string
  yBottomLabel: string
  yTopLabel: string
  /** Vibe points at each end of both axes; each axis blends its two ends linearly. */
  vibesLeft?: VibeScores
  vibesRight?: VibeScores
  vibesBottom?: VibeScores
  vibesTop?: VibeScores
}

export interface ChoiceConfig {
  options: ChoiceOption[]
}

export interface TextConfig {
  placeholder: string
}

export type QuestionConfig = SliderConfig | GridConfig | ChoiceConfig | TextConfig

export interface Question {
  id: number
  type: QuestionType
  prompt: string
  config: QuestionConfig
  position: number
}

/** Slider answers live on a fixed 0–100 scale; 50 is the neutral middle. */
export const SLIDER_MIN = 0
export const SLIDER_MAX = 100
export const SLIDER_MID = 50

/** A grid answer; both axes use the slider's 0–100 scale, y = 100 is the top. */
export interface GridPoint {
  x: number
  y: number
}

export type AnswerValue = number | string | string[] | GridPoint

export function isGridPoint(v: unknown): v is GridPoint {
  return (
    typeof v === 'object' &&
    v !== null &&
    !Array.isArray(v) &&
    Number.isFinite((v as GridPoint).x) &&
    Number.isFinite((v as GridPoint).y)
  )
}

export interface PublicSurvey {
  slug: string
  title: string
  description: string
  allowMultiple: boolean
  trinityEnabled: boolean
  isOpen: boolean
  questions: Question[]
}

export interface AdminSurvey extends PublicSurvey {
  adminKey: string
  responseCount: number
}

export type Vibe = 'atzig' | 'fotzig' | 'mausig'
export const VIBE_WEIGHT_MAX = 5
export const VIBES: Vibe[] = ['atzig', 'fotzig', 'mausig']
export type VibeScores = Record<Vibe, number>

export interface QuestionResult {
  question: Question
  answered: number
  /** slider */
  average?: number
  histogram?: number[]
  /** grid: mean position and the individual answers (most recent last) */
  averagePoint?: GridPoint
  points?: GridPoint[]
  /** radio / checkbox: option id -> count */
  counts?: Record<string, number>
  /** text */
  texts?: string[]
}

export interface SurveyResults {
  survey: PublicSurvey
  responseCount: number
  questions: QuestionResult[]
  vibes: VibeScores
}

export interface IndividualResult {
  shareId: string
  name: string
  createdAt: string
  vibe: Vibe | null
  vibeScores: VibeScores | null
  answers: Record<number, AnswerValue>
  /** Vibe points each answered question contributed (only questions that contributed). */
  contributions: Record<number, VibeScores>
  results: SurveyResults
}

export function isChoiceConfig(c: QuestionConfig): c is ChoiceConfig {
  return Array.isArray((c as ChoiceConfig).options)
}
