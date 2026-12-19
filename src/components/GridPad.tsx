import { useRef, type ComponentProps, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { SLIDER_MAX, SLIDER_MID, SLIDER_MIN, type GridConfig, type GridPoint } from '~/lib/types'

/** Position style for a point on the plane; y = 100 is the top edge. */
export function gridPos(p: GridPoint): CSSProperties {
  return { left: `${(p.x / SLIDER_MAX) * 100}%`, top: `${100 - (p.y / SLIDER_MAX) * 100}%` }
}

/** The square plane with its axis labels and crosshair; markers go in as children. */
export function GridPlane({
  config,
  className = '',
  children,
  ...rest
}: {
  config: GridConfig
  className?: string
  children?: ReactNode
} & ComponentProps<'div'>) {
  return (
    <div className="ht-grid-frame">
      {config.yTopLabel && <span className="ht-grid-label ht-grid-label--top">↑ {config.yTopLabel}</span>}
      <div className={'ht-grid ' + className} {...rest}>
        <span className="ht-grid-axis ht-grid-axis--x" aria-hidden />
        <span className="ht-grid-axis ht-grid-axis--y" aria-hidden />
        {children}
      </div>
      {config.yBottomLabel && <span className="ht-grid-label ht-grid-label--bottom">↓ {config.yBottomLabel}</span>}
      {(config.xLeftLabel || config.xRightLabel) && (
        <div className="ht-grid-xlabels">
          <span>← {config.xLeftLabel}</span>
          <span>{config.xRightLabel} →</span>
        </div>
      )}
    </div>
  )
}

const KEY_STEP = 5

/** Guest input: tap or drag anywhere on the plane; arrow keys nudge the point. */
export function GridInput({
  config,
  value,
  onChange,
  label,
}: {
  config: GridConfig
  value: GridPoint | undefined
  onChange: (p: GridPoint) => void
  label: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = ref.current!.getBoundingClientRect()
    const clamp = (n: number) => Math.round(Math.min(SLIDER_MAX, Math.max(SLIDER_MIN, n)))
    onChange({
      x: clamp(((e.clientX - r.left) / r.width) * SLIDER_MAX),
      y: clamp((1 - (e.clientY - r.top) / r.height) * SLIDER_MAX),
    })
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 1 : KEY_STEP
    const cur = value ?? { x: SLIDER_MID, y: SLIDER_MID }
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowDown: [0, -step],
      ArrowUp: [0, step],
    }
    const d = delta[e.key]
    if (!d) return
    e.preventDefault()
    const clamp = (n: number) => Math.min(SLIDER_MAX, Math.max(SLIDER_MIN, n))
    onChange({ x: clamp(cur.x + d[0]), y: clamp(cur.y + d[1]) })
  }

  const describe = (p: GridPoint) =>
    `${config.xLeftLabel || '←'} – ${config.xRightLabel || '→'}: ${p.x}; ${config.yBottomLabel || '↓'} – ${config.yTopLabel || '↑'}: ${p.y}`

  return (
    <GridPlane
      config={config}
      className={'ht-grid--input' + (value ? '' : ' ht-grid--untouched')}
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={SLIDER_MIN}
      aria-valuemax={SLIDER_MAX}
      aria-valuenow={value?.x ?? SLIDER_MID}
      aria-valuetext={value ? describe(value) : undefined}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        fromPointer(e)
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) fromPointer(e)
      }}
      onKeyDown={onKeyDown}
    >
      <span className="ht-marker ht-marker--mine" style={gridPos(value ?? { x: SLIDER_MID, y: SLIDER_MID })} />
    </GridPlane>
  )
}
