import { Card } from '@astryxdesign/core/Card'
import { VStack } from '@astryxdesign/core/VStack'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { Badge } from '@astryxdesign/core/Badge'
import { useI18n } from '~/lib/i18n'
import { VIBE_EMOJI } from '~/lib/trinity'
import {
  SLIDER_MAX,
  VIBES,
  isGridPoint,
  type AnswerValue,
  type ChoiceConfig,
  type GridConfig,
  type QuestionResult,
  type SliderConfig,
  type Vibe,
  type VibeScores,
} from '~/lib/types'
import { ScaleLabels } from './QuestionField'
import { GridPlane, gridPos } from './GridPad'

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0)

/**
 * Aggregated result for one question. If `mine` is given (individual share page),
 * the guest's own answer is highlighted against the crowd.
 */
export function QuestionResultCard({
  result,
  index,
  mine,
  showMine = false,
  contribution,
}: {
  result: QuestionResult
  index: number
  mine?: AnswerValue
  showMine?: boolean
  /** Vibe points the guest's answer earned (share page only). */
  contribution?: VibeScores
}) {
  const { t } = useI18n()
  const q = result.question
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack gap={2} justify="between" align="start">
          <Heading level={3}>
            {index + 1}. {q.prompt}
          </Heading>
          <Badge variant="neutral" label={t('results.answers', { n: result.answered })} />
        </HStack>
        {showMine && mine === undefined && <Badge variant="warning" label={t('mine.skipped')} />}
        {result.answered === 0 && !showMine ? (
          <Text color="secondary">{t('results.noAnswers')}</Text>
        ) : (
          <ResultBody result={result} mine={mine} showMine={showMine} />
        )}
        {contribution && (
          <HStack gap={1} wrap="wrap" align="center">
            <Text color="secondary" type="supporting">
              {t('mine.vibeFrom')}:
            </Text>
            {VIBES.filter((v) => contribution[v] > 0).map((v) => (
              <Badge key={v} variant="pink" label={`+${contribution[v]} ${VIBE_EMOJI[v]} ${t(`vibe.${v}`)}`} />
            ))}
          </HStack>
        )}
      </VStack>
    </Card>
  )
}

