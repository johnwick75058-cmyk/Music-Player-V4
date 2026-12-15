import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'

export interface DrumColumnOption {
  value: number
  label: string
}

interface AppleDrumColumnProps {
  ariaLabel: string
  options: DrumColumnOption[]
  value: number
  unit?: string
  onChange: (value: number) => void
}

const ITEM_HEIGHT = 40
const VISIBLE_ROWS = 5
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ROWS
const END_PADDING = ITEM_HEIGHT * 2

function AppleDrumColumn({
  ariaLabel,
  options,
  value,
  unit,
  onChange,
}: AppleDrumColumnProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const rafRef = useRef<number | null>(null)
  const settleTimerRef = useRef<number | null>(null)
  const suppressEmitUntilRef = useRef(0)
  const lastEmittedRef = useRef(value)
  const hasMountedRef = useRef(false)

  const pointerDragRef = useRef({
    active: false,
    didDrag: false,
    pointerId: -1,
    startY: 0,
    startScrollTop: 0,
  })

  const applyDrumTransforms = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const centerIdx = el.scrollTop / ITEM_HEIGHT

    for (let i = 0; i < options.length; i++) {
      const btn = itemRefs.current[i]
      if (!btn) continue
      const diff = i - centerIdx
      const clamped = Math.max(-2.6, Math.min(2.6, diff))
      const absD = Math.abs(clamped)
      const rotateX = -clamped * 24
      const scale = Math.max(0.72, 1 - absD * 0.1)
      const opacity = Math.max(0.18, 1 - absD * 0.34)
      const yComp = clamped * Math.min(2.5, absD * 1.1) * -1

      btn.style.transform = `perspective(520px) translate3d(0, ${yComp.toFixed(2)}px, 0) rotateX(${rotateX.toFixed(2)}deg) scale(${scale.toFixed(4)})`
      btn.style.opacity = opacity.toFixed(3)
      btn.style.color = absD < 0.45 ? 'rgba(255, 255, 255, 0.98)' : 'rgba(255, 255, 255, 0.65)'
    }
  }, [options.length])

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )

  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const targetTop = selectedIndex * ITEM_HEIGHT
    if (!hasMountedRef.current) {
      hasMountedRef.current = true
      lastEmittedRef.current = value
      el.scrollTop = targetTop
    } else if (Math.abs(el.scrollTop - targetTop) > 1.5 && !pointerDragRef.current.active) {
      suppressEmitUntilRef.current = performance.now() + 420
      lastEmittedRef.current = value
      el.scrollTo({
        top: targetTop,
        behavior: 'smooth',
      })
    }
    applyDrumTransforms()
  }, [selectedIndex, value, applyDrumTransforms])

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current)
    }
  }, [])

  const emitNearest = useCallback(() => {
    const el = scrollRef.current
    if (!el || options.length === 0) return
    const idx = Math.max(0, Math.min(options.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT)))
    const nextVal = options[idx].value
    if (nextVal !== lastEmittedRef.current) {
      lastEmittedRef.current = nextVal
      onChange(nextVal)
    }
  }, [options, onChange])

  const handleScroll = () => {
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null
        applyDrumTransforms()
      })
    }

    if (performance.now() < suppressEmitUntilRef.current) return

    emitNearest()
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current)
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null
      const el = scrollRef.current
      if (!el || pointerDragRef.current.active) return
      const idx = Math.max(0, Math.min(options.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT)))
      const snappedTop = idx * ITEM_HEIGHT
      if (Math.abs(el.scrollTop - snappedTop) > 1) {
        suppressEmitUntilRef.current = performance.now() + 180
        el.scrollTo({ top: snappedTop, behavior: 'smooth' })
      }
      emitNearest()
    }, 95)
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || e.button !== 0) return
    const el = scrollRef.current
    if (!el) return
    pointerDragRef.current = {
      active: true,
      didDrag: false,
      pointerId: e.pointerId,
      startY: e.clientY,
      startScrollTop: el.scrollTop,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = pointerDragRef.current
    const el = scrollRef.current
    if (!drag.active || e.pointerId !== drag.pointerId || !el) return
    const dy = e.clientY - drag.startY
    if (Math.abs(dy) > 4) drag.didDrag = true
    el.scrollTop = drag.startScrollTop - dy
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = pointerDragRef.current
    const el = scrollRef.current
    if (!drag.active || e.pointerId !== drag.pointerId || !el) return
    drag.active = false
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
    } catch {
      // Ignore release errors
    }

    if (drag.didDrag) {
      const idx = Math.max(0, Math.min(options.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT)))
      el.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' })
      emitNearest()
      window.setTimeout(() => {
        pointerDragRef.current.didDrag = false
      }, 60)
    }
  }

  return (
    <div className="relative flex flex-1 items-center justify-center">
      <div
        ref={scrollRef}
        role="listbox"
        aria-label={ariaLabel}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          height: WHEEL_HEIGHT,
          paddingTop: END_PADDING,
          paddingBottom: END_PADDING,
          WebkitMaskImage:
            'linear-gradient(180deg, transparent 0%, #000 22%, #000 78%, transparent 100%)',
          maskImage:
            'linear-gradient(180deg, transparent 0%, #000 22%, #000 78%, transparent 100%)',
        }}
        className="no-scrollbar relative z-10 w-full cursor-grab snap-y snap-mandatory overflow-y-auto active:cursor-grabbing"
      >
        {options.map((opt, idx) => (
          <button
            key={opt.value}
            ref={(el) => {
              itemRefs.current[idx] = el
            }}
            type="button"
            role="option"
            aria-selected={opt.value === value}
            onClick={() => {
              if (pointerDragRef.current.didDrag) return
              const el = scrollRef.current
              if (!el) return
              el.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' })
              lastEmittedRef.current = opt.value
              onChange(opt.value)
            }}
            style={{ height: ITEM_HEIGHT }}
            className="flex w-full snap-center items-center justify-center gap-1 select-none text-[22px] font-semibold tracking-tight tabular-nums will-change-transform focus:outline-none"
          >
            <span>{opt.label}</span>
          </button>
        ))}
      </div>

      {unit && (
        <span className="pointer-events-none relative z-10 -ml-2 mr-1 text-[13px] font-semibold text-white/72 select-none">
          {unit}
        </span>
      )}
    </div>
  )
}

