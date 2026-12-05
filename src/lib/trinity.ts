import type { Vibe, VibeScores } from './types'
import type { Lang } from './i18n'

/**
 * The "holy trinity" vibe check (atzig / fotzig / mausig), inspired by
 * https://atzigfotzigmausig.de/. Questions are our own; every option maps to one vibe.
 */
export interface VibeQuestion {
  id: string
  prompt: Record<Lang, string>
  options: { vibe: Vibe; label: Record<Lang, string> }[]
}

export const VIBE_QUESTIONS: VibeQuestion[] = [
  {
    id: 'outfit',
    prompt: { de: 'Dein Party-Outfit heute?', en: 'Your party outfit tonight?' },
    options: [
      { vibe: 'atzig', label: { de: 'Baggy Jeans, Cap, ausgelatschte Sneaker', en: 'Baggy jeans, cap, beaten-up sneakers' } },
      { vibe: 'fotzig', label: { de: 'Glitzer, eng, zu viel – genau richtig', en: 'Glitter, tight, too much – just right' } },
      { vibe: 'mausig', label: { de: 'Strickpulli, Loafer, Schleifchen', en: 'Knit jumper, loafers, a little bow' } },
    ],
  },
  {
    id: 'arrival',
    prompt: { de: 'Wann kommst du zur Party?', en: 'When do you arrive at a party?' },
    options: [
      { vibe: 'atzig', label: { de: 'Irgendwann, mit drei Leuten, die keiner kennt', en: 'Whenever, with three people nobody knows' } },
      { vibe: 'fotzig', label: { de: 'Fashionably late. Auftritt ist alles.', en: 'Fashionably late. Entrance is everything.' } },
      { vibe: 'mausig', label: { de: 'Pünktlich – mit selbstgebackenem Kuchen', en: 'On time – with a homemade cake' } },
    ],
  },
  {
    id: 'bag',
    prompt: { de: 'Was ist in deiner Tasche?', en: "What's in your bag?" },
    options: [
      { vibe: 'atzig', label: { de: 'Feuerzeug, Kippen, ein Wegbier', en: 'Lighter, smokes, a roadie' } },
      { vibe: 'fotzig', label: { de: 'Lipgloss, Ersatz-Wimpern, Taxi-Geld', en: 'Lip gloss, spare lashes, cab money' } },
      { vibe: 'mausig', label: { de: 'Pflaster, Snacks, Taschentücher', en: 'Plasters, snacks, tissues' } },
    ],
  },
  {
    id: 'dancefloor',
    prompt: { de: 'Auf der Tanzfläche bist du …', en: 'On the dance floor you are …' },
    options: [
      { vibe: 'atzig', label: { de: '… laut am Mitgrölen, lieber peinlich als langweilig', en: '… screaming along, rather cringe than boring' } },
      { vibe: 'fotzig', label: { de: '… im Mittelpunkt. Natürlich.', en: '… the centre of attention. Obviously.' } },
      { vibe: 'mausig', label: { de: '… am Rand, wippend, mit dem Hund des Gastgebers', en: "… at the edge, bopping, with the host's dog" } },
    ],
  },
  {
    id: 'afterparty',
    prompt: { de: '4 Uhr morgens. Was jetzt?', en: '4 a.m. What now?' },
    options: [
      { vibe: 'atzig', label: { de: 'Döner und weiter zur nächsten WG', en: 'Kebab, then on to the next flat party' } },
      { vibe: 'fotzig', label: { de: 'Afterhour. Schlaf ist was für andere.', en: 'Afterhours. Sleep is for other people.' } },
      { vibe: 'mausig', label: { de: 'Seit zwei Stunden im Bett, mit Tee', en: 'In bed for two hours already, with tea' } },
    ],
  },
]

export const VIBE_EMOJI: Record<Vibe, string> = {
  atzig: '🚬',
  fotzig: '😈',
  mausig: '🐭',
}

export function emptyScores(): VibeScores {
  return { atzig: 0, fotzig: 0, mausig: 0 }
}

/** answers: vibe-question id -> chosen vibe */
export function scoreVibes(answers: Record<string, string>): VibeScores {
  const scores = emptyScores()
  for (const q of VIBE_QUESTIONS) {
    const v = answers[q.id]
    if (v === 'atzig' || v === 'fotzig' || v === 'mausig') scores[v]++
  }
  return scores
}

/** Winning vibe; ties are broken in the fixed order atzig > fotzig > mausig. */
export function dominantVibe(scores: VibeScores): Vibe | null {
  const total = scores.atzig + scores.fotzig + scores.mausig
  if (total === 0) return null
  return (Object.keys(scores) as Vibe[]).reduce((best, v) => (scores[v] > scores[best] ? v : best), 'atzig')
}
