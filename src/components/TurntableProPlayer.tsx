import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Disc3, FolderOpen, Info, SkipBack, SkipForward, Sparkles } from 'lucide-react'
import { audioEngine, type AudioProgressSnapshot } from '../services/audioEngine.ts'
import { generatePreblurredVariants, getCachedBlurVariants } from '../services/coverBlurCache.ts'
import {
  triggerButtonHaptic,
  triggerForcePopHaptic,
  triggerSelectionTickHaptic,
} from '../services/hapticsService.ts'
import type { GlassSettings, TrackRecord } from '../types/music.ts'
import { formatTime, hexToRgbTriplet } from '../utils/format.ts'
import { MarqueeText } from './MarqueeText.tsx'
import { VanshBrandMark } from './VanshBrandMark.tsx'

interface TurntableProPlayerProps {
  tracks: TrackRecord[]
  activeIndex: number
  isPlaying: boolean
  duration: number
  settings: GlassSettings
  isImporting: boolean
  onSelectIndex: (index: number) => void
  onTogglePlay: () => void
  onNext: () => void
  onPrev: () => void
  onSeek: (seconds: number) => void
  onOpenInfo: (track: TrackRecord) => void
  onImportFiles: () => void
  onLoadDemoTracks: () => void
}

interface TurntableSlideRefs {
  rootEl: HTMLDivElement | null
  vinylLayerEl: HTMLDivElement | null
  cloudLayerEl: HTMLDivElement | null
}

function cubicBezierEaseOut(t: number): number {
  const x1 = 0.22
  const y1 = 1
  const x2 = 0.36
  const y2 = 1
  if (t <= 0) return 0
  if (t >= 1) return 1

  const sampleX = (u: number) => {
    const inv = 1 - u
    return 3 * inv * inv * u * x1 + 3 * inv * u * u * x2 + u * u * u
  }
  const sampleY = (u: number) => {
    const inv = 1 - u
    return 3 * inv * inv * u * y1 + 3 * inv * u * u * y2 + u * u * u
  }

  let lo = 0
  let hi = 1
  let u = t
  for (let i = 0; i < 12; i++) {
    u = (lo + hi) * 0.5
    if (sampleX(u) < t) lo = u
    else hi = u
  }
  return sampleY(u)
}

/**
 * Tactile Apple Lock-Screen Notification Center Force/Hold Hardware Button:
 * - Light brush/tap rebounds cleanly with a gentle Lock-Screen spring nudge & light tick (zero popups).
 * - Firm hold (~185ms) or Apple Force Touch (pressure >= 0.52) swells like Notification Center's
 *   Flashlight/Camera keys with an expanding glass ring, Heavy Taptic Pop, and triggers the action.
 */
