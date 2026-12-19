import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import QRCode from 'qrcode'
import { getResults } from '~/lib/api'
import { useI18n } from '~/lib/i18n'
import { VIBE_EMOJI, dominantVibe, totalOf } from '~/lib/trinity'
import {
  SLIDER_MAX,
  SLIDER_MID,
  VIBES,
  type ChoiceConfig,
  type GridConfig,
  type QuestionResult,
  type QuestionType,
  type SliderConfig,
  type SurveyResults,
} from '~/lib/types'
import { useAbsoluteUrl } from '~/components/ShareTools'
import { GitHubLink } from '~/components/GitHubLink'
import { GridPlane, gridPos } from '~/components/GridPad'

/**
 * Fullscreen, hands-off dashboard for a TV: rotates through one slide per answered
 * question, the vibe distribution and a "scan to join" slide, with live updates.
 */

const REFRESH_MS = 60000
const MAX_OPTIONS_ON_TV = 8
const MAX_QUOTES_ON_TV = 12
const EXIT_MS = 800

export const Route = createFileRoute('/p/$slug/tv')({
  loader: ({ params }) => getResults({ data: params.slug }),
  head: ({ loaderData }) => ({ meta: loaderData ? [{ title: `${loaderData.survey.title} · 📺` }] : [] }),
  component: TvDashboard,
})

type Slide =
  | { key: string; kind: 'question'; result: QuestionResult; index: number; ms: number }
  | { key: 'vibes'; kind: 'vibes'; ms: number }
  | { key: 'join'; kind: 'join'; ms: number }

const TYPE_EMOJI: Record<QuestionType, string> = { slider: '🎚️', grid: '🧭', radio: '🔘', checkbox: '☑️', text: '💬' }

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0)
const vars = (o: Record<string, string | number>) => o as CSSProperties

function buildSlides(r: SurveyResults): Slide[] {
  const slides: Slide[] = []
  r.questions.forEach((result, index) => {
    if (result.answered === 0) return
    const type = result.question.type
    const ms = type === 'text' ? 14000 : type === 'slider' ? 10000 : 12000
    slides.push({ key: `q${result.question.id}`, kind: 'question', result, index, ms })
  })
  if (r.survey.trinityEnabled && totalOf(r.vibes) > 0) slides.push({ key: 'vibes', kind: 'vibes', ms: 14000 })
  if (r.survey.isOpen || slides.length === 0) slides.push({ key: 'join', kind: 'join', ms: 12000 })
  return slides
}

// ---------------------------------------------------------------------------
// Hooks

/**
 * Polls the results while the tab is visible. Unlike router.invalidate(), a failed
 * request keeps the last good data on screen instead of showing an error page.
 */
function useLiveResults(slug: string, initial: SurveyResults) {
  const [data, setData] = useState(initial)
  const [online, setOnline] = useState(true)
  useEffect(() => {
    let alive = true
    const id = setInterval(async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const r = await getResults({ data: slug })
        if (alive) {
          setData(r)
          setOnline(true)
        }
      } catch {
        if (alive) setOnline(false)
      }
    }, REFRESH_MS)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [slug])
  return { data, online }
}

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduce(mq.matches)
    const on = () => setReduce(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduce
}

/** false on the first paint, true shortly after: lets CSS transitions run from their start values. */
function useEntered(delay = 120) {
  const [entered, setEntered] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setEntered(true), delay)
    return () => clearTimeout(id)
  }, [delay])
  return entered
}

/** Animates a number towards `target` (ease-out), starting once `run` is true. */
function useCountUp(target: number, run: boolean, ms = 1400) {
  const reduce = usePrefersReducedMotion()
  const [value, setValue] = useState(0)
  const current = useRef(0)
  useEffect(() => {
    if (!run) return
    if (reduce) {
      current.current = target
      setValue(target)
      return
    }
    const from = current.current
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms)
      const v = from + (target - from) * (1 - Math.pow(1 - p, 3))
      current.current = v
      setValue(v)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, run, ms, reduce])
  return value
}

