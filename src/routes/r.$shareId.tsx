import { createFileRoute, Link } from '@tanstack/react-router'
import { VStack } from '@astryxdesign/core/VStack'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { getIndividual } from '~/lib/api'
import { useI18n } from '~/lib/i18n'
import { QuestionResultCard, VibeHero } from '~/components/Results'
import { ShareButton, useAbsoluteUrl } from '~/components/ShareTools'

export const Route = createFileRoute('/r/$shareId')({
  validateSearch: (s: Record<string, unknown>) => ({ fresh: s.fresh === true || s.fresh === 'true' ? true : undefined }),
  loader: ({ params }) => getIndividual({ data: params.shareId }),
  head: ({ loaderData }) => ({
    meta: loaderData ? [{ title: `${loaderData.name || '🔥'} · ${loaderData.results.survey.title}` }] : [],
  }),
  component: IndividualPage,
})

function IndividualPage() {
  const { t } = useI18n()
  const data = Route.useLoaderData()
  const { fresh } = Route.useSearch()
  const url = useAbsoluteUrl(`/r/${data.shareId}`)
  const { survey } = data.results
  const name = data.name || t('mine.anonymous')

  return (
    <div className="ht-page">
      <VStack gap={5}>
        {fresh && <Banner status="success" title={`🎉 ${t('mine.thanks')}`} />}
        <VStack gap={2} paddingBlockStart={2}>
          <Text color="secondary">{survey.title}</Text>
          <Heading level={1}>{t('mine.title', { name })}</Heading>
          <HStack gap={2} wrap="wrap" align="center">
            <ShareButton url={url} title={t('mine.shareText', { party: survey.title })} label={`📤 ${t('mine.share')}`} />
            <Button variant="secondary" label={`📊 ${t('mine.toDashboard')}`} href={`/p/${survey.slug}/results`} />
          </HStack>
        </VStack>

        {data.vibe && <VibeHero vibe={data.vibe} scores={data.vibeScores} />}

        {data.results.questions.map((r, i) => (
          <QuestionResultCard key={r.question.id} result={r} index={i} mine={data.answers[r.question.id]}
            contribution={data.contributions[r.question.id]}
            showMine
          />
        ))}

        {fresh && survey.allowMultiple && survey.isOpen && (
          <Link to="/p/$slug" params={{ slug: survey.slug }}>
            ↺ {t('mine.again')}
          </Link>
        )}
      </VStack>
    </div>
  )
}