function ForceHardwareKey({
  label,
  testId,
  ariaLabel,
  active = false,
  accentHex,
  children,
  onTrigger,
}: {
  label?: string
  testId?: string
  ariaLabel: string
  active?: boolean
  accentHex: string
  children?: React.ReactNode
  onTrigger: () => void
}) {
  const [pressPhase, setPressPhase] = useState<'idle' | 'charging' | 'popped' | 'nudge'>('idle')
  const [chargeRatio, setChargeRatio] = useState(0)
  const holdRafRef = useRef<number | null>(null)
  const triggeredRef = useRef(false)
  const downTimeRef = useRef(0)
  const pointerActiveRef = useRef(false)

  const HOLD_MS = 185

  const stopCharge = useCallback(() => {
    if (holdRafRef.current !== null) {
      window.cancelAnimationFrame(holdRafRef.current)
      holdRafRef.current = null
    }
    pointerActiveRef.current = false
  }, [])

  useEffect(() => () => stopCharge(), [stopCharge])

  const completeTrigger = useCallback(() => {
    if (triggeredRef.current) return
    triggeredRef.current = true
    stopCharge()
    setChargeRatio(1)
    setPressPhase('popped')
    triggerForcePopHaptic()
    onTrigger()
    window.setTimeout(() => {
      setPressPhase('idle')
      setChargeRatio(0)
    }, 260)
  }, [onTrigger, stopCharge])

  const startHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    e.stopPropagation()
    triggeredRef.current = false
    pointerActiveRef.current = true
    downTimeRef.current = performance.now()
    setPressPhase('charging')
    setChargeRatio(0.08)
    triggerSelectionTickHaptic()

    if (typeof e.pressure === 'number' && e.pressure >= 0.52) {
      completeTrigger()
      return
    }

    const tick = (now: number) => {
      if (!pointerActiveRef.current || triggeredRef.current) return
      const elapsed = now - downTimeRef.current
      const r = Math.min(1, elapsed / HOLD_MS)
      setChargeRatio(r)
      if (r >= 1) {
        completeTrigger()
        return
      }
      holdRafRef.current = window.requestAnimationFrame(tick)
    }
    holdRafRef.current = window.requestAnimationFrame(tick)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointerActiveRef.current || triggeredRef.current) return
    if (typeof e.pressure === 'number' && e.pressure >= 0.52) {
      completeTrigger()
    }
  }

  const endHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    if (!pointerActiveRef.current) return
    stopCharge()
    if (!triggeredRef.current) {
      setChargeRatio(0)
      setPressPhase('nudge')
      triggerSelectionTickHaptic()
      window.setTimeout(() => setPressPhase('idle'), 170)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      triggeredRef.current = false
      completeTrigger()
    }
  }

  const scaleVal =
    pressPhase === 'popped'
      ? 1.24
      : pressPhase === 'charging'
        ? 1 + chargeRatio * 0.19
        : pressPhase === 'nudge'
          ? 0.93
          : 1

  const ringProgress = pressPhase === 'popped' ? 1 : pressPhase === 'charging' ? chargeRatio : 0
  const ringPerimeter = 166

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <button
        type="button"
        data-testid={testId}
        aria-label={ariaLabel}
        onPointerDown={startHold}
        onPointerMove={handlePointerMove}
        onPointerUp={endHold}
        onPointerCancel={endHold}
        onKeyDown={handleKeyDown}
        style={{
          transform: `scale(${scaleVal.toFixed(3)})`,
          transition:
            pressPhase === 'charging'
              ? 'transform 45ms linear'
              : 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="group relative flex h-[34px] w-[62px] cursor-pointer items-center justify-center rounded-full touch-none focus:outline-none"
      >
        {/* Apple Notification-Center Translucent Expanding Halo + Burst */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-full transition-all duration-200"
          style={{
            opacity:
              pressPhase === 'popped'
                ? 0.95
                : pressPhase === 'charging'
                  ? 0.25 + chargeRatio * 0.65
                  : 0,
            transform:
              pressPhase === 'popped'
                ? 'scale(1.16)'
                : `scale(${(0.92 + ringProgress * 0.16).toFixed(3)})`,
            background: `radial-gradient(circle, rgba(255,255,255,0.44) 0%, ${accentHex}45 48%, transparent 74%)`,
          }}
        />

        {/* Sweeping Liquid Glass Charge Border Ring around Keycap */}
        <svg
          aria-hidden="true"
          viewBox="0 0 68 40"
          className="pointer-events-none absolute -inset-[3px] h-[40px] w-[68px]"
          style={{ opacity: ringProgress > 0.02 ? 0.95 : 0, transition: 'opacity 120ms ease' }}
        >
          <rect
            x="2"
            y="2"
            width="64"
            height="36"
            rx="18"
            fill="none"
            stroke="rgba(255,255,255,0.9)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={ringPerimeter}
            strokeDashoffset={(ringPerimeter * (1 - ringProgress)).toFixed(2)}
          />
        </svg>

        {/* Machined Anodized Socket Recess */}
        <span
          aria-hidden="true"
          className="relative flex h-full w-full items-center justify-center rounded-full p-[3px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,11,14,0.96) 0%, rgba(30,32,39,0.9) 100%)',
            boxShadow:
              'inset 0 2px 4px rgba(0,0,0,0.88), 0 1px 0 rgba(255,255,255,0.18)',
          }}
        >
          {/* Physical Tactile Convex Keycap */}
          <span
            className="flex h-full w-full items-center justify-center rounded-full transition-transform duration-100"
            style={{
              transform:
                pressPhase === 'charging' || pressPhase === 'popped'
                  ? 'translateY(1.8px) scale(0.95)'
                  : 'translateY(-0.5px)',
              background:
                pressPhase === 'popped'
                  ? 'linear-gradient(180deg, #323540 0%, #181a20 100%)'
                  : pressPhase === 'charging'
                    ? 'linear-gradient(180deg, #1b1d22 0%, #101216 100%)'
                    : 'linear-gradient(180deg, #2d3039 0%, #171920 65%, #111318 100%)',
              boxShadow:
                pressPhase === 'charging' || pressPhase === 'popped'
                  ? 'inset 0 1.5px 3px rgba(0,0,0,0.92), 0 1px 2px rgba(255,255,255,0.12)'
                  : '0 3px 6px rgba(0,0,0,0.75), inset 0 1px 0.5px rgba(255,255,255,0.24)',
            }}
          >
            {!children && (
              <span
                aria-hidden="true"
                className="h-1.5 w-3.5 rounded-full transition-all duration-300"
                style={{
                  backgroundColor: active ? accentHex : 'rgba(255,255,255,0.22)',
                  boxShadow: active ? `0 0 9px ${accentHex}` : 'none',
                }}
              />
            )}
            {children && <span className="text-white/88">{children}</span>}
          </span>
        </span>
      </button>

      {label && (
        <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-white/62">
          {label}
        </span>
      )}
    </div>
  )
}