/** Keeps the screen awake, hides an idle cursor, toggles fullscreen on click or "f". */
function useTvScreen() {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const wake = () => {
      setIdle(false)
      clearTimeout(timer)
      timer = setTimeout(() => setIdle(true), 2500)
    }
    wake()
    window.addEventListener('mousemove', wake)

    let lock: WakeLockSentinel | null = null
    const acquire = async () => {
      try {
        if (document.visibilityState === 'visible' && 'wakeLock' in navigator) lock = await navigator.wakeLock.request('screen')
      } catch {
        // Not supported or refused (e.g. battery saver): the TV may dim, nothing else breaks.
      }
    }
    void acquire()
    document.addEventListener('visibilitychange', acquire)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') toggleFullscreen()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      clearTimeout(timer)
      window.removeEventListener('mousemove', wake)
      document.removeEventListener('visibilitychange', acquire)
      window.removeEventListener('keydown', onKey)
      void lock?.release().catch(() => {})
    }
  }, [])
  return { idle, toggleFullscreen }
}

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
  else void document.documentElement.requestFullscreen?.().catch(() => {})
}

function useQrDataUrl(url: string) {
  const [dataUrl, setDataUrl] = useState<string>()
  useEffect(() => {
    if (!url.startsWith('http')) return
    QRCode.toDataURL(url, { width: 600, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1a0d24', light: '#ffffff' } }).then(
      setDataUrl,
      () => setDataUrl(undefined),
    )
  }, [url])
  return dataUrl
}

const THEME_KEY = 'hottakes.tv.theme'

/** Christmas mode, remembered per browser so the TV comes back the same after a reload. */
function useXmasMode() {
  const [xmas, setXmas] = useState(false)
  useEffect(() => {
    try {
      setXmas(localStorage.getItem(THEME_KEY) === 'xmas')
    } catch {
      // Storage blocked: the mode just isn't remembered.
    }
  }, [])
  const toggle = () =>
    setXmas((on) => {
      try {
        localStorage.setItem(THEME_KEY, on ? 'default' : 'xmas')
      } catch {
        // see above
      }
      return !on
    })
  return { xmas, toggle }
}

const XmasContext = createContext(false)

// ---------------------------------------------------------------------------
// Page

function TvDashboard() {
  const { t } = useI18n()
  const { slug } = Route.useParams()
  const { data, online } = useLiveResults(slug, Route.useLoaderData())
  const { idle } = useTvScreen()
  const { xmas, toggle: toggleXmas } = useXmasMode()
  const toggleXmasRef = useRef(toggleXmas)
  toggleXmasRef.current = toggleXmas
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'x' || e.key === 'X') toggleXmasRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const joinUrl = useAbsoluteUrl(`/p/${slug}`)
  const qr = useQrDataUrl(joinUrl)

  // Slide rotation. The current slide is tracked by key so live updates don't reset the cycle.
  const slides = useMemo(() => buildSlides(data), [data])
  const slidesRef = useRef(slides)
  slidesRef.current = slides
  const [cur, setCur] = useState({ key: slides[0].key, n: 0 })
  const [leaving, setLeaving] = useState<{ slide: Slide; n: number } | null>(null)
  const slide = slides.find((s) => s.key === cur.key) ?? slides[0]
  const slideMs = useRef(slide.ms)
  slideMs.current = slide.ms

  useEffect(() => {
    const id = setTimeout(() => {
      const list = slidesRef.current
      const i = list.findIndex((s) => s.key === cur.key)
      const next = list[(i + 1) % list.length]
      if (i >= 0 && list.length > 1) setLeaving({ slide: list[i], n: cur.n })
      setCur({ key: next.key, n: cur.n + 1 })
    }, slideMs.current)
    return () => clearTimeout(id)
  }, [cur])

  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(() => setLeaving(null), EXIT_MS)
    return () => clearTimeout(id)
  }, [leaving])

  // Celebrate new responses.
  const prevCount = useRef(data.responseCount)
  const [bursts, setBursts] = useState<{ id: number; n: number }[]>([])
  useEffect(() => {
    const diff = data.responseCount - prevCount.current
    prevCount.current = data.responseCount
    if (diff <= 0) return
    const id = Date.now()
    setBursts((b) => [...b, { id, n: diff }])
    const timer = setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 4000)
    return () => clearTimeout(timer)
  }, [data.responseCount])

  const activeIndex = slides.indexOf(slide)

  return (
    <XmasContext.Provider value={xmas}>
    <div className={'tv' + (idle ? ' tv--idle' : '') + (xmas ? ' tv--xmas' : '')} onClick={toggleFullscreen}>
      <Background xmas={xmas} />
      {xmas && <Lights />}

      <header className="tv-top">
        <div className="tv-brand">
          <span key={xmas ? 'tree' : 'fire'} className="tv-flame">
            {xmas ? '🎄' : '🔥'}
          </span>
          <span>{data.survey.title}</span>
        </div>
        <div className="tv-stats">
          <span className={'tv-live' + (online ? '' : ' tv-live--off')} aria-hidden />
          <span key={data.responseCount} className="tv-count">
            {data.responseCount}
          </span>
          <span>{t('tv.responses')}</span>
          {data.survey.isOpen && qr && (
            <div className={'tv-mini-qr' + (slide.kind === 'join' ? ' is-hidden' : '')}>
              <img src={qr} alt="" />
              <span>{t('tv.joinShort')}</span>
            </div>
          )}
        </div>
      </header>

      <div className="tv-stage">
        {leaving && <SlideView key={`${leaving.slide.key}-${leaving.n}`} slide={leaving.slide} data={data} qr={qr} joinUrl={joinUrl} out />}
        <SlideView key={`${slide.key}-${cur.n}`} slide={slide} data={data} qr={qr} joinUrl={joinUrl} />
      </div>

      <footer className="tv-foot">
        <div className="tv-dots" aria-hidden>
          {slides.map((s, i) => (
            <i key={s.key} className={i === activeIndex ? 'is-active' : undefined} />
          ))}
        </div>
        <div className="tv-progress" aria-hidden>
          <span key={`${slide.key}-${cur.n}`} style={{ animationDuration: `${slide.ms}ms` }} />
        </div>
        <GitHubLink className="tv-theme-toggle tv-github" />
        <button
          type="button"
          className="tv-theme-toggle"
          aria-pressed={xmas}
          title={`${t('tv.xmasToggle')} (X)`}
          onClick={(e) => {
            // The whole stage toggles fullscreen on click; this button must not.
            e.stopPropagation()
            toggleXmas()
          }}
        >
          <span aria-hidden>{xmas ? '🔥' : '🎄'}</span>
          <span>{xmas ? t('tv.xmasOff') : t('tv.xmasOn')}</span>
        </button>
      </footer>

      {bursts.map((b) => (
        <Celebration
          key={b.id}
          colors={xmas ? XMAS_CONFETTI_COLORS : CONFETTI_COLORS}
          text={
            xmas
              ? b.n === 1
                ? t('tv.newResponseXmas')
                : t('tv.newResponsesXmas', { n: b.n })
              : b.n === 1
                ? t('tv.newResponse')
                : t('tv.newResponses', { n: b.n })
          }
        />
      ))}

      <div className="tv-hint">{t('tv.fullscreenHint')}</div>
    </div>
    </XmasContext.Provider>
  )
}