interface AppleDurationWheelProps {
  totalMinutes: number
  onChangeMinutes: (minutes: number) => void
}

const HOUR_OPTIONS: DrumColumnOption[] = Array.from({ length: 5 }, (_, h) => ({
  value: h,
  label: String(h),
}))

const MINUTE_OPTIONS: DrumColumnOption[] = Array.from({ length: 60 }, (_, m) => ({
  value: m,
  label: String(m).padStart(2, '0'),
}))

export function AppleDurationWheel({
  totalMinutes,
  onChangeMinutes,
}: AppleDurationWheelProps) {
  const clamped = Math.max(1, Math.min(4 * 60 + 59, Math.round(totalMinutes)))
  const hours = Math.floor(clamped / 60)
  const mins = clamped % 60

  return (
    <div
      data-testid="apple-timer-wheel"
      className="relative flex w-full items-center justify-center px-3"
      style={{ height: WHEEL_HEIGHT }}
    >
      {/* Apple Liquid Glass Center Highlight Lens spanning both columns */}
      <div
        aria-hidden="true"
        className="liquid-glass-interactive pointer-events-none absolute inset-x-2 top-1/2 -translate-y-1/2 rounded-[14px]"
        style={{ height: ITEM_HEIGHT }}
      />

      <div className="relative z-10 flex w-full max-w-[270px] items-center justify-center gap-2">
        <AppleDrumColumn
          ariaLabel="Timer Hours"
          options={HOUR_OPTIONS}
          value={hours}
          unit={hours === 1 ? 'hour' : 'hours'}
          onChange={(nextHours) => {
            const combined = nextHours * 60 + mins
            onChangeMinutes(Math.max(1, combined))
          }}
        />
        <AppleDrumColumn
          ariaLabel="Timer Minutes"
          options={MINUTE_OPTIONS}
          value={mins}
          unit="min"
          onChange={(nextMins) => {
            const combined = hours * 60 + nextMins
            onChangeMinutes(Math.max(1, combined))
          }}
        />
      </div>
    </div>
  )
}
