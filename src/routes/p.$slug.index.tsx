import { useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { VStack } from '@astryxdesign/core/VStack'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { Card } from '@astryxdesign/core/Card'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Button } from '@astryxdesign/core/Button'
import { Banner } from '@astryxdesign/core/Banner'
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList'
import { getGuestSurvey, submitResponse } from '~/lib/api'
import { useI18n } from '~/lib/i18n'
import { VIBE_QUESTIONS } from '~/lib/trinity'
import { QuestionField } from '~/components/QuestionField'
import type { AnswerValue } from '~/lib/types'

export const Route = createFileRoute('/p/$slug/')({
  loader: ({ params }) => getGuestSurvey({ data: params.slug }),
  head: ({ loaderData }) => ({ meta: loaderData ? [{ title: `${loaderData.survey.title} · Hot Takes 🔥` }] : [] }),
  component: GuestPage,
})

function GuestPage() {
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const { survey, myShareIds } = Route.useLoaderData()
  const [name, setName] = useState('')
  const [answers, setAnswers] = useState<Record<number, AnswerValue>>({})
  const [vibeAnswers, setVibeAnswers] = useState<Record<string, string>>({})
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  const blocked = !survey.allowMultiple && myShareIds.length > 0
  const total = survey.questions.length

  const submit = async () => {
    const hasAnswer = Object.keys(answers).length > 0 || Object.keys(vibeAnswers).length > 0
    if (!hasAnswer) return setError(t('guest.answerSomething'))
    setBusy(true)
    setError(undefined)
    try {
      const res = await submitResponse({ data: { slug: survey.slug, name, answers, vibeAnswers } })
      if (!res.ok) {
        setError(res.status === 409 ? t('guest.alreadyAnswered') : t('error.generic'))
        return
      }
      await navigate({ to: '/r/$shareId', params: { shareId: res.shareId }, search: { fresh: true } })
    } catch {
      setError(t('error.generic'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="ht-page">
      <VStack gap={5}>
        <VStack gap={2} paddingBlockStart={4}>
          <Heading level={1}>🔥 {survey.title}</Heading>
          {survey.description && <Text>{survey.description}</Text>}
          <HStack gap={3}>
            <Link to="/p/$slug/results" params={{ slug: survey.slug }}>
              📊 {t('results.title')}
            </Link>
          </HStack>
        </VStack>

        {!survey.isOpen ? (
          <Banner status="info" title={t('guest.closed')} />
        ) : blocked ? (
          <Banner
            status="info"
            title={t('guest.alreadyAnswered')}
            endContent={<Button size="sm" variant="secondary" label={t('guest.seeMine')} href={`/r/${myShareIds[0]}`} />}
          />
        ) : total === 0 && !survey.trinityEnabled ? (
          <Banner status="info" title={t('guest.empty')} />
        ) : (
          <>
            <Text color="secondary">{t('guest.optional')}</Text>
            {survey.questions.map((q, i) => (
              <Card key={q.id} padding={4}>
                <VStack gap={3}>
                  <Text color="secondary" type="supporting">
                    {t('guest.question', { n: i + 1, total })}
                  </Text>
                  <Heading level={2}>
                    {q.prompt}
                  </Heading>
                  <QuestionField
                    question={q}
                    label={q.prompt}
                    value={answers[q.id]}
                    onChange={(v) =>
                      setAnswers((cur) => {
                        const next = { ...cur }
                        if (v === undefined) delete next[q.id]
                        else next[q.id] = v
                        return next
                      })
                    }
                  />
                </VStack>
              </Card>
            ))}

            {survey.trinityEnabled && (
              <Card padding={4} variant="pink">
                <VStack gap={4}>
                  <VStack gap={1}>
                    <Heading level={2}>
                      🚬😈🐭 {t('guest.vibeTitle')}
                    </Heading>
                    <Text>{t('guest.vibeIntro')}</Text>
                  </VStack>
                  {VIBE_QUESTIONS.map((vq) => (
                    <RadioList
                      key={vq.id}
                      label={vq.prompt[lang]}
                      value={vibeAnswers[vq.id] ?? ''}
                      onChange={(v) => setVibeAnswers((cur) => ({ ...cur, [vq.id]: v }))}
                    >
                      {vq.options.map((o) => (
                        <RadioListItem key={o.vibe} value={o.vibe} label={o.label[lang]} />
                      ))}
                    </RadioList>
                  ))}
                </VStack>
              </Card>
            )}

            <Card padding={4}>
              <VStack gap={3}>
                <TextInput
                  label={t('guest.name')}
                  value={name}
                  placeholder={t('guest.namePlaceholder')}
                  onChange={setName}
                  autoComplete="given-name"
                />
                {error && <Banner status="error" title={error} />}
                <Button
                  variant="primary"
                  size="lg"
                  width="100%"
                  label={busy ? t('guest.submitting') : `🔥 ${t('guest.submit')}`}
                  isLoading={busy}
                  onClick={submit}
                />
              </VStack>
            </Card>
          </>
        )}
      </VStack>
    </div>
  )
}