function Background({ xmas }: { xmas: boolean }) {
  // Deterministic values so server and client render the same markup.
  const embers = Array.from({ length: 18 }, (_, i) => ({
    '--x': `${(i * 53 + 7) % 100}vw`,
    '--d': `${9 + ((i * 7) % 8)}s`,
    '--delay': `${-((i * 1.7) % 14)}s`,
    '--sway': `${((i * 29) % 40) - 20}vw`,
  }))
  return (
    <div className="tv-bg" aria-hidden>
      <i />
      <i />
      <i />
      {xmas ? (
        <Snow />
      ) : (
        embers.map((e, i) => <b key={i} className="tv-ember" style={vars(e)} />)
      )}
    </div>
  )
}

function Snow() {
  const flakes = Array.from({ length: 60 }, (_, i) => ({
    glyph: i % 6 === 0,
    style: vars({
      '--x': `${(i * 37 + 11) % 100}vw`,
      '--d': `${10 + ((i * 13) % 12)}s`,
      '--delay': `${-((i * 2.3) % 22)}s`,
      '--sway': `${((i * 17) % 12) - 6}vw`,
      '--size': `${0.25 + ((i * 7) % 6) * 0.12}em`,
      '--o': 0.45 + ((i * 11) % 5) * 0.11,
    }),
  }))
  return (
    <>
      {flakes.map((f, i) =>
        f.glyph ? (
          <b key={i} className="tv-flake tv-flake--glyph" style={f.style}>
            ❄
          </b>
        ) : (
          <b key={i} className="tv-flake" style={f.style} />
        ),
      )}
    </>
  )
}

