import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Disc3,
  FolderOpen,
  Info,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-react'
import { getAppIconOption, loadSelectedAppIconId, subscribeSelectedAppIcon } from '../services/appIconService.ts'
import { generatePreblurredVariants, getCachedBlurVariants } from '../services/coverBlurCache.ts'
import type { GlassSettings, TrackRecord } from '../types/music.ts'
import { formatTime, hexToRgbTriplet } from '../utils/format.ts'
import { LiquidScrubber } from './LiquidScrubber.tsx'
import { MarqueeText } from './MarqueeText.tsx'
import { MiniWaveform } from './MiniWaveform.tsx'
import { VanshBrandMark } from './VanshBrandMark.tsx'

interface PlayerCarouselProps {
  tracks: TrackRecord[]
  activeIndex: number
  isPlaying: boolean
  duration: number
  shuffle: boolean
  loop: boolean
  settings: GlassSettings
  isImporting: boolean
  onSelectIndex: (index: number) => void
  onTogglePlay: () => void
  onNext: () => void
  onPrev: () => void
  onSeek: (seconds: number) => void
  onToggleShuffle: () => void
  onToggleLoop: () => void
  onOpenInfo: (track: TrackRecord) => void
  onImportFiles: () => void
  onLoadDemoTracks: () => void
}

interface SlideDomRefs {
  rootEl: HTMLDivElement | null
  cardLayerEl: HTMLDivElement | null
  cloudLayerEl: HTMLDivElement | null
  blurEl: HTMLImageElement | null
}

/**
 * Exact solver for CSS cubic-bezier(0.22, 1, 0.36, 1) (Apple iOS deceleration spring).
 */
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
    const x = sampleX(u)
    if (x < t) lo = u
    else hi = u
  }
  return sampleY(u)
}

interface SlideCardProps {
  track: TrackRecord
  index: number
  cardSize: number
  isActive: boolean
  isPlaying: boolean
  pausedScale: number
  showGlow: boolean
  gentleFloat: boolean
  isPerformance: boolean
  isVinyl: boolean
  isNoir: boolean
  registerRefs: (index: number, refs: SlideDomRefs | null) => void
  onCardTap: () => void
}

