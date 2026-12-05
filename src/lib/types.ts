export type QuestionType = 'slider' | 'radio' | 'checkbox' | 'text'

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

export interface ChoiceConfig {
  options: ChoiceOption[]
}

export interface TextConfig {
  placeholder: string
}

export type QuestionConfig = SliderConfig | ChoiceConfig | TextConfig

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

export type AnswerValue = number | string | string[]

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
