import { useEffect, useState } from 'react'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { VStack } from '@astryxdesign/core/VStack'
import { HStack } from '@astryxdesign/core/HStack'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { Card } from '@astryxdesign/core/Card'
import { TextInput } from '@astryxdesign/core/TextInput'
import { TextArea } from '@astryxdesign/core/TextArea'
import { Button } from '@astryxdesign/core/Button'
import { Switch } from '@astryxdesign/core/Switch'
import { Banner } from '@astryxdesign/core/Banner'
import { Badge } from '@astryxdesign/core/Badge'
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Spinner } from '@astryxdesign/core/Spinner'
import {
  deleteQuestion,
  getAdminSurvey,
  importWhiteboard,
  moveQuestion,
  resetResponses,
  saveQuestion,
  updateSurvey,
} from '~/lib/api'
import { useI18n, type MessageKey, type Translate } from '~/lib/i18n'
import type { WhiteboardDraft } from '~/lib/whiteboard.server'
import { rememberParty } from '~/lib/myParties'
import { CopyLink, QrCode, useAbsoluteUrl } from '~/components/ShareTools'
import { VIBE_EMOJI, emptyScores, questionHasVibes, sanitizeWeights } from '~/lib/trinity'
import {
  QUESTION_TYPES,
  VIBES,
  VIBE_WEIGHT_MAX,
  type AdminSurvey,
  type ChoiceConfig,
  type ChoiceOption,
  type GridConfig,
  type Question,
  type QuestionType,
  type SliderConfig,
  type TextConfig,
  type VibeScores,
} from '~/lib/types'
import { ErrorView } from './__root'

export const Route = createFileRoute('/p/$slug/admin')({
  validateSearch: (s: Record<string, unknown>) => ({ key: typeof s.key === 'string' ? s.key : '' }),
  loaderDeps: ({ search }) => ({ key: search.key }),
  loader: ({ params, deps }) => getAdminSurvey({ data: { slug: params.slug, key: deps.key } }),
  head: () => ({ meta: [{ name: 'robots', content: 'noindex' }] }),
  component: AdminPage,
})

function AdminPage() {
  const { t } = useI18n()
  const { survey } = Route.useLoaderData()
  const { key } = Route.useSearch()

  useEffect(() => {
    if (survey) rememberParty(survey.slug, key)
  }, [survey, key])

  if (!survey) return <ErrorView message={t('admin.notFound')} emoji="🔒" />

  return (
    <div className="ht-page">
      <VStack gap={5}>
        <VStack gap={2}>
          <Text color="secondary">{t('admin.title')}</Text>
          <Heading level={1}>{survey.title}</Heading>
          <HStack gap={2}>
            <Badge variant={survey.isOpen ? 'success' : 'neutral'} label={t('admin.responses', { n: survey.responseCount })} />
          </HStack>
        </VStack>
        <Banner status="warning" title={t('admin.secretWarning')} />
        <ShareCard survey={survey} />
        <SettingsCard survey={survey} adminKey={key} />
        <QuestionsCard survey={survey} adminKey={key} />
        <DangerZone survey={survey} adminKey={key} />
      </VStack>
    </div>
  )
}

function ShareCard({ survey }: { survey: AdminSurvey }) {
  const { t } = useI18n()
  const guestUrl = useAbsoluteUrl(`/p/${survey.slug}`)
  const dashboardUrl = useAbsoluteUrl(`/p/${survey.slug}/results`)
  const tvUrl = useAbsoluteUrl(`/p/${survey.slug}/tv`)
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <Heading level={2}>
          {t('admin.share')}
        </Heading>
        <Text color="secondary">{t('admin.shareHint')}</Text>
        <HStack gap={5} wrap="wrap" align="start">
          <QrCode url={guestUrl} fileName={`hottakes-${survey.slug}.png`} />
          <VStack gap={3}>
            <CopyLink label={t('admin.guestLink')} url={guestUrl} />
            <CopyLink label={t('admin.dashboardLink')} url={dashboardUrl} />
            <CopyLink label={t('admin.tvLink')} url={tvUrl} />
          </VStack>
        </HStack>
      </VStack>
    </Card>
  )
}