function ResultBody({ result, mine, showMine }: { result: QuestionResult; mine?: AnswerValue; showMine: boolean }) {
  const { t } = useI18n()
  const q = result.question
  if (q.type === 'slider') {
    const hist = result.histogram ?? []
    const max = Math.max(1, ...hist)
    return (
      <VStack gap={2}>
        {!showMine && (
          <div className="ht-histogram" aria-hidden>
            {hist.map((n, i) => (
              <div key={i} style={{ height: `${(n / max) * 100}%` }} title={String(n)} />
            ))}
          </div>
        )}
        <div className="ht-track">
          {result.average !== undefined && (
            <span
              className="ht-marker"
              style={{ left: `${(result.average / SLIDER_MAX) * 100}%` }}
              title={`${t('results.average')}: ${Math.round(result.average)}`}
            />
          )}
          {showMine && typeof mine === 'number' && (
            <span className="ht-marker ht-marker--mine" style={{ left: `${(mine / SLIDER_MAX) * 100}%` }} title={t('mine.you')} />
          )}
        </div>
        <ScaleLabels config={q.config as SliderConfig} />
        <HStack gap={2} wrap="wrap">
          {result.average !== undefined && <Badge variant="info" label={`● ${showMine ? t('mine.crowd') : t('results.average')}`} />}
          {showMine && typeof mine === 'number' && <Badge variant="orange" label={`● ${t('mine.you')}`} />}
        </HStack>
      </VStack>
    )
  }

  if (q.type === 'grid') {
    const avg = result.averagePoint
    const me = showMine && isGridPoint(mine) ? mine : undefined
    return (
      <VStack gap={2}>
        <GridPlane config={q.config as GridConfig} className="ht-grid--result" role="img" aria-label={q.prompt}>
          {(result.points ?? []).map((p, i) => (
            <span key={i} className="ht-grid-dot" style={gridPos(p)} />
          ))}
          {avg && (
            <span
              className="ht-marker"
              style={gridPos(avg)}
              title={`${t('results.average')}: ${Math.round(avg.x)} / ${Math.round(avg.y)}`}
            />
          )}
          {me && <span className="ht-marker ht-marker--mine" style={gridPos(me)} title={t('mine.you')} />}
        </GridPlane>
        <HStack gap={2} wrap="wrap">
          {avg && <Badge variant="info" label={`● ${showMine ? t('mine.crowd') : t('results.average')}`} />}
          {me && <Badge variant="orange" label={`● ${t('mine.you')}`} />}
        </HStack>
      </VStack>
    )
  }

  if (q.type === 'radio' || q.type === 'checkbox') {
    const counts = result.counts ?? {}
    const myIds = new Set(Array.isArray(mine) ? mine : typeof mine === 'string' ? [mine] : [])
    const options = [...(q.config as ChoiceConfig).options]
    if (!showMine) options.sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0))
    return (
      <VStack gap={3}>
        {options.map((o) => {
          const n = counts[o.id] ?? 0
          const p = pct(n, result.answered)
          const isMine = myIds.has(o.id)
          return (
            <VStack key={o.id} gap={1}>
              <HStack gap={2} justify="between">
                <Text weight={isMine ? 'bold' : 'normal'}>
                  {isMine ? '👉 ' : ''}
                  {o.label}
                </Text>
                <Text color="secondary" hasTabularNumbers>
                  {p}% · {n}
                </Text>
              </HStack>
              <div className={'ht-bar' + (isMine ? ' ht-bar--mine' : '')} role="presentation">
                <span style={{ width: `${p}%` }} />
              </div>
            </VStack>
          )
        })}
        {showMine && q.type === 'radio' && typeof mine === 'string' && (
          <Text color="secondary">{t('mine.agree', { pct: pct(counts[mine] ?? 0, result.answered) })}</Text>
        )}
      </VStack>
    )
  }

  // text
  if (showMine) {
    return typeof mine === 'string' ? <blockquote className="ht-quote">{mine}</blockquote> : null
  }
  return (
    <div className="ht-quotes">
      {(result.texts ?? []).map((txt, i) => (
        <blockquote key={i} className="ht-quote">
          {txt}
        </blockquote>
      ))}
    </div>
  )
}

export function VibeDistribution({ vibes }: { vibes: VibeScores }) {
  const { t } = useI18n()
  const total = vibes.atzig + vibes.fotzig + vibes.mausig
  return (
    <Card padding={4}>
      <VStack gap={3}>
        <Heading level={3}>
          {t('results.vibes')}
        </Heading>
        {total === 0 ? (
          <Text color="secondary">{t('results.noAnswers')}</Text>
        ) : (
          VIBES.map((v) => (
            <VStack key={v} gap={1}>
              <HStack gap={2} justify="between">
                <Text weight="semibold">
                  {VIBE_EMOJI[v]} {t(`vibe.${v}`)}
                </Text>
                <Text color="secondary" hasTabularNumbers>
                  {pct(vibes[v], total)}% · {vibes[v]}
                </Text>
              </HStack>
              <div className="ht-bar" role="presentation">
                <span style={{ width: `${pct(vibes[v], total)}%` }} />
              </div>
            </VStack>
          ))
        )}
      </VStack>
    </Card>
  )
}

export function VibeHero({ vibe, scores }: { vibe: Vibe; scores: VibeScores | null }) {
  const { t } = useI18n()
  const total = scores ? scores.atzig + scores.fotzig + scores.mausig : 0
  return (
    <Card padding={5} variant="muted">
      <VStack gap={2} align="center">
        <Text color="secondary">{t('mine.yourVibe')}</Text>
        <div className="ht-vibe-big">{VIBE_EMOJI[vibe]}</div>
        <Heading level={2}>{t(`vibe.${vibe}`)}</Heading>
        <Text justify="center">{t(`vibe.${vibe}.desc`)}</Text>
        {scores && total > 0 && (
          <HStack gap={2} wrap="wrap" justify="center">
            {VIBES.map((v) => (
              <Badge key={v} variant={v === vibe ? 'pink' : 'neutral'} label={`${VIBE_EMOJI[v]} ${pct(scores[v], total)}%`} />
            ))}
          </HStack>
        )}
      </VStack>
    </Card>
  )
}
