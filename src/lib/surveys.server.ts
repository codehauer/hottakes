import { randomBytes, timingSafeEqual } from 'node:crypto'
import { and, asc, count, desc, eq, isNotNull, sql } from 'drizzle-orm'
import { getDb, schema } from '~/db/index.server'
import { emptyScores, sanitizeWeights, scoreResponse } from './trinity'
import {
  QUESTION_TYPES,
  SLIDER_MAX,
  SLIDER_MIN,
  VIBES,
  isChoiceConfig,
  isGridPoint,
  type AdminSurvey,
  type AnswerValue,
  type ChoiceConfig,
  type GridConfig,
  type GridPoint,
  type IndividualResult,
  type PublicSurvey,
  type Question,
  type QuestionConfig,
  type QuestionResult,
  type QuestionType,
  type SliderConfig,
  type SurveyResults,
  type TextConfig,
} from './types'

const { surveys, questions, responses, answers } = schema
type SurveyRow = typeof surveys.$inferSelect

const ALPHABET = 'abcdefghijkmnopqrstuvwxyz23456789'
export function randomId(length: number): string {
  let out = ''
  for (const b of randomBytes(length)) out += ALPHABET[b % ALPHABET.length]
  return out
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

const MAX_TITLE = 120
const MAX_TEXT = 1000
const MAX_OPTIONS = 30

function str(v: unknown, max: number, field: string): string {
  if (typeof v !== 'string') throw new HttpError(400, `${field} must be a string`)
  return v.trim().slice(0, max)
}

// ---------------------------------------------------------------------------
// Loading helpers

async function loadSurveyRow(slug: string): Promise<SurveyRow> {
  const db = await getDb()
  const row = await db.query.surveys.findFirst({ where: eq(surveys.slug, slug) })
  if (!row) throw new HttpError(404, 'Survey not found')
  return row
}

function keysMatch(a: string, b: string): boolean {
  const ba = Buffer.from(a)
  const bb = Buffer.from(b)
  return ba.length === bb.length && timingSafeEqual(ba, bb)
}

async function loadAdminRow(slug: string, key: string): Promise<SurveyRow> {
  const row = await loadSurveyRow(slug)
  if (typeof key !== 'string' || !keysMatch(row.adminKey, key)) throw new HttpError(403, 'Wrong admin key')
  return row
}

/** Throws 403/404 unless slug + admin key match. */
export async function assertAdmin(slug: string, key: string): Promise<void> {
  await loadAdminRow(slug, key)
}

async function loadQuestions(surveyId: number): Promise<Question[]> {
  const db = await getDb()
  return db
    .select({
      id: questions.id,
      type: questions.type,
      prompt: questions.prompt,
      config: questions.config,
      position: questions.position,
    })
    .from(questions)
    .where(eq(questions.surveyId, surveyId))
    .orderBy(asc(questions.position), asc(questions.id))
}

async function toPublic(row: SurveyRow): Promise<PublicSurvey> {
  return {
    slug: row.slug,
    title: row.title,
    description: row.description,
    allowMultiple: row.allowMultiple,
    trinityEnabled: row.trinityEnabled,
    isOpen: row.isOpen,
    questions: await loadQuestions(row.id),
  }
}

async function countResponses(surveyId: number): Promise<number> {
  const db = await getDb()
  const [r] = await db.select({ n: count() }).from(responses).where(eq(responses.surveyId, surveyId))
  return r?.n ?? 0
}

// ---------------------------------------------------------------------------
// Surveys

export async function createSurvey(input: { title: unknown }): Promise<{ slug: string; adminKey: string }> {
  const title = str(input.title, MAX_TITLE, 'title') || 'Hot Takes'
  const slug = randomId(8)
  const adminKey = randomId(24)
  const db = await getDb()
  await db.insert(surveys).values({ slug, adminKey, title })
  return { slug, adminKey }
}

export async function getPublicSurvey(slug: string, participantId: string | undefined) {
  const row = await loadSurveyRow(slug)
  const db = await getDb()
  const mine = participantId
    ? await db
        .select({ shareId: responses.shareId })
        .from(responses)
        .where(and(eq(responses.surveyId, row.id), eq(responses.participantId, participantId)))
        .orderBy(desc(responses.id))
    : []
  return { survey: await toPublic(row), myShareIds: mine.map((m) => m.shareId) }
}

export async function getAdminSurvey(slug: string, key: string): Promise<AdminSurvey> {
  const row = await loadAdminRow(slug, key)
  return { ...(await toPublic(row)), adminKey: row.adminKey, responseCount: await countResponses(row.id) }
}

export async function getSurveySummaries(items: { slug: string; key: string }[]) {
  const out: { slug: string; key: string; title: string; responseCount: number }[] = []
  for (const { slug, key } of items.slice(0, 50)) {
    try {
      const row = await loadAdminRow(slug, key)
      out.push({ slug, key, title: row.title, responseCount: await countResponses(row.id) })
    } catch {
      // deleted or invalid: skip silently
    }
  }
  return out
}

export async function updateSurvey(
  slug: string,
  key: string,
  patch: Record<string, unknown>,
) {
  const row = await loadAdminRow(slug, key)
  const flag = (v: unknown, cur: boolean) => (typeof v === 'boolean' ? v : cur)
  const db = await getDb()
  await db
    .update(surveys)
    .set({
      title: patch.title !== undefined ? str(patch.title, MAX_TITLE, 'title') || row.title : row.title,
      description: patch.description !== undefined ? str(patch.description, MAX_TEXT, 'description') : row.description,
      allowMultiple: flag(patch.allowMultiple, row.allowMultiple),
      trinityEnabled: flag(patch.trinityEnabled, row.trinityEnabled),
      isOpen: flag(patch.isOpen, row.isOpen),
    })
    .where(eq(surveys.id, row.id))
}

export async function resetResponses(slug: string, key: string) {
  const row = await loadAdminRow(slug, key)
  const db = await getDb()
  await db.delete(responses).where(eq(responses.surveyId, row.id))
}

// ---------------------------------------------------------------------------
// Questions

function sanitizeConfig(type: QuestionType, raw: unknown): QuestionConfig {
  const c = (raw ?? {}) as Record<string, unknown>
  switch (type) {
    case 'slider':
      return {
        leftLabel: str(c.leftLabel ?? '', 60, 'leftLabel'),
        midLabel: str(c.midLabel ?? '', 60, 'midLabel'),
        rightLabel: str(c.rightLabel ?? '', 60, 'rightLabel'),
        vibesLeft: sanitizeWeights(c.vibesLeft),
        vibesRight: sanitizeWeights(c.vibesRight),
      } satisfies SliderConfig
    case 'grid':
      return {
        xLeftLabel: str(c.xLeftLabel ?? '', 60, 'xLeftLabel'),
        xRightLabel: str(c.xRightLabel ?? '', 60, 'xRightLabel'),
        yBottomLabel: str(c.yBottomLabel ?? '', 60, 'yBottomLabel'),
        yTopLabel: str(c.yTopLabel ?? '', 60, 'yTopLabel'),
        vibesLeft: sanitizeWeights(c.vibesLeft),
        vibesRight: sanitizeWeights(c.vibesRight),
        vibesBottom: sanitizeWeights(c.vibesBottom),
        vibesTop: sanitizeWeights(c.vibesTop),
      } satisfies GridConfig
    case 'radio':
    case 'checkbox': {
      if (!Array.isArray(c.options)) throw new HttpError(400, 'options required')
      const seen = new Set<string>()
      const options = c.options
        .slice(0, MAX_OPTIONS)
        .map((o) => {
          const opt = (o ?? {}) as Record<string, unknown>
          // Keep existing ids so edits don't orphan earlier answers; mint ids for new options.
          let id = typeof opt.id === 'string' && /^[a-z0-9]{1,16}$/.test(opt.id) ? opt.id : randomId(6)
          while (seen.has(id)) id = randomId(6)
          seen.add(id)
          return { id, label: str(opt.label ?? '', 200, 'option'), vibes: sanitizeWeights(opt.vibes) }
        })
        .filter((o) => o.label)
      if (options.length < 2) throw new HttpError(400, 'At least two options required')
      return { options } satisfies ChoiceConfig
    }
    case 'text':
      return { placeholder: str(c.placeholder ?? '', 120, 'placeholder') } satisfies TextConfig
  }
}

export async function saveQuestion(
  slug: string,
  key: string,
  q: { id?: unknown; type: unknown; prompt: unknown; config: unknown },
): Promise<Question> {
  const row = await loadAdminRow(slug, key)
  if (!QUESTION_TYPES.includes(q.type as QuestionType)) throw new HttpError(400, 'Invalid type')
  const type = q.type as QuestionType
  const prompt = str(q.prompt, 300, 'prompt')
  if (!prompt) throw new HttpError(400, 'Prompt required')
  const config = sanitizeConfig(type, q.config)
  const db = await getDb()

  if (typeof q.id === 'number') {
    const id = q.id
    const existing = await db.query.questions.findFirst({
      where: and(eq(questions.id, id), eq(questions.surveyId, row.id)),
    })
    if (!existing) throw new HttpError(404, 'Question not found')
    const update = db.update(questions).set({ type, prompt, config }).where(eq(questions.id, id))
    // Changing the answer type makes existing answers meaningless. D1 batches run atomically.
    if (existing.type !== type) await db.batch([db.delete(answers).where(eq(answers.questionId, id)), update])
    else await update
    return (await loadQuestions(row.id)).find((x) => x.id === id)!
  }

  const [inserted] = await db
    .insert(questions)
    .values({
      surveyId: row.id,
      position: sql`(SELECT COALESCE(MAX(${questions.position}), -1) + 1 FROM ${questions} WHERE ${questions.surveyId} = ${row.id})`,
      type,
      prompt,
      config,
    })
    .returning({ id: questions.id })
  return (await loadQuestions(row.id)).find((x) => x.id === inserted.id)!
}

export async function deleteQuestion(slug: string, key: string, id: number) {
  const row = await loadAdminRow(slug, key)
  const db = await getDb()
  await db.delete(questions).where(and(eq(questions.id, id), eq(questions.surveyId, row.id)))
}

export async function moveQuestion(slug: string, key: string, id: number, direction: 'up' | 'down') {
  const row = await loadAdminRow(slug, key)
  const qs = await loadQuestions(row.id)
  const i = qs.findIndex((q) => q.id === id)
  const j = direction === 'up' ? i - 1 : i + 1
  if (i < 0 || j < 0 || j >= qs.length) return
  ;[qs[i], qs[j]] = [qs[j], qs[i]]
  const db = await getDb()
  const [first, ...rest] = qs.map((q, idx) => db.update(questions).set({ position: idx }).where(eq(questions.id, q.id)))
  await db.batch([first, ...rest])
}

// ---------------------------------------------------------------------------
// Responses

const clampScale = (n: number) => Math.round(Math.min(SLIDER_MAX, Math.max(SLIDER_MIN, n)))

function validateAnswer(q: Question, v: unknown): AnswerValue | null {
  if (v === null || v === undefined) return null
  switch (q.type) {
    case 'slider': {
      if (typeof v !== 'number' || !Number.isFinite(v)) return null
      return clampScale(v)
    }
    case 'grid': {
      if (!isGridPoint(v)) return null
      return { x: clampScale(v.x), y: clampScale(v.y) }
    }
    case 'radio': {
      const ids = new Set((q.config as ChoiceConfig).options.map((o) => o.id))
      return typeof v === 'string' && ids.has(v) ? v : null
    }
    case 'checkbox': {
      if (!Array.isArray(v)) return null
      const ids = new Set((q.config as ChoiceConfig).options.map((o) => o.id))
      const picked = [...new Set(v.filter((x): x is string => typeof x === 'string' && ids.has(x)))]
      return picked.length ? picked : null
    }
    case 'text': {
      if (typeof v !== 'string') return null
      const t = v.trim().slice(0, MAX_TEXT)
      return t || null
    }
  }
}

export async function submitResponse(
  slug: string,
  participantId: string,
  input: Record<string, unknown>,
): Promise<{ shareId: string }> {
  const row = await loadSurveyRow(slug)
  if (!row.isOpen) throw new HttpError(409, 'Survey closed')

  const qs = await loadQuestions(row.id)
  const rawAnswers = (input.answers ?? {}) as Record<string, unknown>
  const valid: { questionId: number; value: AnswerValue }[] = []
  for (const q of qs) {
    const value = validateAnswer(q, rawAnswers[String(q.id)])
    if (value !== null) valid.push({ questionId: q.id, value })
  }

  if (valid.length === 0) throw new HttpError(400, 'No answers given')

  const name = typeof input.name === 'string' ? input.name.trim().slice(0, 60) : ''
  const shareId = randomId(10)
  const db = await getDb()
  // D1 has no interactive transactions, so this runs as one atomic batch. With "reply only once"
  // the response row is only inserted if this participant has none yet; the answers then reference
  // it by shareId, so if it was skipped their response_id is NULL, the NOT NULL constraint fails and
  // the whole batch rolls back. Two quick double-submits can't both slip through.
  const insertResponse = row.allowMultiple
    ? db.insert(responses).values({ surveyId: row.id, participantId, shareId, name })
    : db.insert(responses).select(
        db
          .select({
            id: sql<number>`NULL`.as('id'),
            surveyId: surveys.id,
            participantId: sql<string>`${participantId}`.as('participant_id'),
            shareId: sql<string>`${shareId}`.as('share_id'),
            name: sql<string>`${name}`.as('name'),
            createdAt: sql<string>`datetime('now')`.as('created_at'),
          })
          .from(surveys)
          .where(
            and(
              eq(surveys.id, row.id),
              sql`NOT EXISTS (SELECT 1 FROM ${responses} WHERE ${responses.surveyId} = ${row.id} AND ${responses.participantId} = ${participantId})`,
            ),
          ),
      )
  const responseId = sql`(SELECT ${responses.id} FROM ${responses} WHERE ${responses.shareId} = ${shareId})`
  try {
    await db.batch([insertResponse, db.insert(answers).values(valid.map((a) => ({ ...a, responseId })))])
  } catch (e) {
    if (!row.allowMultiple) {
      const prior = await db
        .select({ id: responses.id })
        .from(responses)
        .where(and(eq(responses.surveyId, row.id), eq(responses.participantId, participantId)))
        .limit(1)
      if (prior.length) throw new HttpError(409, 'Already answered')
    }
    throw e
  }
  return { shareId }
}

// ---------------------------------------------------------------------------
// Results

const HISTOGRAM_BUCKETS = 5
/** Cap on dots sent per grid question, so a huge party doesn't bloat every poll. */
const MAX_GRID_POINTS = 500

export async function getResults(slug: string): Promise<SurveyResults> {
  const row = await loadSurveyRow(slug)
  const survey = await toPublic(row)
  const db = await getDb()
  const rows = await db
    .select({ rid: answers.responseId, qid: answers.questionId, value: answers.value })
    .from(answers)
    .innerJoin(responses, eq(responses.id, answers.responseId))
    .where(eq(responses.surveyId, row.id))
    .orderBy(asc(responses.id))

  const byQuestion = new Map<number, AnswerValue[]>()
  const byResponse = new Map<number, Record<number, AnswerValue>>()
  for (const r of rows) {
    const list = byQuestion.get(r.qid) ?? []
    list.push(r.value)
    byQuestion.set(r.qid, list)
    const resp = byResponse.get(r.rid) ?? {}
    resp[r.qid] = r.value
    byResponse.set(r.rid, resp)
  }

  const results: QuestionResult[] = survey.questions.map((q) => {
    const values = byQuestion.get(q.id) ?? []
    const result: QuestionResult = { question: q, answered: values.length }
    if (q.type === 'slider') {
      const nums = values as number[]
      result.average = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : undefined
      result.histogram = Array(HISTOGRAM_BUCKETS).fill(0)
      for (const n of nums)
        result.histogram[Math.min(HISTOGRAM_BUCKETS - 1, Math.floor(n / (SLIDER_MAX / HISTOGRAM_BUCKETS)))]++
    } else if (q.type === 'grid') {
      const pts = values.filter(isGridPoint)
      if (pts.length) {
        const mean = (k: keyof GridPoint) => pts.reduce((a, p) => a + p[k], 0) / pts.length
        result.averagePoint = { x: mean('x'), y: mean('y') }
      }
      result.points = pts.slice(-MAX_GRID_POINTS)
    } else if (isChoiceConfig(q.config)) {
      const counts: Record<string, number> = Object.fromEntries(q.config.options.map((o) => [o.id, 0]))
      for (const v of values) for (const id of Array.isArray(v) ? v : [v as string]) if (id in counts) counts[id]++
      result.counts = counts
    } else {
      result.texts = (values as string[]).slice(-200).reverse()
    }
    return result
  })

  // Vibes are computed live from the answers, so the host can re-tune weights at any time.
  const vibes = emptyScores()
  if (survey.trinityEnabled)
    for (const answersOfResponse of byResponse.values()) {
      const { vibe } = scoreResponse(survey.questions, answersOfResponse)
      if (vibe) vibes[vibe]++
    }

  return { survey, responseCount: await countResponses(row.id), questions: results, vibes }
}

export async function getIndividual(shareId: string): Promise<IndividualResult> {
  const db = await getDb()
  const [r] = await db
    .select({ response: responses, slug: surveys.slug, trinityEnabled: surveys.trinityEnabled })
    .from(responses)
    .innerJoin(surveys, eq(surveys.id, responses.surveyId))
    .where(eq(responses.shareId, shareId))
    .limit(1)
  if (!r) throw new HttpError(404, 'Not found')
  const mine: Record<number, AnswerValue> = {}
  for (const a of await db.select().from(answers).where(eq(answers.responseId, r.response.id))) mine[a.questionId] = a.value
  const results = await getResults(r.slug)
  const scored = r.trinityEnabled ? scoreResponse(results.survey.questions, mine) : null
  return {
    shareId: r.response.shareId,
    name: r.response.name,
    createdAt: r.response.createdAt,
    vibe: scored?.vibe ?? null,
    vibeScores: scored?.vibe ? scored.scores : null,
    answers: mine,
    contributions: scored?.contributions ?? {},
    results,
  }
}