function SettingsCard({ survey, adminKey }: { survey: AdminSurvey; adminKey: string }) {
  const { t } = useI18n()
  const router = useRouter()
  const [title, setTitle] = useState(survey.title)
  const [description, setDescription] = useState(survey.description)
  const [saved, setSaved] = useState(false)

  const patch = async (p: Record<string, unknown>) => {
    await updateSurvey({ data: { slug: survey.slug, key: adminKey, ...p } })
    await router.invalidate()
  }

  return (
    <Card padding={5}>
      <VStack gap={4}>
        <Heading level={2}>
          {t('admin.settings')}
        </Heading>
        <TextInput label={t('admin.partyTitle')} value={title} onChange={setTitle} />
        <TextArea label={t('admin.description')} value={description} onChange={setDescription} rows={2} isOptional />
        <HStack gap={2} align="center">
          <Button
            variant="secondary"
            label={t('admin.save')}
            clickAction={async () => {
              await patch({ title, description })
              setSaved(true)
              setTimeout(() => setSaved(false), 1500)
            }}
          />
          {saved && <Text color="secondary">✓ {t('admin.saved')}</Text>}
        </HStack>
        <Switch label={t('admin.isOpen')} value={survey.isOpen} changeAction={(v) => patch({ isOpen: v })} />
        <Switch
          label={t('admin.allowMultiple')}
          description={t('admin.allowMultipleHint')}
          value={survey.allowMultiple}
          changeAction={(v) => patch({ allowMultiple: v })}
        />
        <Switch
          label={`${t('admin.trinity')} 🚬😈🐭`}
          description={t('admin.trinityHint')}
          value={survey.trinityEnabled}
          changeAction={(v) => patch({ trinityEnabled: v })}
        />
      </VStack>
    </Card>
  )
}

function QuestionsCard({ survey, adminKey }: { survey: AdminSurvey; adminKey: string }) {
  const { t } = useI18n()
  const router = useRouter()
  const [editingId, setEditingId] = useState<number | 'new' | null>(null)
  const [importing, setImporting] = useState(false)
  const base = { slug: survey.slug, key: adminKey }

  return (
    <Card padding={5}>
      <VStack gap={4}>
        <Heading level={2}>
          {t('admin.questions')}
        </Heading>
        {survey.questions.length === 0 && <Text color="secondary">{t('admin.noQuestions')}</Text>}
        {survey.trinityEnabled && survey.questions.length > 0 && !survey.questions.some(questionHasVibes) && (
          <Banner status="warning" title={t('admin.vibeNoWeights')} />
        )}
        {survey.questions.map((q, i) =>
          editingId === q.id ? (
            <QuestionEditor
              key={q.id}
              initial={q}
              vibeEnabled={survey.trinityEnabled}
              onCancel={() => setEditingId(null)}
              onSave={async (draft) => {
                await saveQuestion({ data: { ...base, question: { ...draft, id: q.id } } })
                setEditingId(null)
                await router.invalidate()
              }}
            />
          ) : (
            <Card key={q.id} padding={3} variant="muted">
              <HStack gap={2} justify="between" align="center" wrap="wrap">
                <VStack gap={1}>
                  <Text weight="semibold">
                    {i + 1}. {q.prompt}
                  </Text>
                  <HStack gap={1}>
                    <Badge variant="neutral" label={t(`admin.type.${q.type}`)} />
                    {survey.trinityEnabled && questionHasVibes(q) && (
                      <Badge variant="pink" label={`🚬😈🐭 ${t('admin.vibeCounts')}`} />
                    )}
                  </HStack>
                </VStack>
                <HStack gap={1}>
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t('admin.moveUp')}
                    isIconOnly
                    icon="↑"
                    isDisabled={i === 0}
                    clickAction={async () => {
                      await moveQuestion({ data: { ...base, id: q.id, direction: 'up' } })
                      await router.invalidate()
                    }}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t('admin.moveDown')}
                    isIconOnly
                    icon="↓"
                    isDisabled={i === survey.questions.length - 1}
                    clickAction={async () => {
                      await moveQuestion({ data: { ...base, id: q.id, direction: 'down' } })
                      await router.invalidate()
                    }}
                  />
                  <Button size="sm" variant="secondary" label={t('admin.edit')} onClick={() => setEditingId(q.id)} />
                  <Button
                    size="sm"
                    variant="destructive"
                    label={t('admin.delete')}
                    clickAction={async () => {
                      if (!confirm(t('admin.confirmDelete'))) return
                      await deleteQuestion({ data: { ...base, id: q.id } })
                      await router.invalidate()
                    }}
                  />
                </HStack>
              </HStack>
            </Card>
          ),
        )}
        {editingId === 'new' ? (
          <QuestionEditor
            vibeEnabled={survey.trinityEnabled}
            onCancel={() => setEditingId(null)}
            onSave={async (draft) => {
              await saveQuestion({ data: { ...base, question: draft } })
              setEditingId(null)
              await router.invalidate()
            }}
          />
        ) : importing ? (
          <WhiteboardImport survey={survey} adminKey={adminKey} onClose={() => setImporting(false)} />
        ) : (
          <HStack gap={2} wrap="wrap">
            <Button variant="primary" label={`+ ${t('admin.addQuestion')}`} onClick={() => setEditingId('new')} />
            <Button variant="secondary" label={`📸 ${t('whiteboard.open')}`} onClick={() => setImporting(true)} />
          </HStack>
        )}
      </VStack>
    </Card>
  )
}