function TurntableSlide({
  track,
  index,
  discSize,
  isActive,
  isPlaying,
  pausedScale,
  registerRefs,
  onTap,
}: {
  track: TrackRecord
  index: number
  discSize: number
  isActive: boolean
  isPlaying: boolean
  pausedScale: number
  registerRefs: (idx: number, refs: TurntableSlideRefs | null) => void
  onTap: () => void
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const vinylLayerRef = useRef<HTMLDivElement>(null)
  const cloudLayerRef = useRef<HTMLDivElement>(null)

  const cacheKey = `${track.id}:creamy-v2:${track.coverDataUrl?.length ?? 0}`
  const [cloudSrc, setCloudSrc] = useState<string | null>(() => {
    const hit = getCachedBlurVariants(cacheKey)
    return (
      hit?.ambientCoverDataUrl ??
      hit?.blurredCoverDataUrl ??
      track.ambientCoverDataUrl ??
      track.blurredCoverDataUrl ??
      null
    )
  })

  useEffect(() => {
    if (!track.coverDataUrl) {
      setCloudSrc(null)
      return
    }
    const hit = getCachedBlurVariants(cacheKey)
    if (hit) {
      setCloudSrc(hit.ambientCoverDataUrl ?? hit.blurredCoverDataUrl)
      return
    }
    let cancelled = false
    void generatePreblurredVariants(cacheKey, track.coverDataUrl).then((pair) => {
      if (!cancelled && pair) {
        setCloudSrc(pair.ambientCoverDataUrl ?? pair.blurredCoverDataUrl)
      }
    })
    return () => {
      cancelled = true
    }
  }, [cacheKey, track.coverDataUrl])

  useLayoutEffect(() => {
    registerRefs(index, {
      rootEl: rootRef.current,
      vinylLayerEl: vinylLayerRef.current,
      cloudLayerEl: cloudLayerRef.current,
    })
    return () => registerRefs(index, null)
  }, [index, registerRefs])

  const playScale = isActive ? (isPlaying ? 1 : Math.max(0.95, pausedScale)) : 1

  return (
    <div
      ref={rootRef}
      data-testid={`turntable-slide-${index}`}
      onClick={onTap}
      style={{
        width: discSize,
        height: discSize,
        marginLeft: -discSize / 2,
        marginTop: -discSize / 2,
        opacity: isActive ? 1 : 0,
        pointerEvents: isActive ? 'auto' : 'none',
      }}
      className="absolute left-1/2 top-1/2 cursor-pointer select-none will-change-transform"
    >
      {/* Cornerless creamy preview cloud for multi-song drag/scroll */}
      <div
        ref={cloudLayerRef}
        aria-hidden="true"
        className="preview-cloud-mask pointer-events-none absolute -inset-8 will-change-[opacity]"
        style={{ opacity: isActive ? 0 : 1 }}
      >
        {cloudSrc ? (
          <img
            src={cloudSrc}
            alt=""
            draggable={false}
            className="h-full w-full scale-[1.08] select-none rounded-full object-cover opacity-90"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background: `radial-gradient(closest-side, ${track.accentColor}cc 0%, ${track.accentColor}44 58%, transparent 100%)`,
            }}
          />
        )}
      </div>

      {/* Physical Machined Vinyl Record with Center Label Art */}
      <div
        ref={vinylLayerRef}
        className="relative h-full w-full will-change-transform"
        style={{
          opacity: isActive ? 1 : 0,
          transform: `scale(${playScale})`,
          transition: 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div
          className={`relative flex h-full w-full items-center justify-center rounded-full border border-white/10 ${
            isActive && isPlaying ? 'vinyl-disc-spin' : 'vinyl-disc-paused'
          }`}
          style={{
            background:
              'repeating-radial-gradient(circle at 50% 50%, #090a0d 0px, #090a0d 2.5px, #16181f 3.5px, #0b0c10 4.5px)',
            boxShadow:
              '0 26px 56px rgba(0, 0, 0, 0.78), inset 0 1px 2px rgba(255, 255, 255, 0.16)',
          }}
        >
          {/* Soft Diagonal Vinyl Specular Light Reflection Cone */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full opacity-35"
            style={{
              background:
                'conic-gradient(from 35deg at 50% 50%, transparent 0deg, rgba(255,255,255,0.22) 28deg, transparent 66deg, transparent 180deg, rgba(255,255,255,0.16) 210deg, transparent 250deg)',
            }}
          />

          {/* Center Record Label Album Artwork */}
          <div
            className="relative h-[47%] w-[47%] overflow-hidden rounded-full border border-white/25 bg-[#121318] shadow-[0_0_0_2px_rgba(0,0,0,0.85)]"
          >
            {track.coverDataUrl ? (
              <img
                src={track.coverDataUrl}
                alt={`${track.title} vinyl label`}
                draggable={false}
                className="pointer-events-none h-full w-full select-none object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center"
                style={{
                  background: `radial-gradient(circle, ${track.accentColor}dd 0%, #101118 100%)`,
                }}
              >
                <Disc3 className="h-12 w-12 text-white/75" strokeWidth={1.3} />
              </div>
            )}

            {/* Chrome Center Spindle Hole */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/45 bg-gradient-to-br from-zinc-300 via-zinc-500 to-zinc-800 shadow-[inset_0_1px_2px_rgba(0,0,0,0.85),0_2px_4px_rgba(0,0,0,0.6)]"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Isolated subtle turntable track scrubber + live tonearm sweep angle updater.
 */
function TonearmAndScrubberDriver({
  isPlaying,
  fallbackDuration,
  accentHex,
  tonearmElRef,
  onSeek,
}: {
  isPlaying: boolean
  fallbackDuration: number
  accentHex: string
  tonearmElRef: React.RefObject<HTMLDivElement | null>
  onSeek: (seconds: number) => void
}) {
  const [snap, setSnap] = useState<AudioProgressSnapshot>(() =>
    audioEngine.getProgressSnapshot(),
  )
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => audioEngine.subscribeProgress(setSnap), [])

  const effDuration = snap.duration > 0 ? snap.duration : fallbackDuration
  const ratio = effDuration > 0 ? Math.max(0, Math.min(1, snap.currentTime / effDuration)) : 0

  // Smoothly drive mechanical tonearm over the spinning vinyl grooves:
  // Paused = parked cleanly at +3deg beside disc; Playing = 21deg outer groove -> 33deg inner groove.
  useEffect(() => {
    const el = tonearmElRef.current
    if (!el) return
    const angle = isPlaying ? 21.5 + ratio * 11.5 : 2.5
    el.style.transform = `rotate(${angle.toFixed(2)}deg)`
  }, [isPlaying, ratio, tonearmElRef])

  const seekFromClientX = (clientX: number) => {
    const el = barRef.current
    if (!el || effDuration <= 0) return
    const rect = el.getBoundingClientRect()
    const nextRatio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)))
    onSeek(nextRatio * effDuration)
  }

  return (
    <div className="flex w-full items-center gap-2">
      <span className="text-[10px] font-medium text-white/45 tabular-nums">
        {formatTime(snap.currentTime)}
      </span>
      <div
        ref={barRef}
        role="slider"
        aria-label="Vinyl groove scrub position"
        aria-valuemin={0}
        aria-valuemax={Math.round(effDuration)}
        aria-valuenow={Math.round(snap.currentTime)}
        tabIndex={0}
        onClick={(e) => seekFromClientX(e.clientX)}
        className="relative flex h-5 flex-1 cursor-pointer items-center"
      >
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/14">
          <div
            className="h-full rounded-full transition-[width] duration-100"
            style={{
              width: `${(ratio * 100).toFixed(2)}%`,
              backgroundColor: accentHex,
            }}
          />
        </div>
      </div>
      <span className="text-[10px] font-medium text-white/45 tabular-nums">
        {formatTime(effDuration)}
      </span>
    </div>
  )
}

export function TurntableProPlayer({
  tracks,
  activeIndex,
  isPlaying,
  duration,
  settings,
  isImporting,
  onSelectIndex,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onOpenInfo,
  onImportFiles,
  onLoadDemoTracks,
}: TurntableProPlayerProps) {
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight : 844,
  }))
  const tonearmElRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
    }
  }, [])

  const discSize = useMemo(() => {
    const wBased = Math.round(viewport.width * 0.92)
    const hBased = Math.round((viewport.height - 290) * 0.86)
    return Math.round(Math.max(250, Math.min(358, wBased, hBased)))
  }, [viewport.width, viewport.height])

  const pitch = Math.round(discSize * 0.88)
  const gestureMode = settings.carouselGesture
  const isVerticalAxis = gestureMode === 'scroll'

  const [windowCenter, setWindowCenter] = useState(activeIndex)
  const windowCenterRef = useRef(activeIndex)
  const trackCountRef = useRef(tracks.length)
  trackCountRef.current = tracks.length

  const slideRefsMap = useRef<Map<number, TurntableSlideRefs>>(new Map())
  const worldOffsetRef = useRef(-activeIndex * pitch)
  const snapRafRef = useRef<number | null>(null)
  const dragMoveRafRef = useRef<number | null>(null)
  const wheelRafRef = useRef<number | null>(null)
  const wheelIdleTimerRef = useRef<number | null>(null)

  const dragStateRef = useRef({
    active: false,
    didDrag: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startOffset: 0,
    samples: [] as { delta: number; t: number }[],
  })

  const activeIndexRef = useRef(activeIndex)
  activeIndexRef.current = activeIndex
  const pitchRef = useRef(pitch)
  pitchRef.current = pitch
  const verticalRef = useRef(isVerticalAxis)
  verticalRef.current = isVerticalAxis
  const snapDurationRef = useRef(settings.snapDurationMs)
  snapDurationRef.current = settings.snapDurationMs

  const syncWindowCenter = useCallback((worldOffset: number) => {
    const count = trackCountRef.current
    if (count <= 0) return
    const curPitch = Math.max(1, pitchRef.current)
    const liveIdx = Math.max(0, Math.min(count - 1, Math.round(-worldOffset / curPitch)))
    if (liveIdx !== windowCenterRef.current) {
      windowCenterRef.current = liveIdx
      setWindowCenter(liveIdx)
    }
  }, [])

  const applyVisualFrame = useCallback((worldOffset: number) => {
    const curPitch = Math.max(1, pitchRef.current)
    const vertical = verticalRef.current
    const curIdx = activeIndexRef.current
    const dragDelta = worldOffset + curIdx * curPitch
    const travel = Math.abs(dragDelta)
    const travelReveal = travel < 4 ? 0 : Math.min(1, (travel - 4) / Math.max(1, curPitch * 0.2))

    slideRefsMap.current.forEach((refs, idx) => {
      if (!refs.rootEl) return
      const dAxis = idx * curPitch + worldOffset
      const absDist = Math.abs(dAxis) / curPitch
      const absAxis = Math.abs(dAxis)
      const knee = curPitch * 0.68
      const visualAxis =
        absAxis <= knee ? dAxis : Math.sign(dAxis) * (knee + (absAxis - knee) * 0.64)
      const slideScale = Math.max(0.68, 1 - 0.14 * Math.min(1.8, absDist))
      const baseOpacity = absDist <= 2.5 ? Math.max(0, 1 - absDist * 0.38) : 0
      const matchesDirection = (idx - curIdx) * dragDelta < 0
      const effectiveReveal = matchesDirection ? travelReveal : 0
      const slideOpacity = idx === curIdx ? baseOpacity : baseOpacity * effectiveReveal

      refs.rootEl.style.transform = vertical
        ? `translate3d(0, ${visualAxis.toFixed(2)}px, 0) scale(${slideScale.toFixed(4)})`
        : `translate3d(${visualAxis.toFixed(2)}px, 0, 0) scale(${slideScale.toFixed(4)})`
      refs.rootEl.style.opacity = slideOpacity.toFixed(3)
      refs.rootEl.style.pointerEvents = idx === curIdx || effectiveReveal > 0.05 ? 'auto' : 'none'
      refs.rootEl.style.zIndex = String(Math.round(50 - absDist * 10))

      if (refs.vinylLayerEl) {
        refs.vinylLayerEl.style.opacity = Math.max(0, 1 - Math.min(1, absDist / 0.56)).toFixed(3)
      }
      if (refs.cloudLayerEl) {
        refs.cloudLayerEl.style.opacity = Math.min(
          1,
          Math.pow(Math.min(1, absDist / 0.42), 0.72),
        ).toFixed(3)
      }
    })
  }, [])

  const registerRefs = useCallback((idx: number, refs: TurntableSlideRefs | null) => {
    if (refs) slideRefsMap.current.set(idx, refs)
    else slideRefsMap.current.delete(idx)
  }, [])

  const cancelSnap = useCallback(() => {
    if (snapRafRef.current !== null) {
      window.cancelAnimationFrame(snapRafRef.current)
      snapRafRef.current = null
    }
  }, [])

  const animateToOffset = useCallback(
    (targetOffset: number, durationMs: number) => {
      cancelSnap()
      const startOffset = worldOffsetRef.current
      const delta = targetOffset - startOffset
      if (Math.abs(delta) < 0.5) {
        worldOffsetRef.current = targetOffset
        syncWindowCenter(targetOffset)
        applyVisualFrame(targetOffset)
        return
      }
      const startTime = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs)
        const nextOffset = startOffset + delta * cubicBezierEaseOut(t)
        worldOffsetRef.current = nextOffset
        syncWindowCenter(nextOffset)
        applyVisualFrame(nextOffset)
        if (t < 1) {
          snapRafRef.current = window.requestAnimationFrame(tick)
        } else {
          snapRafRef.current = null
          worldOffsetRef.current = targetOffset
          syncWindowCenter(targetOffset)
          applyVisualFrame(targetOffset)
        }
      }
      snapRafRef.current = window.requestAnimationFrame(tick)
    },
    [applyVisualFrame, cancelSnap, syncWindowCenter],
  )

  const prevIdxRef = useRef(activeIndex)
  const prevPitchRef = useRef(pitch)
  const prevAxisRef = useRef(isVerticalAxis)

  useLayoutEffect(() => {
    const target = -activeIndex * pitch
    const prevIdx = prevIdxRef.current
    const indexChanged = prevIdx !== activeIndex
    const pitchChanged = prevPitchRef.current !== pitch
    const axisChanged = prevAxisRef.current !== isVerticalAxis
    prevIdxRef.current = activeIndex
    prevPitchRef.current = pitch
    prevAxisRef.current = isVerticalAxis

    if (dragStateRef.current.active) {
      applyVisualFrame(worldOffsetRef.current)
      return
    }
    if (axisChanged || (pitchChanged && !indexChanged)) {
      cancelSnap()
      worldOffsetRef.current = target
      syncWindowCenter(target)
      applyVisualFrame(target)
    } else if (indexChanged) {
      const dist = Math.abs(worldOffsetRef.current - target)
      if (Math.abs(activeIndex - prevIdx) > 5 && dist > pitch * 5.2) {
        const dir = Math.sign(activeIndex - prevIdx)
        worldOffsetRef.current = -(activeIndex - dir) * pitch
        syncWindowCenter(worldOffsetRef.current)
        applyVisualFrame(worldOffsetRef.current)
      }
      animateToOffset(target, Math.min(760, snapDurationRef.current + Math.min(260, Math.round(dist * 0.22))))
    } else {
      applyVisualFrame(worldOffsetRef.current)
    }
  }, [activeIndex, windowCenter, pitch, isVerticalAxis, applyVisualFrame, animateToOffset, cancelSnap, syncWindowCenter])

  useEffect(() => {
    return () => {
      cancelSnap()
      if (dragMoveRafRef.current !== null) window.cancelAnimationFrame(dragMoveRafRef.current)
      if (wheelRafRef.current !== null) window.cancelAnimationFrame(wheelRafRef.current)
      if (wheelIdleTimerRef.current !== null) window.clearTimeout(wheelIdleTimerRef.current)
    }
  }, [cancelSnap])

  const computeDragDelta = (dx: number, dy: number): number => {
    if (gestureMode === 'swipe') return dx
    if (gestureMode === 'scroll') return dy
    return Math.abs(dx) >= Math.abs(dy) ? dx : dy
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (tracks.length === 0 || e.button !== 0) return
    cancelSnap()
    if (wheelIdleTimerRef.current !== null) {
      window.clearTimeout(wheelIdleTimerRef.current)
      wheelIdleTimerRef.current = null
    }
    dragStateRef.current = {
      active: true,
      didDrag: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startOffset: worldOffsetRef.current,
      samples: [{ delta: 0, t: performance.now() }],
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag.active || e.pointerId !== drag.pointerId) return
    const rawDelta = computeDragDelta(e.clientX - drag.startX, e.clientY - drag.startY)
    if (Math.abs(rawDelta) > 6) drag.didDrag = true

    drag.samples.push({ delta: rawDelta, t: performance.now() })
    if (drag.samples.length > 6) drag.samples.shift()

    const absRaw = Math.abs(rawDelta)
    const breakPoint = pitch * 0.85
    const gainedDelta =
      absRaw <= breakPoint
        ? rawDelta
        : Math.sign(rawDelta) * (breakPoint + (absRaw - breakPoint) * 1.85)

    let nextOffset = drag.startOffset + gainedDelta
    const minOffset = -(tracks.length - 1) * pitch
    if (nextOffset > 0) {
      nextOffset = (nextOffset * 0.25) / (1 + nextOffset / (pitch * 2.5))
    } else if (nextOffset < minOffset) {
      const over = nextOffset - minOffset
      nextOffset = minOffset + (over * 0.25) / (1 + Math.abs(over) / (pitch * 2.5))
    }
    worldOffsetRef.current = nextOffset
    syncWindowCenter(nextOffset)
    if (dragMoveRafRef.current === null) {
      dragMoveRafRef.current = window.requestAnimationFrame(() => {
        dragMoveRafRef.current = null
        applyVisualFrame(worldOffsetRef.current)
      })
    }
  }

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag.active || e.pointerId !== drag.pointerId) return
    drag.active = false

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
    } catch {
      // Ignore release errors
    }

    if (dragMoveRafRef.current !== null) {
      window.cancelAnimationFrame(dragMoveRafRef.current)
      dragMoveRafRef.current = null
      applyVisualFrame(worldOffsetRef.current)
    }

    if (tracks.length === 0) return
    if (!drag.didDrag) {
      if (Math.abs(worldOffsetRef.current + activeIndex * pitch) > 0.5) {
        animateToOffset(-activeIndex * pitch, 180)
      }
      return
    }

    const samples = drag.samples
    const newest = samples[samples.length - 1]
    let oldest = samples[0]
    for (let i = samples.length - 2; i >= 0; i--) {
      if (newest.t - samples[i].t <= 90) oldest = samples[i]
      else break
    }
    const dt = Math.max(1, newest.t - oldest.t)
    const velocity = ((newest.delta - oldest.delta) / dt) * 1000
    const virtualIdx = -worldOffsetRef.current / Math.max(1, pitch)
    const rawBoost = -velocity / (Math.max(1, pitch) * 2.8)
    const boostMag = Math.abs(rawBoost)
    const scaledBoost = boostMag <= 0.54 ? boostMag : Math.min(3.8, 0.54 + (boostMag - 0.54) * 1.35)
    const targetIdx = Math.max(
      0,
      Math.min(tracks.length - 1, Math.round(virtualIdx + Math.sign(rawBoost) * scaledBoost)),
    )

    if (targetIdx !== activeIndex) {
      onSelectIndex(targetIdx)
      animateToOffset(-targetIdx * pitch, snapDurationRef.current)
    } else {
      animateToOffset(-targetIdx * pitch, snapDurationRef.current)
    }

    window.setTimeout(() => {
      dragStateRef.current.didDrag = false
    }, 60)
  }

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (gestureMode === 'swipe' || tracks.length <= 1) return
    const primary = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
    if (Math.abs(primary) < 1) return

    cancelSnap()
    let nextOffset = worldOffsetRef.current - primary * 1.45
    const maxOffset = pitch * 0.22
    const minOffset = -(tracks.length - 1) * pitch - pitch * 0.22
    if (nextOffset > 0) nextOffset = Math.min(maxOffset, nextOffset * 0.35)
    else if (nextOffset < -(tracks.length - 1) * pitch) {
      const bound = -(tracks.length - 1) * pitch
      nextOffset = Math.max(minOffset, bound + (nextOffset - bound) * 0.35)
    }

    worldOffsetRef.current = nextOffset
    syncWindowCenter(nextOffset)
    if (wheelRafRef.current === null) {
      wheelRafRef.current = window.requestAnimationFrame(() => {
        wheelRafRef.current = null
        applyVisualFrame(worldOffsetRef.current)
      })
    }

    if (wheelIdleTimerRef.current !== null) window.clearTimeout(wheelIdleTimerRef.current)
    wheelIdleTimerRef.current = window.setTimeout(() => {
      wheelIdleTimerRef.current = null
      const curIdx = activeIndexRef.current
      const curPitch = Math.max(1, pitchRef.current)
      const stepsFromActive = -(worldOffsetRef.current + curIdx * curPitch) / curPitch
      let targetIdx = curIdx
      if (Math.abs(stepsFromActive) >= 0.55) {
        targetIdx = Math.max(0, Math.min(tracks.length - 1, Math.round(-worldOffsetRef.current / curPitch)))
      } else if (Math.abs(stepsFromActive) >= 0.14) {
        targetIdx = Math.max(0, Math.min(tracks.length - 1, curIdx + Math.sign(stepsFromActive)))
      }
      if (targetIdx !== curIdx) onSelectIndex(targetIdx)
      animateToOffset(-targetIdx * curPitch, snapDurationRef.current)
    }, 150)
  }

  const visibleSlides = useMemo(() => {
    if (tracks.length === 0) return []
    const start = Math.max(0, windowCenter - 2)
    const end = Math.min(tracks.length - 1, windowCenter + 2)
    const items: { track: TrackRecord; index: number }[] = []
    for (let i = start; i <= end; i++) items.push({ track: tracks[i], index: i })
    return items
  }, [tracks, windowCenter])

  const activeTrack = tracks[activeIndex] ?? null

  if (tracks.length === 0) {
    return (
      <div
        className="relative z-10 flex h-full w-full flex-col items-center justify-center px-5"
        style={{
          paddingTop: 'max(18px, env(safe-area-inset-top))',
          paddingBottom: 'var(--bottom-nav-clearance)',
        }}
      >
        <div className="absolute left-5" style={{ top: 'max(16px, env(safe-area-inset-top))' }}>
          <VanshBrandMark theme="turntable-pro" />
        </div>
        <div className="liquid-glass relative w-full max-w-[332px] overflow-hidden rounded-[26px] p-6 text-center">
          <div className="relative z-10 flex flex-col items-center">
            <div className="liquid-glass-interactive mb-4 flex h-16 w-16 items-center justify-center rounded-full">
              <Disc3 className="h-8 w-8 text-white/90" strokeWidth={1.6} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">Turntable Deck</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-white/75">
              Import your offline tracks or load the 4 demo tracks to spin the articulated vinyl
              turntable &amp; tactile Force keys.
            </p>
            <div className="mt-5 flex w-full flex-col gap-2.5">
              <button
                type="button"
                disabled={isImporting}
                onClick={onImportFiles}
                className="liquid-glass-interactive press-spring flex items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold text-white"
              >
                <FolderOpen className="h-4 w-4" />
                <span>Import from Files</span>
              </button>
              <button
                type="button"
                disabled={isImporting}
                onClick={onLoadDemoTracks}
                className="liquid-glass-dark-capsule press-spring flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-medium text-white/90"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>Load 4 Offline Demo Tracks</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const accentHex = activeTrack?.accentColor || '#eab308'
  const accentRgb = hexToRgbTriplet(accentHex)
  const armLength = Math.round(discSize * 0.62)

  return (
    <div
      data-testid="turntable-pro-player"
      className="relative z-10 flex h-full w-full flex-col justify-between overflow-hidden"
      style={{
        background: `radial-gradient(circle at 28% 24%, rgba(${accentRgb}, 0.34) 0%, rgba(18, 17, 15, 0.84) 54%, rgba(8, 8, 10, 0.96) 100%)`,
        paddingTop: 'max(14px, env(safe-area-inset-top))',
        paddingBottom: 'calc(var(--bottom-nav-clearance) + 8px)',
      }}
    >
      {/* Top Bar: Subtle Hardware Brand Stamp + Info Orb */}
      <div className="relative z-30 flex items-center justify-between px-5">
        <VanshBrandMark theme="turntable-pro" />
        {activeTrack && (
          <button
            type="button"
            onClick={() => {
              triggerButtonHaptic()
              onOpenInfo(activeTrack)
            }}
            aria-label="Track information"
            className="liquid-glass-nav-shell press-spring flex h-9 w-9 items-center justify-center rounded-full text-white/80 hover:text-white"
          >
            <Info className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Turntable Platter Stage (Disc offset left, Articulated Mechanical Tonearm Top-Right) */}
      <div
        data-testid="player-carousel-stage"
        className={`relative flex-1 overflow-hidden ${
          gestureMode === 'swipe' ? 'touch-pan-y' : 'touch-none'
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
      >
        {/* Sliding Vinyl Disc Stack anchored at ~29% horizontal center */}
        <div
          className="relative h-full w-full"
          style={{ transform: `translate3d(${-Math.round(viewport.width * 0.21)}px, -10px, 0)` }}
        >
          {visibleSlides.map(({ track, index }) => (
            <TurntableSlide
              key={track.id}
              track={track}
              index={index}
              discSize={discSize}
              isActive={index === activeIndex}
              isPlaying={isPlaying}
              pausedScale={settings.pausedCoverScale}
              registerRefs={registerRefs}
              onTap={() => {
                if (dragStateRef.current.didDrag) return
                if (index === activeIndex) onTogglePlay()
                else onSelectIndex(index)
              }}
            />
          ))}
        </div>

        {/* Mechanical Articulated Tonearm ("Stick moves over onto the spinning vinyl when playing") */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-5 top-8 z-30 flex flex-col items-center"
        >
          {/* Pivot Gimbal Block */}
          <div
            className="relative flex h-12 w-12 items-center justify-center rounded-[12px] border border-white/15"
            style={{
              background: 'linear-gradient(145deg, #25272d 0%, #101115 100%)',
              boxShadow: '0 10px 24px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.2)',
            }}
          >
            <div className="h-6 w-6 rounded-full border border-white/18 bg-[#18191f] shadow-inner" />
          </div>

          {/* Pivoting Aluminum Stick + Counterweight + Headshell Stylus */}
          <div
            ref={tonearmElRef}
            data-testid="turntable-tonearm"
            onClick={(e) => {
              e.stopPropagation()
              onTogglePlay()
            }}
            style={{
              transformOrigin: '50% -24px',
              transform: isPlaying ? 'rotate(22deg)' : 'rotate(2.5deg)',
              transition: 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
              height: armLength,
            }}
            className="pointer-events-auto relative -mt-2 flex w-8 cursor-pointer flex-col items-center will-change-transform"
          >
            {/* Cylindrical Brushed Aluminum Rod */}
            <div
              className="w-[7px] flex-1 rounded-full"
              style={{
                background:
                  'linear-gradient(90deg, #6b7280 0%, #f3f4f6 42%, #9ca3af 75%, #4b5563 100%)',
                boxShadow: isPlaying
                  ? '-8px 12px 18px rgba(0,0,0,0.68)'
                  : '-3px 6px 10px rgba(0,0,0,0.52)',
              }}
            />

            {/* Angled Matte Cartridge Headshell */}
            <div
              className="-mt-1 flex h-11 w-6 flex-col items-center justify-end rounded-[5px] border border-white/15 p-1"
              style={{
                transform: 'rotate(24deg)',
                background: 'linear-gradient(160deg, #22242a 0%, #0d0e11 100%)',
                boxShadow: '0 8px 16px rgba(0,0,0,0.75)',
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full transition-colors duration-300"
                style={{
                  backgroundColor: isPlaying ? accentHex : 'rgba(255,255,255,0.25)',
                  boxShadow: isPlaying ? `0 0 8px ${accentHex}` : 'none',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Lower Console: Minimalist Metadata + Force-Press Hardware Keycaps */}
      {activeTrack && (
        <div
          data-testid="floating-info-card"
          className="relative z-30 mx-auto flex w-full max-w-[396px] shrink-0 flex-col gap-3 px-6"
        >
          <div>
            <MarqueeText
              text={activeTrack.title}
              className="text-[20px] font-bold leading-tight tracking-tight text-white"
            />
            <MarqueeText
              text={activeTrack.artist}
              className="mt-0.5 text-[13px] font-medium text-white/62"
            />
          </div>

          <TonearmAndScrubberDriver
            isPlaying={isPlaying}
            fallbackDuration={duration || activeTrack.duration}
            accentHex={accentHex}
            tonearmElRef={tonearmElRef}
            onSeek={onSeek}
          />

          {/* Notification-Center Haptic Force-Press Hardware Buttons */}
          <div className="relative flex items-start justify-between pt-1">
            <ForceHardwareKey
              testId="play-pause-btn"
              ariaLabel={isPlaying ? 'Press firmly to pause' : 'Press firmly to play'}
              label={isPlaying ? 'Pause' : 'Play'}
              active={isPlaying}
              accentHex={accentHex}
              onTrigger={onTogglePlay}
            />

            <div className="flex items-start gap-3">
              <ForceHardwareKey
                testId="prev-track-btn"
                ariaLabel="Press firmly for previous song"
                accentHex={accentHex}
                onTrigger={onPrev}
              >
                <SkipBack className="h-3.5 w-3.5 fill-current" />
              </ForceHardwareKey>

              <ForceHardwareKey
                testId="next-track-btn"
                ariaLabel="Press firmly for next song"
                accentHex={accentHex}
                onTrigger={onNext}
              >
                <SkipForward className="h-3.5 w-3.5 fill-current" />
              </ForceHardwareKey>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
