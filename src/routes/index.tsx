import { useEffect, useState } from 'react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { VStack } from '@astryxdesign/core/VStack'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { Card } from '@astryxdesign/core/Card'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Button } from '@astryxdesign/core/Button'
import { Divider } from '@astryxdesign/core/Divider'
import { Badge } from '@astryxdesign/core/Badge'
import { createSurvey, getSurveySummaries } from '~/lib/api'
import { useI18n } from '~/lib/i18n'
import { loadMyParties, rememberParty } from '~/lib/myParties'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)

  const create = async () => {
    setBusy(true)
    try {
      const { slug, adminKey } = await createSurvey({ data: { title } })
      rememberParty(slug, adminKey)
      await navigate({ to: '/p/$slug/admin', params: { slug }, search: { key: adminKey } })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="ht-page">
      <VStack gap={6}>
        <VStack gap={3} paddingBlock={6}>
          <div className="ht-hero-emoji">🔥🎉🌶️</div>
          <Heading level={1} type="display-2">
            {t('tagline')}
          </Heading>
          <Text color="secondary">
            {t('home.intro')}
          </Text>
        </VStack>

        <Card padding={5}>
          <VStack gap={3}>
            <Heading level={2}>
              {t('home.create')}
            </Heading>
            <TextInput
              label={t('home.title')}
              value={title}
              placeholder={t('home.titlePlaceholder')}
              onChange={setTitle}
              onEnter={create}
            />
            <HStack>
              <Button variant="primary" label={t('home.createButton')} isLoading={busy} onClick={create} />
            </HStack>
          </VStack>
        </Card>

        <MyParties />
      </VStack>
    </div>
  )
}

function MyParties() {
  const { t } = useI18n()
  const [parties, setParties] = useState<{ slug: string; key: string; title: string; responseCount: number }[] | null>(null)

  useEffect(() => {
    const stored = loadMyParties()
    if (!stored.length) return setParties([])
    getSurveySummaries({ data: { items: stored } }).then(setParties, () => setParties([]))
  }, [])

  if (!parties?.length) return null
  return (
    <VStack gap={3}>
      <Divider />
      <Heading level={2}>
        {t('home.myParties')}
      </Heading>
      <Text color="secondary">{t('home.myPartiesHint')}</Text>
      {parties.map((p) => (
        <Card key={p.slug} padding={3}>
          <HStack gap={2} justify="between" align="center">
            <HStack gap={2} align="center">
              <Text weight="semibold">{p.title}</Text>
              <Badge variant="neutral" label={t('results.responses', { n: p.responseCount })} />
            </HStack>
            <Link to="/p/$slug/admin" params={{ slug: p.slug }} search={{ key: p.key }}>
              {t('home.openAdmin')} →
            </Link>
          </HStack>
        </Card>
      ))}
    </VStack>
  )
}