function SlideCard({
  track,
  index,
  cardSize,
  isActive,
  isPlaying,
  pausedScale,
  showGlow,
  gentleFloat,
  isPerformance,
  isVinyl,
  isNoir,
  registerRefs,
  onCardTap,
}: SlideCardProps) {
  const rootElRef = useRef<HTMLDivElement>(null)
  const cardLayerElRef = useRef<HTMLDivElement>(null)
  const cloudLayerElRef = useRef<HTMLDivElement>(null)
  const blurElRef = useRef<HTMLImageElement>(null)

  const cacheKey = `${track.id}:creamy-v2:${track.coverDataUrl?.length ?? 0}`
  const [blurPair, setBlurPair] = useState<{
    blurred: string | null
    ambient: string | null
  }>(() => {
    const cached = getCachedBlurVariants(cacheKey)
    return {
      blurred: cached?.blurredCoverDataUrl ?? track.blurredCoverDataUrl ?? null,
      ambient: cached?.ambientCoverDataUrl ?? track.ambientCoverDataUrl ?? null,
    }
  })

  useEffect(() => {
    if (!track.coverDataUrl) {
      setBlurPair({ blurred: null, ambient: null })
      return
    }
    const hit = getCachedBlurVariants(cacheKey)
    if (hit) {
      setBlurPair({
        blurred: hit.blurredCoverDataUrl,
        ambient: hit.ambientCoverDataUrl,
      })
      return
    }
    let cancelled = false
    void generatePreblurredVariants(cacheKey, track.coverDataUrl).then((pair) => {
      if (!cancelled && pair) {
        setBlurPair({
          blurred: pair.blurredCoverDataUrl,
          ambient: pair.ambientCoverDataUrl,
        })
      }
    })
    return () => {
      cancelled = true
    }
  }, [cacheKey, track.coverDataUrl])

  useLayoutEffect(() => {
    registerRefs(index, {
      rootEl: rootElRef.current,
      cardLayerEl: cardLayerElRef.current,
      cloudLayerEl: cloudLayerElRef.current,
      blurEl: blurElRef.current,
    })
    return () => registerRefs(index, null)
  }, [index, registerRefs])

  const accentRgb = hexToRgbTriplet(track.accentColor)
  const playScale = isActive ? (isPlaying ? 1 : pausedScale) : 1
  const glowOpacity = showGlow && isActive ? (isPlaying ? 0.92 : 0.24) : 0
  const blurredSrc = blurPair.blurred ?? track.coverDataUrl
  const cloudSrc = blurPair.ambient ?? blurPair.blurred ?? track.coverDataUrl

  return (
    <div
      ref={rootElRef}
      data-testid={`cover-card-${index}`}
      onClick={onCardTap}
      style={{
        width: cardSize,
        height: cardSize,
        marginLeft: -cardSize / 2,
        marginTop: -cardSize / 2,
        opacity: isActive ? 1 : 0,
        pointerEvents: isActive ? 'auto' : 'none',
      }}
      className="absolute left-1/2 top-1/2 cursor-pointer select-none will-change-transform"
    >
      {/* Tactile Apple Music Play/Pause spring wrapper */}
      <div
        className="relative h-full w-full will-change-transform"
        style={{
          transform: `scale(${playScale})`,
          transition: 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Cornerless Creamy Blurred Preview Layer — zero edges/corners, melts straight into backdrop */}
        <div
          ref={cloudLayerElRef}
          aria-hidden="true"
          className="preview-cloud-mask pointer-events-none absolute -inset-6 flex items-center justify-center will-change-[opacity]"
          style={{
            opacity: isActive ? 0 : 1,
            ...(isNoir ? { filter: 'grayscale(1) contrast(1.06)' } : {}),
          }}
        >
          {cloudSrc ? (
            <img
              src={cloudSrc}
              alt=""
              draggable={false}
              className="h-full w-full scale-[1.12] select-none object-cover opacity-90"
            />
          ) : (
            <div
              className="h-full w-full"
              style={{
                background: isPerformance
                  ? 'radial-gradient(closest-side, rgba(160,165,180,0.28) 0%, transparent 100%)'
                  : `radial-gradient(closest-side, rgba(${accentRgb}, 0.72) 0%, rgba(${accentRgb}, 0.24) 55%, transparent 100%)`,
              }}
            />
          )}
        </div>

        {/* Centered Sharp Focus Card Layer (crossfades seamlessly out into the cornerless cloud on drag/scroll) */}
        <div
          ref={cardLayerElRef}
          className="relative h-full w-full will-change-[opacity]"
          style={{ opacity: isActive ? 1 : 0 }}
        >
          {/* Soft colored ambient glow underneath active playing cover */}
          {showGlow && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-5 rounded-[36px]"
              style={{
                opacity: glowOpacity,
                transition: 'opacity 480ms cubic-bezier(0.22, 1, 0.36, 1)',
                background: `radial-gradient(circle at 50% 56%, rgba(${accentRgb}, 0.56) 0%, rgba(${accentRgb}, 0.18) 48%, transparent 74%)`,
              }}
            />
          )}

          {/* Pure GPU Cover Container with feathered corner blend */}
          <div
            className={`relative h-full w-full overflow-hidden bg-transparent ${
              isVinyl
                ? 'rounded-full border border-white/10 p-[14%]'
                : 'cover-feather-mask rounded-[26px]'
            } ${gentleFloat && isActive && isPlaying ? 'cover-float-active' : ''}`}
            style={{
              boxShadow: isPerformance
                ? '0 16px 38px rgba(0, 0, 0, 0.65)'
                : '0 22px 54px rgba(0, 0, 0, 0.42)',
              ...(isVinyl
                ? {
                    background:
                      'repeating-radial-gradient(circle at 50% 50%, #0d0e13 0px, #0d0e13 3px, #161820 4px, #0d0e13 5px)',
                  }
                : {}),
              ...(isNoir ? { filter: 'grayscale(1) contrast(1.12)' } : {}),
            }}
          >
            <div
              className={`relative h-full w-full overflow-hidden ${
                isVinyl
                  ? `rounded-full border border-white/20 ${
                      isActive && isPlaying ? 'vinyl-disc-spin' : 'vinyl-disc-paused'
                    }`
                  : 'h-full w-full'
              }`}
            >
              {/* Sharp album art base */}
              {track.coverDataUrl ? (
                <img
                  src={track.coverDataUrl}
                  alt={`${track.title} album art`}
                  draggable={false}
                  className="pointer-events-none h-full w-full select-none object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{
                    background: isPerformance
                      ? '#111114'
                      : `linear-gradient(145deg, ${track.accentColor}cc, #0b1020)`,
                  }}
                >
                  <Disc3 className="h-16 w-16 text-white/75" strokeWidth={1.3} />
                </div>
              )}

              {/* Creamy rack-focus pre-blurred cover layer */}
              {blurredSrc && (
                <img
                  ref={blurElRef}
                  src={blurredSrc}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover will-change-[opacity]"
                  style={{ opacity: isActive ? 0 : 1 }}
                />
              )}

              {/* Vinyl center spindle hole */}
              {isVinyl && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30 bg-[#07080c] shadow-inner"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function PlayerCarousel({
  tracks,
  activeIndex,
  isPlaying,
  duration,
  shuffle,
  loop,
  settings,
  isImporting,
  onSelectIndex,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onToggleLoop,
  onOpenInfo,
  onImportFiles,
  onLoadDemoTracks,
}: PlayerCarouselProps) {
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight : 844,
  }))
  const [appIconId, setAppIconId] = useState(() => loadSelectedAppIconId())

  useEffect(() => subscribeSelectedAppIcon(setAppIconId), [])

  useEffect(() => {
    const updateSize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight })
    }
    window.addEventListener('resize', updateSize)
    return () => window.removeEventListener('resize', updateSize)
  }, [])

  const isPerformance = settings.interfaceMode === 'performance'
  const isVinyl = settings.interfaceMode === 'vinyl'
  const isNoir = settings.interfaceMode === 'noir'
  const showCoverGlow = settings.showCoverGlow && !isPerformance && !isNoir
  const gestureMode = settings.carouselGesture
  const isVerticalAxis = gestureMode === 'scroll'

  const cardSize = useMemo(() => {
    if (isVerticalAxis) {
      const ratio = settings.compactPlayer ? 0.62 : 0.68
      const maxPx = settings.compactPlayer ? 254 : 280
      const vwTarget = viewport.width * ratio
      const heightBudget = Math.max(184, (viewport.height - (settings.compactPlayer ? 415 : 405)) * 0.86)
      return Math.round(Math.max(184, Math.min(maxPx, vwTarget, heightBudget)))
    }
    const ratio = settings.compactPlayer ? 0.68 : 0.74
    const maxPx = settings.compactPlayer ? 292 : 320
    const vwTarget = viewport.width * ratio
    const heightBudget = Math.max(196, (viewport.height - (settings.compactPlayer ? 360 : 348)) * 0.85)
    return Math.round(Math.max(196, Math.min(maxPx, vwTarget, heightBudget)))
  }, [viewport.width, viewport.height, settings.compactPlayer, isVerticalAxis])

  const pitch = useMemo(() => {
    const gap = isVerticalAxis
      ? 14
      : Math.max(10, Math.min(22, viewport.width * 0.032))
    return Math.round(cardSize * (0.5 + settings.sideCoverScale * 0.5) + gap)
  }, [cardSize, settings.sideCoverScale, viewport.width, isVerticalAxis])

  const [windowCenter, setWindowCenter] = useState(activeIndex)
  const windowCenterRef = useRef(activeIndex)
  const trackCountRef = useRef(tracks.length)
  trackCountRef.current = tracks.length

  const slideRefsMap = useRef<Map<number, SlideDomRefs>>(new Map())
  const textParallaxRef = useRef<HTMLDivElement | null>(null)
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
  const sideScaleRef = useRef(settings.sideCoverScale)
  sideScaleRef.current = settings.sideCoverScale
  const sideBlurStrengthRef = useRef(Math.max(0.45, Math.min(1, settings.rackFocusSideBlur / 14)))
  sideBlurStrengthRef.current = Math.max(0.45, Math.min(1, settings.rackFocusSideBlur / 14))
  const isVerticalAxisRef = useRef(isVerticalAxis)
  isVerticalAxisRef.current = isVerticalAxis
  const coverTiltRef = useRef(settings.coverTiltDeg)
  coverTiltRef.current = settings.coverTiltDeg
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
    const minScale = sideScaleRef.current
    const curIdx = activeIndexRef.current
    const blurScale = sideBlurStrengthRef.current
    const vertical = isVerticalAxisRef.current
    const maxTilt = coverTiltRef.current
    const dragDelta = worldOffset + curIdx * curPitch
    const travel = Math.abs(dragDelta)
    const travelReveal = travel < 4 ? 0 : Math.min(1, (travel - 4) / Math.max(1, curPitch * 0.2))

    slideRefsMap.current.forEach((refs, idx) => {
      if (!refs.rootEl) return
      const dAxis = idx * curPitch + worldOffset
      const signedDist = dAxis / curPitch
      const absDist = Math.abs(signedDist)
      const absAxis = Math.abs(dAxis)
      const knee = curPitch * 0.68
      const visualAxis =
        absAxis <= knee ? dAxis : Math.sign(dAxis) * (knee + (absAxis - knee) * 0.62)
      const slideScale = Math.max(0.6, 1 - (1 - minScale) * Math.min(1.85, absDist))
      const baseOpacity = absDist <= 2.65 ? Math.max(0, 1 - absDist * 0.36) : 0
      const matchesDirection = (idx - curIdx) * dragDelta < 0
      const effectiveReveal = matchesDirection ? travelReveal : 0
      const slideOpacity = idx === curIdx ? baseOpacity : baseOpacity * effectiveReveal
      const tiltDeg = Math.max(-1.2, Math.min(1.2, signedDist)) * -maxTilt

      refs.rootEl.style.transform = vertical
        ? `perspective(900px) translate3d(0, ${visualAxis.toFixed(2)}px, 0) scale(${slideScale.toFixed(4)}) rotateX(${(-tiltDeg).toFixed(2)}deg)`
        : `perspective(900px) translate3d(${visualAxis.toFixed(2)}px, 0, 0) scale(${slideScale.toFixed(4)}) rotateY(${tiltDeg.toFixed(2)}deg)`
      refs.rootEl.style.opacity = slideOpacity.toFixed(3)
      refs.rootEl.style.pointerEvents = idx === curIdx || effectiveReveal > 0.05 ? 'auto' : 'none'
      refs.rootEl.style.zIndex = String(Math.round(50 - absDist * 10))

      if (refs.cardLayerEl) {
        const cardOpacity = Math.max(0, 1 - Math.min(1, absDist / 0.54))
        refs.cardLayerEl.style.opacity = cardOpacity.toFixed(3)
      }
      if (refs.cloudLayerEl) {
        const cloudOpacity = Math.min(1, Math.pow(Math.min(1, absDist / 0.42), 0.72))
        refs.cloudLayerEl.style.opacity = cloudOpacity.toFixed(3)
      }
      if (refs.blurEl) {
        const blurOpacity = Math.min(1, Math.pow(Math.min(1, absDist / 0.44), 0.8) * blurScale)
        refs.blurEl.style.opacity = blurOpacity.toFixed(3)
      }
    })

    // Subtle 3D parallax on Title & Artist text relative to active drag axis
    if (textParallaxRef.current) {
      const pOffset = Math.max(-22, Math.min(22, dragDelta * 0.09))
      textParallaxRef.current.style.transform = vertical
        ? `translate3d(0, ${pOffset.toFixed(2)}px, 0)`
        : `translate3d(${pOffset.toFixed(2)}px, 0, 0)`
    }
  }, [])

  const registerSlideRefs = useCallback((idx: number, refs: SlideDomRefs | null) => {
    if (refs) {
      slideRefsMap.current.set(idx, refs)
    } else {
      slideRefsMap.current.delete(idx)
    }
  }, [])

  const cancelSnapAnimation = useCallback(() => {
    if (snapRafRef.current !== null) {
      window.cancelAnimationFrame(snapRafRef.current)
      snapRafRef.current = null
    }
  }, [])

  const animateWorldOffsetTo = useCallback(
    (targetOffset: number, durationMs = 420) => {
      cancelSnapAnimation()
      const startOffset = worldOffsetRef.current
      const delta = targetOffset - startOffset
      if (Math.abs(delta) < 0.5) {
        worldOffsetRef.current = targetOffset
        applyVisualFrame(targetOffset)
        return
      }

      const startTime = performance.now()
      const tick = (now: number) => {
        const elapsed = now - startTime
        const t = Math.min(1, elapsed / durationMs)
        const eased = cubicBezierEaseOut(t)
        const nextOffset = startOffset + delta * eased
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
    [applyVisualFrame, cancelSnapAnimation, syncWindowCenter],
  )

  const prevIndexRef = useRef(activeIndex)
  const prevPitchRef = useRef(pitch)
  const prevAxisRef = useRef(isVerticalAxis)

  useLayoutEffect(() => {
    const target = -activeIndex * pitch
    const prevIdx = prevIndexRef.current
    const indexChanged = prevIdx !== activeIndex
    const pitchChanged = prevPitchRef.current !== pitch
    const axisChanged = prevAxisRef.current !== isVerticalAxis
    prevIndexRef.current = activeIndex
    prevPitchRef.current = pitch
    prevAxisRef.current = isVerticalAxis

    if (dragStateRef.current.active) {
      applyVisualFrame(worldOffsetRef.current)
      return
    }

    if (axisChanged || (pitchChanged && !indexChanged)) {
      cancelSnapAnimation()
      worldOffsetRef.current = target
      syncWindowCenter(target)
      applyVisualFrame(target)
    } else if (indexChanged) {
      const distFromTarget = Math.abs(worldOffsetRef.current - target)
      if (Math.abs(activeIndex - prevIdx) > 5 && distFromTarget > pitch * 5.2) {
        const dir = Math.sign(activeIndex - prevIdx)
        worldOffsetRef.current = -(activeIndex - dir) * pitch
        syncWindowCenter(worldOffsetRef.current)
        applyVisualFrame(worldOffsetRef.current)
      }
      const extraMs = Math.min(260, Math.round(distFromTarget * 0.22))
      animateWorldOffsetTo(target, Math.min(760, snapDurationRef.current + extraMs))
    } else {
      applyVisualFrame(worldOffsetRef.current)
    }
  }, [
    activeIndex,
    windowCenter,
    pitch,
    isVerticalAxis,
    settings.sideCoverScale,
    settings.rackFocusSideBlur,
    settings.coverTiltDeg,
    applyVisualFrame,
    animateWorldOffsetTo,
    cancelSnapAnimation,
    syncWindowCenter,
  ])

  useEffect(() => {
    return () => {
      cancelSnapAnimation()
      if (dragMoveRafRef.current !== null) {
        window.cancelAnimationFrame(dragMoveRafRef.current)
      }
      if (wheelRafRef.current !== null) {
        window.cancelAnimationFrame(wheelRafRef.current)
      }
      if (wheelIdleTimerRef.current !== null) {
        window.clearTimeout(wheelIdleTimerRef.current)
      }
    }
  }, [cancelSnapAnimation])

  useEffect(() => {
    if (tracks.length === 0) return
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      if (e.key === 'ArrowRight' || (isVerticalAxis && e.key === 'ArrowDown')) {
        e.preventDefault()
        onNext()
      } else if (e.key === 'ArrowLeft' || (isVerticalAxis && e.key === 'ArrowUp')) {
        e.preventDefault()
        onPrev()
      } else if (e.key === ' ') {
        e.preventDefault()
        onTogglePlay()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [tracks.length, isVerticalAxis, onNext, onPrev, onTogglePlay])

  const computeDragDelta = (dx: number, dy: number): number => {
    if (gestureMode === 'swipe') return dx
    if (gestureMode === 'scroll') return dy
    return Math.abs(dx) >= Math.abs(dy) ? dx : dy
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (tracks.length === 0 || e.button !== 0) return
    cancelSnapAnimation()
    if (wheelIdleTimerRef.current !== null) {
      window.clearTimeout(wheelIdleTimerRef.current)
      wheelIdleTimerRef.current = null
    }
    const now = performance.now()
    dragStateRef.current = {
      active: true,
      didDrag: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startOffset: worldOffsetRef.current,
      samples: [{ delta: 0, t: now }],
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current
    if (!drag.active || e.pointerId !== drag.pointerId) return

    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    const rawDelta = computeDragDelta(dx, dy)

    if (Math.abs(rawDelta) > 6) {
      drag.didDrag = true
    }

    const now = performance.now()
    drag.samples.push({ delta: rawDelta, t: now })
    if (drag.samples.length > 6) drag.samples.shift()

    // 1:1 close tracking within 0.85 track width, progressive sweep gain beyond for multi-song jumps
    const absRaw = Math.abs(rawDelta)
    const breakPoint = pitch * 0.85
    const gainedDelta =
      absRaw <= breakPoint
        ? rawDelta
        : Math.sign(rawDelta) * (breakPoint + (absRaw - breakPoint) * 1.85)

    let nextOffset = drag.startOffset + gainedDelta
    const maxOffset = 0
    const minOffset = -(tracks.length - 1) * pitch
    if (nextOffset > maxOffset) {
      const over = nextOffset - maxOffset
      nextOffset = maxOffset + (over * 0.28) / (1 + over / (pitch * 2.5))
    } else if (nextOffset < minOffset) {
      const over = nextOffset - minOffset
      nextOffset = minOffset + (over * 0.28) / (1 + Math.abs(over) / (pitch * 2.5))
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
        animateWorldOffsetTo(-activeIndex * pitch, 180)
      }
      return
    }

    const samples = drag.samples
    const newest = samples[samples.length - 1]
    let oldest = samples[0]
    for (let i = samples.length - 2; i >= 0; i--) {
      if (newest.t - samples[i].t <= 90) {
        oldest = samples[i]
      } else {
        break
      }
    }
    const dt = Math.max(1, newest.t - oldest.t)
    const velocity = ((newest.delta - oldest.delta) / dt) * 1000

    const virtualIdx = -worldOffsetRef.current / Math.max(1, pitch)
    const rawBoost = -velocity / (Math.max(1, pitch) * 2.8)
    const boostMag = Math.abs(rawBoost)
    const scaledBoost = boostMag <= 0.54 ? boostMag : Math.min(3.8, 0.54 + (boostMag - 0.54) * 1.35)
    const velocityBoost = Math.sign(rawBoost) * scaledBoost
    const targetIdx = Math.max(
      0,
      Math.min(tracks.length - 1, Math.round(virtualIdx + velocityBoost)),
    )

    const baseSnap = snapDurationRef.current
    const jumpDistance = Math.abs(targetIdx - virtualIdx)
    const durationMs = Math.round(
      Math.max(
        200,
        Math.min(760, baseSnap - Math.min(130, Math.abs(velocity) * 0.06) + jumpDistance * 40),
      ),
    )

    if (targetIdx !== activeIndex) {
      onSelectIndex(targetIdx)
      animateWorldOffsetTo(-targetIdx * pitch, durationMs)
    } else {
      animateWorldOffsetTo(-targetIdx * pitch, durationMs)
    }

    window.setTimeout(() => {
      dragStateRef.current.didDrag = false
    }, 60)
  }

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (gestureMode === 'swipe' || tracks.length <= 1) return
    const primaryDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
    if (Math.abs(primaryDelta) < 1) return

    cancelSnapAnimation()
    const scrollGain = 1.45
    let nextOffset = worldOffsetRef.current - primaryDelta * scrollGain
    const maxOffset = pitch * 0.22
    const minOffset = -(tracks.length - 1) * pitch - pitch * 0.22
    if (nextOffset > 0) {
      nextOffset = Math.min(maxOffset, nextOffset * 0.35)
    } else if (nextOffset < -(tracks.length - 1) * pitch) {
      const bound = -(tracks.length - 1) * pitch
      const over = nextOffset - bound
      nextOffset = Math.max(minOffset, bound + over * 0.35)
    }

    worldOffsetRef.current = nextOffset
    syncWindowCenter(nextOffset)
    if (wheelRafRef.current === null) {
      wheelRafRef.current = window.requestAnimationFrame(() => {
        wheelRafRef.current = null
        applyVisualFrame(worldOffsetRef.current)
      })
    }

    if (wheelIdleTimerRef.current !== null) {
      window.clearTimeout(wheelIdleTimerRef.current)
    }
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

      if (targetIdx !== curIdx) {
        onSelectIndex(targetIdx)
      }
      animateWorldOffsetTo(-targetIdx * curPitch, snapDurationRef.current)
    }, 150)
  }

  // Sliding 5-slide GPU virtualization centered on the live scroll/drag offset
  const visibleSlides = useMemo(() => {
    if (tracks.length === 0) return []
    const start = Math.max(0, windowCenter - 2)
    const end = Math.min(tracks.length - 1, windowCenter + 2)
    const items: { track: TrackRecord; index: number }[] = []
    for (let i = start; i <= end; i++) {
      items.push({ track: tracks[i], index: i })
    }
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
          <VanshBrandMark theme={settings.interfaceMode} />
        </div>
        <div className="liquid-glass relative w-full max-w-[332px] overflow-hidden rounded-[26px] p-6 text-center">
          <div className="relative z-10 flex flex-col items-center">
            <div className="mb-4 h-16 w-16 overflow-hidden rounded-2xl border border-white/20 shadow-lg">
              <img
                src={getAppIconOption(appIconId).previewUrl}
                alt="Music icon"
                draggable={false}
                className="h-full w-full object-cover"
              />
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-white">
              Music
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-white/70">
              Import songs directly from your iPhone Files app or load 4 offline synth tracks to
              experience the Liquid Glass blur carousel.
            </p>

            <div className="mt-5 flex w-full flex-col gap-2.5">
              <button
                type="button"
                disabled={isImporting}
                onClick={onImportFiles}
                className="liquid-glass-interactive press-spring flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold text-white"
              >
                <FolderOpen className="h-4 w-4" />
                <span>{isImporting ? 'Importing Audio...' : 'Import from Files'}</span>
              </button>

              <button
                type="button"
                disabled={isImporting}
                onClick={onLoadDemoTracks}
                className="liquid-glass-dark-capsule press-spring flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-medium text-white/90"
              >
                <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                <span>Load 4 Offline Demo Tracks</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="relative z-10 flex h-full w-full flex-col items-center justify-center overflow-hidden"
      style={{
        paddingTop: 'max(14px, env(safe-area-inset-top))',
        paddingBottom: 'var(--bottom-nav-clearance)',
      }}
    >
      {/* Top Bar: Vansh Brand Mark (Top Left) + Track Status (Center/Right) */}
      <div className="relative mb-3 flex min-h-[26px] w-full items-center justify-center px-5">
        <div className="absolute left-5 top-1/2 -translate-y-1/2">
          <VanshBrandMark theme={settings.interfaceMode} />
        </div>

        {isPerformance ? (
          <div className="text-[11px] font-medium tracking-wider text-white/40 tabular-nums">
            {activeIndex + 1} / {tracks.length}
          </div>
        ) : (
          <div className="liquid-glass relative flex items-center gap-2 rounded-full px-3.5 py-1 text-[10.5px] font-medium tracking-wide text-white/88 tabular-nums">
            <span
              className={`relative z-10 h-1.5 w-1.5 rounded-full transition-all duration-300 ${
                isPlaying ? 'scale-110 bg-white shadow-[0_0_8px_#fff]' : 'bg-white/40'
              }`}
            />
            <span className="relative z-10">
              {activeIndex + 1} / {tracks.length}
            </span>
            {activeTrack && (
              <span className="relative z-10 border-l border-white/15 pl-2 text-[9.5px] uppercase tracking-wider text-white/68">
                {activeTrack.formatLabel.split('·')[0].trim()}
              </span>
            )}
          </div>
        )}
      </div>

      {/* 60fps Ref-Based 3-Slide Virtualized Carousel Stage (Horizontal Swipe OR Vertical Top/Bottom Scroll) */}
      <div
        data-testid="player-carousel-stage"
        data-axis={isVerticalAxis ? 'vertical' : 'horizontal'}
        className={`relative w-full shrink-0 cursor-grab overflow-hidden active:cursor-grabbing ${
          gestureMode === 'swipe' ? 'touch-pan-y' : 'touch-none'
        }`}
        style={{
          height: isVerticalAxis ? cardSize + 104 : cardSize + 24,
          ...(isVerticalAxis
            ? {
                WebkitMaskImage:
                  'linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%)',
                maskImage:
                  'linear-gradient(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%)',
              }
            : {}),
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
      >
        {visibleSlides.map(({ track, index }) => (
          <SlideCard
            key={track.id}
            track={track}
            index={index}
            cardSize={cardSize}
            isActive={index === activeIndex}
            isPlaying={isPlaying}
            pausedScale={settings.pausedCoverScale}
            showGlow={showCoverGlow}
            gentleFloat={settings.nowPlayingFloat && !isPerformance}
            isPerformance={isPerformance}
            isVinyl={isVinyl}
            isNoir={isNoir}
            registerRefs={registerSlideRefs}
            onCardTap={() => {
              if (dragStateRef.current.didDrag) return
              if (index === activeIndex) {
                onTogglePlay()
              } else {
                onSelectIndex(index)
              }
            }}
          />
        ))}
      </div>

      {/* Stationary Control Panel Directly Under Song Preview */}
      {activeTrack && (
        <div
          data-testid="floating-info-card"
          style={{ width: isVerticalAxis ? Math.max(cardSize, Math.min(312, viewport.width * 0.78)) : cardSize }}
          className={`liquid-glass relative z-20 shrink-0 overflow-hidden rounded-[24px] ${
            settings.compactPlayer || isVerticalAxis ? 'mt-3 px-3.5 py-2.5' : 'mt-4 px-3.5 py-3'
          }`}
        >
          <div className="relative z-10 flex flex-col gap-2.5">
            {/* Top Row: Parallax Title & Artist | Mini Waveform | Duration Info Pill */}
            <div className="flex items-center justify-between gap-2">
              <div ref={textParallaxRef} className="min-w-0 flex-1 will-change-transform">
                <MarqueeText
                  text={activeTrack.title}
                  className="text-[14.5px] font-semibold leading-tight tracking-tight text-white"
                />
                <p className="mt-0.5 truncate text-[11.5px] font-medium text-white/70">
                  {activeTrack.artist}
                </p>
              </div>

              {settings.showMiniWaveform && (
                <div className="shrink-0">
                  <MiniWaveform isPlaying={isPlaying} />
                </div>
              )}

              <button
                type="button"
                onClick={() => onOpenInfo(activeTrack)}
                aria-label="Open track information"
                className="liquid-glass-interactive press-spring flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold text-white/92 tabular-nums"
              >
                <span>{formatTime(duration || activeTrack.duration)}</span>
                <Info className="h-3 w-3 text-white/78" />
              </button>
            </div>

            {/* Middle Row: Isolated Progress Bar (zero parent re-renders) */}
            <LiquidScrubber
              fallbackDuration={duration || activeTrack.duration}
              performanceMode={isPerformance}
              onSeek={onSeek}
            />

            {/* Bottom Row: Tactile Apple Music Micro-Spring Controls (scale 0.93 on touch) */}
            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label="Toggle shuffle"
                aria-pressed={shuffle}
                className={`press-spring flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  shuffle
                    ? 'liquid-glass-interactive text-white'
                    : 'text-white/66 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous track"
                className="liquid-glass-dark-capsule press-spring flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/92"
              >
                <SkipBack className="h-4 w-4 fill-white/92" />
              </button>

              <button
                type="button"
                data-testid="play-pause-btn"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="liquid-glass-interactive press-spring relative flex h-9 flex-1 items-center justify-center gap-1.5 overflow-hidden rounded-full px-3 text-xs font-semibold text-white"
              >
                {isPlaying ? (
                  <>
                    <Pause className="relative z-10 h-3.5 w-3.5 fill-white" />
                    <span className="relative z-10">Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="relative z-10 h-3.5 w-3.5 fill-white" />
                    <span className="relative z-10">Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label="Next track"
                className="liquid-glass-dark-capsule press-spring flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/92"
              >
                <SkipForward className="h-4 w-4 fill-white/92" />
              </button>

              <button
                type="button"
                onClick={onToggleLoop}
                aria-label="Toggle repeat track"
                aria-pressed={loop}
                className={`press-spring flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  loop
                    ? 'liquid-glass-interactive text-white'
                    : 'text-white/66 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