const LIGHT_COLORS = ['#ff4d4d', '#ffd166', '#3ddc84', '#5ab0ff', '#ff8fd8']

/** A garland of twinkling bulbs hanging in waves across the top edge. */
function Lights() {
  const n = 28
  const bulbs = Array.from({ length: n }, (_, i) => {
    const x = ((i + 0.5) / n) * 100
    const y = 0.5 + Math.abs(Math.sin((i / n) * Math.PI * 4)) * 0.9
    return { x, y, c: LIGHT_COLORS[i % LIGHT_COLORS.length] }
  })
  // The wire follows the bulbs; y is in em, the SVG maps 1em to 10 units.
  const points = bulbs.map((b) => `${b.x},${b.y * 10 - 2}`).join(' ')
  return (
    <div className="tv-lights" aria-hidden>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none">
        <polyline points={`0,3 ${points} 100,3`} />
      </svg>
      {bulbs.map((b, i) => (
        <i key={i} style={vars({ left: `${b.x}%`, top: `${b.y}em`, '--c': b.c, '--i': i })} />
      ))}
    </div>
  )
}

const CONFETTI_COLORS = ['#ffb347', '#ff5e62', '#ff2d95', '#8ec5ff', '#ffe066', '#b388ff']
const XMAS_CONFETTI_COLORS = ['#e63946', '#ffffff', '#2a9d5c', '#ffd166', '#c1121f', '#a8e6cf']