interface Draft {
  type: QuestionType
  prompt: string
  slider: SliderConfig
  grid: GridConfig
  options: ChoiceOption[]
  placeholder: string
}

let tmpCounter = 0
const tmpOption = (): ChoiceOption => ({ id: `new${++tmpCounter}`, label: '' })

function draftFrom(q: Question | undefined, t: Translate): Draft {
  return {
    type: q?.type ?? 'slider',
    prompt: q?.prompt ?? '',
    slider:
      q?.type === 'slider'
        ? (q.config as SliderConfig)
        : { leftLabel: t('admin.leftDefault'), midLabel: t('admin.midDefault'), rightLabel: t('admin.rightDefault') },
    grid:
      q?.type === 'grid'
        ? (q.config as GridConfig)
        : { xLeftLabel: '', xRightLabel: '', yBottomLabel: '', yTopLabel: '' },
    options:
      q && (q.type === 'radio' || q.type === 'checkbox') ? (q.config as ChoiceConfig).options : [tmpOption(), tmpOption()],
    placeholder: q?.type === 'text' ? (q.config as TextConfig).placeholder : '',
  }
}

function QuestionEditor({
  initial,
  vibeEnabled,
  onSave,
  onCancel,
}: {
  initial?: Question
  vibeEnabled: boolean
  onSave: (q: { type: QuestionType; prompt: string; config: unknown }) => Promise<void>
  onCancel: () => void
}) {
  const { t } = useI18n()
  const [d, setD] = useState(() => draftFrom(initial, t))
  const [error, setError] = useState<string>()
  const update = (p: Partial<Draft>) => setD((cur) => ({ ...cur, ...p }))
  const setOption = (i: number, p: Partial<ChoiceOption>) =>
    update({ options: d.options.map((o, j) => (j === i ? { ...o, ...p } : o)) })

  const save = async () => {
    if (!d.prompt.trim()) return setError(t('admin.promptRequired'))
    const isChoice = d.type === 'radio' || d.type === 'checkbox'
    const options = d.options.filter((o) => o.label.trim())
    if (isChoice && options.length < 2) return setError(t('admin.minOptions'))
    setError(undefined)
    const config =
      d.type === 'slider'
        ? d.slider
        : d.type === 'grid'
          ? d.grid
          : isChoice
          ? { options: options.map((o) => ({ ...o, id: o.id.startsWith('new') ? undefined : o.id })) }
          : { placeholder: d.placeholder }
    await onSave({ type: d.type, prompt: d.prompt, config })
  }

  return (
    <Card padding={4} variant="muted">
      <VStack gap={4}>
        <Heading level={3}>
          {initial ? t('admin.editQuestion') : t('admin.addQuestion')}
        </Heading>
        <RadioList
          label={t('admin.type')}
          orientation="horizontal"
          value={d.type}
          onChange={(v) => update({ type: v as QuestionType })}
        >
          {QUESTION_TYPES.map((type) => (
            <RadioListItem key={type} value={type} label={t(`admin.type.${type}`)} />
          ))}
        </RadioList>
        <TextArea
          label={t('admin.prompt')}
          value={d.prompt}
          placeholder={t('admin.promptPlaceholder')}
          rows={2}
          onChange={(prompt) => update({ prompt })}
          hasAutoFocus
        />

        {d.type === 'slider' && (
          <HStack gap={2} wrap="wrap">
            {(['leftLabel', 'midLabel', 'rightLabel'] as const).map((k) => (
              <TextInput
                key={k}
                label={t(`admin.${k}`)}
                value={d.slider[k]}
                onChange={(v) => update({ slider: { ...d.slider, [k]: v } })}
              />
            ))}
          </HStack>
        )}

        {d.type === 'slider' && vibeEnabled && (
          <VStack gap={2}>
            <Text weight="semibold">🚬😈🐭 {t('admin.vibePoints')}</Text>
            <Text color="secondary" type="supporting">
              {t('admin.vibeSliderHint')}
            </Text>
            <VibeWeights
              label={t('admin.vibeLeftEnd', { label: d.slider.leftLabel || '←' })}
              value={d.slider.vibesLeft}
              onChange={(vibesLeft) => update({ slider: { ...d.slider, vibesLeft } })}
            />
            <VibeWeights
              label={t('admin.vibeRightEnd', { label: d.slider.rightLabel || '→' })}
              value={d.slider.vibesRight}
              onChange={(vibesRight) => update({ slider: { ...d.slider, vibesRight } })}
            />
          </VStack>
        )}

        {d.type === 'grid' && (
          <VStack gap={2}>
            <Text color="secondary" type="supporting">
              {t('admin.gridHint')}
            </Text>
            <HStack gap={2} wrap="wrap">
              {(['xLeftLabel', 'xRightLabel'] as const).map((k) => (
                <TextInput
                  key={k}
                  label={t(`admin.${k}`)}
                  placeholder={t(`admin.${k}Example`)}
                  value={d.grid[k]}
                  onChange={(v) => update({ grid: { ...d.grid, [k]: v } })}
                />
              ))}
            </HStack>
            <HStack gap={2} wrap="wrap">
              {(['yBottomLabel', 'yTopLabel'] as const).map((k) => (
                <TextInput
                  key={k}
                  label={t(`admin.${k}`)}
                  placeholder={t(`admin.${k}Example`)}
                  value={d.grid[k]}
                  onChange={(v) => update({ grid: { ...d.grid, [k]: v } })}
                />
              ))}
            </HStack>
          </VStack>
        )}

        {d.type === 'grid' && vibeEnabled && (
          <VStack gap={2}>
            <Text weight="semibold">🚬😈🐭 {t('admin.vibePoints')}</Text>
            <Text color="secondary" type="supporting">
              {t('admin.vibeGridHint')}
            </Text>
            {(
              [
                ['vibesLeft', 'admin.vibeLeftEnd', d.grid.xLeftLabel || '←'],
                ['vibesRight', 'admin.vibeRightEnd', d.grid.xRightLabel || '→'],
                ['vibesBottom', 'admin.vibeBottomEnd', d.grid.yBottomLabel || '↓'],
                ['vibesTop', 'admin.vibeTopEnd', d.grid.yTopLabel || '↑'],
              ] as const
            ).map(([k, key, label]) => (
              <VibeWeights
                key={k}
                label={t(key, { label })}
                value={d.grid[k]}
                onChange={(v) => update({ grid: { ...d.grid, [k]: v } })}
              />
            ))}
          </VStack>
        )}

        {(d.type === 'radio' || d.type === 'checkbox') && (
          <VStack gap={2}>
            <Text weight="semibold">{t('admin.options')}</Text>
            {vibeEnabled && (
              <Text color="secondary" type="supporting">
                🚬😈🐭 {t('admin.vibePointsHint')}
              </Text>
            )}
            {d.options.map((o, i) => (
              <VStack key={o.id} gap={1}>
              <HStack gap={2} align="end">
                <TextInput
                  label={t('admin.option', { n: i + 1 })}
                  isLabelHidden
                  placeholder={t('admin.option', { n: i + 1 })}
                  value={o.label}
                  onChange={(v) => setOption(i, { label: v })}
                  onEnter={() => i === d.options.length - 1 && update({ options: [...d.options, tmpOption()] })}
                  width="100%"
                />
                <Button
                  variant="ghost"
                  label={t('admin.removeOption')}
                  isIconOnly
                  icon="✕"
                  isDisabled={d.options.length <= 2}
                  onClick={() => update({ options: d.options.filter((_, j) => j !== i) })}
                />
              </HStack>
              {vibeEnabled && (
                <VibeWeights
                  label={`${t('admin.vibePoints')}: ${o.label || t('admin.option', { n: i + 1 })}`}
                  value={o.vibes}
                  onChange={(vibes) => setOption(i, { vibes })}
                />
              )}
              </VStack>
            ))}
            <HStack>
              <Button
                size="sm"
                variant="secondary"
                label={`+ ${t('admin.addOption')}`}
                onClick={() => update({ options: [...d.options, tmpOption()] })}
              />
            </HStack>
          </VStack>
        )}

        {d.type === 'text' && vibeEnabled && (
          <Text color="secondary" type="supporting">
            {t('admin.vibeTextHint')}
          </Text>
        )}

        {d.type === 'text' && (
          <TextInput
            label={t('admin.placeholder')}
            isOptional
            value={d.placeholder}
            onChange={(placeholder) => update({ placeholder })}
          />
        )}

        {error && <Banner status="error" title={error} />}
        <HStack gap={2}>
          <Button variant="primary" label={t('admin.save')} clickAction={save} />
          <Button variant="ghost" label={t('admin.cancel')} onClick={onCancel} />
        </HStack>
      </VStack>
    </Card>
  )
}

