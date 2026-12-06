import { useEffect } from 'react'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { VStack } from '@astryxdesign/core/VStack'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { Badge } from '@astryxdesign/core/Badge'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { Text } from '@astryxdesign/core/Text'
import { getResults } from '~/lib/api'
import { useI18n } from '~/lib/i18n'
import { QuestionResultCard, VibeDistribution } from '~/components/Results'

const REFRESH_MS = 15000

export const Route = createFileRoute('/p/$slug/results')({
  loader: ({ params }) => getResults({ data: params.slug }),
  head: ({ loaderData }) => ({ meta: loaderData ? [{ title: `${loaderData.survey.title} · ${'📊'}` }] : [] }),
  component: Dashboard,
})

/** Re-run the route loaders periodically while the tab is visible. */
function useLiveRefresh(ms: number) {
  const router = useRouter()
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void router.invalidate()
    }, ms)
    return () => clearInterval(id)
  }, [router, ms])
}

function Dashboard() {
  const { t } = useI18n()
  const results = Route.useLoaderData()
  useLiveRefresh(REFRESH_MS)
  const { survey } = results

  return (
    <div className="ht-page ht-page--wide">
      <VStack gap={5}>
        <VStack gap={2} paddingBlockStart={4}>
          <Text color="secondary">{t('results.title')}</Text>
          <Heading level={1}>🔥 {survey.title}</Heading>
          <HStack gap={3} align="center" wrap="wrap">
            <Badge variant="info" label={t('results.responses', { n: results.responseCount })} />
            <HStack gap={1} align="center">
              <StatusDot variant="success" label={t('results.live')} />
              <Text color="secondary" type="supporting">
                {t('results.live')}
              </Text>
            </HStack>
            <Link to="/p/$slug/tv" params={{ slug: survey.slug }}>
              📺 {t('results.tvMode')}
            </Link>
            {survey.isOpen && (
              <Link to="/p/$slug" params={{ slug: survey.slug }}>
                ✍️ {t('results.answerToo')}
              </Link>
            )}
          </HStack>
        </VStack>
        <div className="ht-grid">
          {results.questions.map((r, i) => (
            <QuestionResultCard key={r.question.id} result={r} index={i} />
          ))}
          {survey.trinityEnabled && <VibeDistribution vibes={results.vibes} />}
        </div>
      </VStack>
    </div>
  )
}
