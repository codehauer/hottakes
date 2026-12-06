import { createServerFn } from '@tanstack/react-start'
import { getCookie, getRequestHeader, setCookie } from '@tanstack/react-start/server'
import { notFound } from '@tanstack/react-router'
import * as S from './surveys.server'
import { extractWhiteboardQuestions } from './whiteboard.server'
import { langFromAcceptLanguage, parseLang, type Lang } from './i18n'

export type ThemePref = 'system' | 'light' | 'dark'

const YEAR = 60 * 60 * 24 * 365
const PID_COOKIE = 'ht_pid'

/** Map domain errors to router-friendly errors (404 → notFound page). */
async function run<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (e) {
    if (e instanceof S.HttpError && e.status === 404) throw notFound()
    throw e
  }
}

function obj(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object') throw new S.HttpError(400, 'Invalid input')
  return input as Record<string, unknown>
}
function s(v: unknown): string {
  if (typeof v !== 'string') throw new S.HttpError(400, 'Invalid input')
  return v
}

function participantId(create: boolean): string | undefined {
  let pid = getCookie(PID_COOKIE)
  if (!pid && create) {
    pid = S.randomId(20)
    setCookie(PID_COOKIE, pid, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: YEAR })
  }
  return pid
}

// --- Preferences -------------------------------------------------------------

export const getPrefs = createServerFn({ method: 'GET' }).handler(async () => {
  const lang: Lang = parseLang(getCookie('ht_lang')) ?? langFromAcceptLanguage(getRequestHeader('accept-language'))
  const t = getCookie('ht_theme')
  const theme: ThemePref = t === 'light' || t === 'dark' ? t : 'system'
  return { lang, theme }
})

export const setPrefs = createServerFn({ method: 'POST' })
  .validator((d: unknown) => obj(d) as { lang?: Lang; theme?: ThemePref })
  .handler(async ({ data }) => {
    const lang = parseLang(data.lang)
    if (lang) setCookie('ht_lang', lang, { path: '/', maxAge: YEAR, sameSite: 'lax' })
    if (data.theme === 'system' || data.theme === 'light' || data.theme === 'dark')
      setCookie('ht_theme', data.theme, { path: '/', maxAge: YEAR, sameSite: 'lax' })
  })

// --- Admin -------------------------------------------------------------------

export const createSurvey = createServerFn({ method: 'POST' })
  .validator((d: unknown) => obj(d))
  .handler(async ({ data }) => S.createSurvey({ title: data.title }))

export const getSurveySummaries = createServerFn({ method: 'POST' })
  .validator((d: unknown) => {
    const items = obj(d).items
    if (!Array.isArray(items)) throw new S.HttpError(400, 'Invalid input')
    return items.map((i) => ({ slug: s(obj(i).slug), key: s(obj(i).key) }))
  })
  .handler(async ({ data }) => S.getSurveySummaries(data))

type AdminInput = Record<string, unknown> & { slug: string; key: string }
const adminInput = (d: unknown): AdminInput => {
  const o = obj(d)
  return { ...o, slug: s(o.slug), key: s(o.key) }
}

export const getAdminSurvey = createServerFn({ method: 'GET' })
  .validator(adminInput)
  .handler(async ({ data }) => {
    try {
      return { survey: await S.getAdminSurvey(data.slug, data.key) }
    } catch (e) {
      if (e instanceof S.HttpError && (e.status === 403 || e.status === 404)) return { survey: null }
      throw e
    }
  })

export const updateSurvey = createServerFn({ method: 'POST' })
  .validator(adminInput)
  .handler(async ({ data }) => run(() => S.updateSurvey(data.slug, data.key, data)))

export const resetResponses = createServerFn({ method: 'POST' })
  .validator(adminInput)
  .handler(async ({ data }) => run(() => S.resetResponses(data.slug, data.key)))

export const saveQuestion = createServerFn({ method: 'POST' })
  .validator(adminInput)
  .handler(async ({ data }) => run(() => S.saveQuestion(data.slug, data.key, obj(data.question) as never)))

export const deleteQuestion = createServerFn({ method: 'POST' })
  .validator(adminInput)
  .handler(async ({ data }) => run(() => S.deleteQuestion(data.slug, data.key, Number(data.id))))

export const moveQuestion = createServerFn({ method: 'POST' })
  .validator(adminInput)
  .handler(async ({ data }) =>
    run(() => S.moveQuestion(data.slug, data.key, Number(data.id), data.direction === 'up' ? 'up' : 'down')),
  )

// --- Guests ------------------------------------------------------------------

export const getGuestSurvey = createServerFn({ method: 'GET' })
  .validator((d: unknown) => s(d))
  .handler(async ({ data }) => run(() => S.getPublicSurvey(data, participantId(false))))

export const submitResponse = createServerFn({ method: 'POST' })
  .validator((d: unknown): Record<string, unknown> & { slug: string } => {
    const o = obj(d)
    return { ...o, slug: s(o.slug) }
  })
  .handler(async ({ data }) => {
    try {
      return { ok: true as const, ...(await S.submitResponse(data.slug, participantId(true)!, data)) }
    } catch (e) {
      if (e instanceof S.HttpError && e.status !== 404) return { ok: false as const, status: e.status, error: e.message }
      throw e
    }
  })

export const getResults = createServerFn({ method: 'GET' })
  .validator((d: unknown) => s(d))
  .handler(async ({ data }) => run(() => S.getResults(data)))

export const getIndividual = createServerFn({ method: 'GET' })
  .validator((d: unknown) => s(d))
  .handler(async ({ data }) => run(() => S.getIndividual(data)))

// --- Whiteboard import -------------------------------------------------------

/** Reads questions off a whiteboard photo. Returns drafts only; the admin reviews them before saving. */
export const importWhiteboard = createServerFn({ method: 'POST' })
  .validator(adminInput)
  .handler(async ({ data }) => {
    try {
      await S.assertAdmin(data.slug, data.key)
      const lang = parseLang(typeof data.lang === 'string' ? data.lang : undefined) ?? 'en'
      return { ok: true as const, drafts: await extractWhiteboardQuestions(s(data.image), lang) }
    } catch (e) {
      if (e instanceof S.HttpError) return { ok: false as const, status: e.status, error: e.message }
      throw e
    }
  })