function Celebration({ text, colors }: { text: string; colors: string[] }) {
  // Only ever rendered on the client (after a live update), so randomness is fine here.
  const pieces = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        '--x': `${Math.random() * 100}vw`,
        '--c': colors[i % colors.length],
        '--d': `${2.2 + Math.random() * 1.6}s`,
        '--delay': `${Math.random() * 0.5}s`,
        '--drift': `${(Math.random() - 0.5) * 30}vw`,
        '--rot': `${(Math.random() - 0.5) * 1440}deg`,
      })),
    [],
  )
  return (
    <>
      <div className="tv-confetti" aria-hidden>
        {pieces.map((p, i) => (
          <i key={i} style={vars(p)} />
        ))}
      </div>
      <div className="tv-toast" role="status">
        {text}
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------
// Slides

function SlideView({
  slide,
  data,
  qr,
  joinUrl,
  out = false,
}: {
  slide: Slide
  data: SurveyResults
  qr?: string
  joinUrl: string
  out?: boolean
}) {
  const { t } = useI18n()
  const cls = 'tv-slide' + (out ? ' tv-slide--out' : '')

  if (slide.kind === 'join') {
    return (
      <section className={cls}>
        <JoinSlide qr={qr} url={joinUrl} />
      </section>
    )
  }

  if (slide.kind === 'vibes') {
    const lead = dominantVibe(data.vibes)
    return (
      <section className={cls}>
        <SlideHead
          kicker={`✨ ${t('tv.trinity')}`}
          title={lead ? t('tv.partyVibe', { vibe: t(`vibe.${lead}`) }) : t('results.vibes')}
          emoji={lead ? VIBE_EMOJI[lead] : undefined}
        />
        <VibesSlide data={data} />
      </section>
    )
  }

  const { result, index } = slide
  const q = result.question
  return (
    <section className={cls}>
      <SlideHead
        kicker={`${TYPE_EMOJI[q.type]} ${t('tv.question', { n: index + 1, total: data.questions.length })}`}
        chip={t('results.answers', { n: result.answered })}
        title={q.prompt}
      />
      {q.type === 'slider' ? (
        <SliderSlide result={result} />
      ) : q.type === 'grid' ? (
        <GridSlide result={result} />
      ) : q.type === 'text' ? (
        <TextSlide result={result} />
      ) : (
        <ChoiceSlide result={result} />
      )}
    </section>
  )
}

function SlideHead({ kicker, title, chip, emoji }: { kicker: string; title: string; chip?: string; emoji?: string }) {
  return (
    <div className="tv-head">
      <div className="tv-kicker tv-rise">
        <span>{kicker}</span>
        {chip && <span className="tv-chip">{chip}</span>}
      </div>
      <h1 className={'tv-prompt tv-rise' + (title.length > 80 ? ' tv-prompt--long' : '')} style={vars({ '--i': 1 })}>
        {title}
        {emoji && <span className="tv-emoji"> {emoji}</span>}
      </h1>
    </div>
  )
}

function CountUp({ value, run }: { value: number; run: boolean }) {
  return <>{Math.round(useCountUp(value, run))}</>
}

function ChoiceSlide({ result }: { result: QuestionResult }) {
  const { t } = useI18n()
  const xmas = useContext(XmasContext)
  const entered = useEntered(400)
  const counts = result.counts ?? {}
  const options = [...(result.question.config as ChoiceConfig).options].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0))
  const shown = options.slice(0, MAX_OPTIONS_ON_TV)
  const top = counts[shown[0]?.id] ?? 0
  return (
    <div className={'tv-options' + (shown.length > 5 ? ' tv-options--two' : '')}>
      {shown.map((o, i) => {
        const n = counts[o.id] ?? 0
        const p = pct(n, result.answered)
        const lead = n > 0 && n === top
        return (
          <div key={o.id} className={'tv-option tv-rise' + (lead ? ' tv-option--lead' : '')} style={vars({ '--i': i + 2 })}>
            <div className="tv-option-head">
              <span className="tv-option-label">
                {lead && <span className="tv-crown">{xmas ? '⭐' : '👑'}</span>}
                {o.label}
              </span>
              <span className="tv-option-num">
                <CountUp value={p} run={entered} />%<small> · {n}</small>
              </span>
            </div>
            <div className="tv-bar">
              <span style={vars({ width: entered ? `${p}%` : '0%', '--i': i })} />
            </div>
          </div>
        )
      })}
      {options.length > shown.length && (
        <div className="tv-more tv-rise" style={vars({ '--i': shown.length + 2 })}>
          {t('tv.more', { n: options.length - shown.length })}
        </div>
      )}
    </div>
  )
}

function SliderSlide({ result }: { result: QuestionResult }) {
  const { t } = useI18n()
  const entered = useEntered(400)
  const c = result.question.config as SliderConfig
  const hist = result.histogram ?? []
  const max = Math.max(1, ...hist)
  const avg = result.average ?? SLIDER_MAX / 2
  return (
    <div className="tv-slider">
      <div className="tv-hist" style={vars({ '--cols': hist.length || 1 })}>
        {hist.map((n, i) => (
          <div key={i} style={vars({ '--i': i, height: entered ? `${Math.max(3, (n / max) * 100)}%` : '0%' })}>
            <span>{n || ''}</span>
          </div>
        ))}
      </div>
      <div className="tv-track">
        <span
          className="tv-avg"
          title={t('results.average')}
          style={{ left: entered ? `${(avg / SLIDER_MAX) * 100}%` : '50%', opacity: entered ? 1 : 0 }}
        >
          Ø
        </span>
      </div>
      <div className="tv-scale tv-rise" style={vars({ '--i': 3 })}>
        <span>{c.leftLabel}</span>
        <span>{c.midLabel}</span>
        <span>{c.rightLabel}</span>
      </div>
    </div>
  )
}

