import { Slider } from '@astryxdesign/core/Slider'
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList'
import { CheckboxList, CheckboxListItem } from '@astryxdesign/core/CheckboxList'
import { TextArea } from '@astryxdesign/core/TextArea'
import { VStack } from '@astryxdesign/core/VStack'
import { Text } from '@astryxdesign/core/Text'
import { useI18n } from '~/lib/i18n'
import { GridInput } from './GridPad'
import {
  SLIDER_MAX,
  SLIDER_MID,
  SLIDER_MIN,
  isGridPoint,
  type AnswerValue,
  type ChoiceConfig,
  type GridConfig,
  type Question,
  type SliderConfig,
  type TextConfig,
} from '~/lib/types'

/** Guest-facing input for one question. `value` undefined = not answered yet. */
export function QuestionField({
  question,
  value,
  onChange,
  label,
}: {
  question: Question
  value: AnswerValue | undefined
  onChange: (v: AnswerValue | undefined) => void
  label: string
}) {
  const { t } = useI18n()
  switch (question.type) {
    case 'slider': {
      const c = question.config as SliderConfig
      const touched = typeof value === 'number'
      return (
        <VStack gap={1}>
          <Slider
            label={label}
            isLabelHidden
            min={SLIDER_MIN}
            max={SLIDER_MAX}
            step={1}
            value={touched ? (value as number) : SLIDER_MID}
            onChange={(v: number) => onChange(v)}
            valueDisplay="none"
          />
          <ScaleLabels config={c} />
          {!touched && (
            <Text color="secondary" type="supporting">
              {t('guest.sliderHint')}
            </Text>
          )}
        </VStack>
      )
    }
    case 'grid': {
      const touched = isGridPoint(value)
      return (
        <VStack gap={2}>
          <GridInput
            config={question.config as GridConfig}
            value={touched ? value : undefined}
            onChange={onChange}
            label={label}
          />
          {!touched && (
            <Text color="secondary" type="supporting">
              {t('guest.gridHint')}
            </Text>
          )}
        </VStack>
      )
    }
    case 'radio': {
      const c = question.config as ChoiceConfig
      return (
        <RadioList label={label} isLabelHidden value={(value as string) ?? ''} onChange={(v) => onChange(v)}>
          {c.options.map((o) => (
            <RadioListItem key={o.id} value={o.id} label={o.label} />
          ))}
        </RadioList>
      )
    }
    case 'checkbox': {
      const c = question.config as ChoiceConfig
      const picked = (value as string[] | undefined) ?? []
      return (
        <CheckboxList
          label={label}
          isLabelHidden
          value={picked}
          onChange={(v) => onChange(v.length ? v : undefined)}
        >
          {c.options.map((o) => (
            <CheckboxListItem key={o.id} value={o.id} label={o.label} />
          ))}
        </CheckboxList>
      )
    }
    case 'text': {
      const c = question.config as TextConfig
      return (
        <TextArea
          label={label}
          isLabelHidden
          value={(value as string) ?? ''}
          placeholder={c.placeholder}
          rows={3}
          maxLength={1000}
          onChange={(v) => onChange(v.trim() ? v : undefined)}
        />
      )
    }
  }
}

export function ScaleLabels({ config }: { config: SliderConfig }) {
  return (
    <div className="ht-scale-labels">
      <span>{config.leftLabel}</span>
      <span>{config.midLabel}</span>
      <span>{config.rightLabel}</span>
    </div>
  )
}