/** Downscale a photo so it stays well under the API's 5 MB image limit and uploads fast. */
async function photoToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}

function draftSummary(d: WhiteboardDraft): string {
  if (d.type === 'slider') {
    const c = d.config as SliderConfig
    return [c.leftLabel, c.midLabel, c.rightLabel].filter(Boolean).join(' · ')
  }
  if (d.type === 'grid') {
    const c = d.config as GridConfig
    return [c.xLeftLabel, c.xRightLabel, c.yBottomLabel, c.yTopLabel].filter(Boolean).join(' · ')
  }
  if (d.type === 'radio' || d.type === 'checkbox') return (d.config as ChoiceConfig).options.map((o) => o.label).join(' · ')
  return (d.config as TextConfig).placeholder
}

/** Strip the temporary option ids so the server assigns real ones. */
function withoutTmpIds(d: WhiteboardDraft): WhiteboardDraft {
  if (d.type !== 'radio' && d.type !== 'checkbox') return d
  const options = (d.config as ChoiceConfig).options.map((o) => ({ ...o, id: o.id.startsWith('new') ? undefined : o.id }))
  return { ...d, config: { options } as unknown as ChoiceConfig }
}

function WhiteboardImport({
  survey,
  adminKey,
  onClose,
}: {
  survey: AdminSurvey
  adminKey: string
  onClose: () => void
}) {
  const { t, lang } = useI18n()
  const router = useRouter()
  const [preview, setPreview] = useState<string>()
  const [drafts, setDrafts] = useState<WhiteboardDraft[]>()
  const [editing, setEditing] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  const errorText = (msg: string) => (msg.startsWith('whiteboard.') ? t(msg as MessageKey) : t('whiteboard.failed'))

  const read = async (file: File | undefined) => {
    if (!file) return
    setError(undefined)
    setDrafts(undefined)
    setEditing(null)
    let image: string
    try {
      image = await photoToDataUrl(file)
    } catch {
      return setError(t('whiteboard.badImage'))
    }
    setPreview(image)
    setBusy(true)
    try {
      const res = await importWhiteboard({ data: { slug: survey.slug, key: adminKey, image, lang } })
      if (res.ok) setDrafts(res.drafts)
      else setError(errorText(res.error))
    } catch {
      setError(t('whiteboard.failed'))
    } finally {
      setBusy(false)
    }
  }

  const addAll = async () => {
    if (!drafts) return
    for (const d of drafts) {
      await saveQuestion({ data: { slug: survey.slug, key: adminKey, question: withoutTmpIds(d) } })
    }
    await router.invalidate()
    onClose()
  }

  return (
    <Card padding={4} variant="muted">
      <VStack gap={4}>
        <Heading level={3}>📸 {t('whiteboard.title')}</Heading>
        <Text color="secondary">{t('whiteboard.hint')}</Text>

        {!busy && (
          <label className="ht-file-pick">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                void read(e.target.files?.[0])
                e.target.value = ''
              }}
            />
            <span>{preview ? t('whiteboard.another') : t('whiteboard.pick')}</span>
          </label>
        )}

        {preview && <img src={preview} alt="" className="ht-whiteboard-preview" />}

        {busy && (
          <HStack gap={2} align="center">
            <Spinner size="lg" />
            <Text color="secondary">{t('whiteboard.reading')}</Text>
          </HStack>
        )}

        {error && <Banner status="error" title={error} />}

        {drafts && drafts.length === 0 && <Banner status="warning" title={t('whiteboard.none')} />}

        {drafts && drafts.length > 0 && (
          <VStack gap={2}>
            <Text>{t('whiteboard.found', { n: drafts.length })}</Text>
            {drafts.map((d, i) =>
              editing === i ? (
                <QuestionEditor
                  key={i}
                  initial={{ id: -1, position: i, ...d }}
                  vibeEnabled={survey.trinityEnabled}
                  onCancel={() => setEditing(null)}
                  onSave={async (q) => {
                    const config =
                      q.type === 'radio' || q.type === 'checkbox'
                        ? {
                            options: (q.config as ChoiceConfig).options.map((o, j) => ({ ...o, id: o.id ?? `newwb${j}` })),
                          }
                        : q.config
                    setDrafts(drafts.map((x, j) => (j === i ? ({ ...q, config } as WhiteboardDraft) : x)))
                    setEditing(null)
                  }}
                />
              ) : (
                <Card key={i} padding={3}>
                  <HStack gap={2} justify="between" align="center" wrap="wrap">
                    <VStack gap={1}>
                      <Text weight="semibold">{d.prompt}</Text>
                      <HStack gap={2} align="center" wrap="wrap">
                        <Badge variant="neutral" label={t(`admin.type.${d.type}`)} />
                        <Text type="supporting" color="secondary">
                          {draftSummary(d)}
                        </Text>
                      </HStack>
                    </VStack>
                    <HStack gap={1}>
                      <Button size="sm" variant="secondary" label={t('admin.edit')} onClick={() => setEditing(i)} />
                      <Button
                        size="sm"
                        variant="ghost"
                        label={t('admin.delete')}
                        isIconOnly
                        icon="✕"
                        onClick={() => setDrafts(drafts.filter((_, j) => j !== i))}
                      />
                    </HStack>
                  </HStack>
                </Card>
              ),
            )}
          </VStack>
        )}

        <HStack gap={2}>
          {drafts && drafts.length > 0 && (
            <Button
              variant="primary"
              label={t('whiteboard.addAll', { n: drafts.length })}
              isDisabled={editing !== null}
              clickAction={addAll}
            />
          )}
          <Button variant="ghost" label={t('admin.cancel')} onClick={onClose} isDisabled={busy} />
        </HStack>
      </VStack>
    </Card>
  )
}