function GridSlide({ result }: { result: QuestionResult }) {
  const { t } = useI18n()
  const entered = useEntered(400)
  const points = result.points ?? []
  const avg = result.averagePoint ?? { x: SLIDER_MID, y: SLIDER_MID }
  // Spread the dots' entrance over ~1.5s whatever their number.
  const stagger = Math.min(80, 1500 / Math.max(1, points.length))
  return (
    <div className="tv-grid tv-rise" style={vars({ '--i': 2 })}>
      <GridPlane config={result.question.config as GridConfig} className="ht-grid--tv">
        {points.map((p, i) => (
          <span
            key={i}
            className="tv-grid-dot"
            style={{ ...gridPos(p), opacity: entered ? 1 : 0, transitionDelay: `${300 + i * stagger}ms` }}
          />
        ))}
        <span
          className="tv-avg tv-avg--grid"
          title={t('results.average')}
          style={{ ...gridPos(entered ? avg : { x: SLIDER_MID, y: SLIDER_MID }), opacity: entered ? 1 : 0 }}
        >
          Ø
        </span>
      </GridPlane>
    </div>
  )
}

/** Identical answers (ignoring case and spacing) are grouped; the most frequent come first. */
function groupTexts(texts: string[]) {
  const groups = new Map<string, { text: string; n: number }>()
  for (const raw of texts) {
    const text = raw.trim()
    const key = text.toLowerCase().replace(/\s+/g, ' ')
    const g = groups.get(key)
    if (g) g.n++
    else groups.set(key, { text, n: 1 })
  }
  return [...groups.values()].sort((a, b) => b.n - a.n)
}

function TextSlide({ result }: { result: QuestionResult }) {
  const { t } = useI18n()
  const groups = groupTexts(result.texts ?? [])
  const shown = groups.slice(0, MAX_QUOTES_ON_TV)
  const top = shown[0]?.n ?? 1
  return (
    <div className={'tv-quotes' + (shown.length > 6 ? ' tv-quotes--many' : '')}>
      {shown.map((g, i) => (
        <blockquote
          key={g.text}
          className={'tv-quote' + (g.n > 1 && g.n === top ? ' tv-quote--top' : '')}
          style={vars({ '--i': i, '--r': `${((i * 37) % 9) - 4}deg`, '--s': 1 + (Math.min(g.n, 5) - 1) * 0.15 })}
        >
          {g.text}
          {g.n > 1 && <span className="tv-quote-n">×{g.n}</span>}
        </blockquote>
      ))}
      {groups.length > shown.length && <div className="tv-more">{t('tv.more', { n: groups.length - shown.length })}</div>}
    </div>
  )
}

function VibesSlide({ data }: { data: SurveyResults }) {
  const { t } = useI18n()
  const entered = useEntered(400)
  const total = totalOf(data.vibes)
  const lead = dominantVibe(data.vibes)
  return (
    <>
      <div className="tv-vibes">
        {VIBES.map((v, i) => {
          const p = pct(data.vibes[v], total)
          return (
            <div key={v} className={`tv-pillar tv-pillar--${v} tv-rise` + (v === lead ? ' is-lead' : '')} style={vars({ '--i': i + 2 })}>
              <div className="tv-pillar-emoji">{VIBE_EMOJI[v]}</div>
              <div className="tv-pillar-pct">
                <CountUp value={p} run={entered} />%
              </div>
              <div className="tv-pillar-track">
                <span style={vars({ height: entered ? `${Math.max(4, p)}%` : '0%', '--i': i })} />
              </div>
              <div className="tv-pillar-name">{t(`vibe.${v}`)}</div>
            </div>
          )
        })}
      </div>
      {lead && (
        <p className="tv-verdict tv-rise" style={vars({ '--i': 6 })}>
          {t(`vibe.${lead}.desc`)}
        </p>
      )}
    </>
  )
}

function JoinSlide({ qr, url }: { qr?: string; url: string }) {
  const { t } = useI18n()
  return (
    <div className="tv-join">
      <div className="tv-join-qr">{qr && <img src={qr} alt={url} />}</div>
      <div className="tv-join-text">
        <h1 className="tv-rise" style={vars({ '--i': 1 })}>
          {t('tv.join')}
        </h1>
        <p className="tv-rise" style={vars({ '--i': 2 })}>
          {t('tv.joinSub')}
        </p>
        <p className="tv-join-url tv-rise" style={vars({ '--i': 3 })}>
          {url.replace(/^https?:\/\//, '')}
        </p>
      </div>
    </div>
  )
}