/** Three 0–5 point inputs, one per vibe. `undefined` means "no points". */
function VibeWeights({
  label,
  value,
  onChange,
}: {
  label: string
  value: VibeScores | undefined
  onChange: (v: VibeScores | undefined) => void
}) {
  const { t } = useI18n()
  const current = value ?? emptyScores()
  return (
    <div role="group" aria-label={label}>
      <HStack gap={2} align="end" wrap="wrap">
        <Text type="supporting" color="secondary">
          {label}
        </Text>
        {VIBES.map((v) => (
          <NumberInput
            key={v}
            label={`${VIBE_EMOJI[v]} ${t(`vibe.${v}`)}`}
            size="sm"
            width={96}
            min={0}
            max={VIBE_WEIGHT_MAX}
            step={1}
            value={current[v]}
            onChange={(n: number) => onChange(sanitizeWeights({ ...current, [v]: n }))}
          />
        ))}
      </HStack>
    </div>
  )
}

function DangerZone({ survey, adminKey }: { survey: AdminSurvey; adminKey: string }) {
  const { t } = useI18n()
  const router = useRouter()
  if (survey.responseCount === 0) return null
  return (
    <HStack>
      <Button
        variant="destructive"
        label={t('admin.resetResponses')}
        clickAction={async () => {
          if (!confirm(t('admin.confirmReset'))) return
          await resetResponses({ data: { slug: survey.slug, key: adminKey } })
          await router.invalidate()
        }}
      />
    </HStack>
  )
}
