import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Disc3,
  FolderOpen,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { audioEngine, type AudioProgressSnapshot } from '../services/audioEngine.ts'
import { generatePreblurredVariants, getCachedBlurVariants } from '../services/coverBlurCache.ts'
import type { GlassSettings, TrackRecord } from '../types/music.ts'
import { formatTime, hexToRgbTriplet } from '../utils/format.ts'
import { MarqueeText } from './MarqueeText.tsx'
import { MiniWaveform } from './MiniWaveform.tsx'
import { VanshBrandMark } from './VanshBrandMark.tsx'

interface GlassDeckPlayerProps {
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

interface DeckSlideRefs {
  rootEl: HTMLDivElement | null
  blurEl: HTMLImageElement | null
  dimEl: HTMLDivElement | null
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
 * Isolated progress scrubber inside the embedded dark mini-player pill so ticks
 * never trigger re-renders across the 5-card fanned deck.
 */
function DeckMiniScrubber({
  fallbackDuration,
  onSeek,
}: {
  fallbackDuration: number
  onSeek: (seconds: number) => void
}) {
  const [snap, setSnap] = useState<AudioProgressSnapshot>(() =>
    audioEngine.getProgressSnapshot(),
  )
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => audioEngine.subscribeProgress(setSnap), [])

  const effDuration = snap.duration > 0 ? snap.duration : fallbackDuration
  const pct =
    effDuration > 0 ? Math.max(0, Math.min(100, (snap.currentTime / effDuration) * 100)) : 0

  const seekFromClientX = (clientX: number) => {
    const el = barRef.current
    if (!el || effDuration <= 0) return
    const rect = el.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)))
    onSeek(ratio * effDuration)
  }

  return (
    <div
      ref={barRef}
      role="slider"
      aria-label="Seek audio position"
      aria-valuemin={0}
      aria-valuemax={Math.round(effDuration)}
      aria-valuenow={Math.round(snap.currentTime)}
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation()
        seekFromClientX(e.clientX)
      }}
      className="relative mt-1 h-[6px] w-full cursor-pointer touch-none pt-[3px]"
      title={`${formatTime(snap.currentTime)} / ${formatTime(effDuration)}`}
    >
      <div className="h-[2.5px] w-full overflow-hidden rounded-full bg-white/18">
        <div
          className="h-full rounded-full bg-white/92 transition-[width] duration-75"
          style={{ width: `${pct.toFixed(2)}%` }}
        />
      </div>
    </div>
  )
}

function DeckCard({
  track,
  index,
  cardW,
  cardH,
  isActive,
  isPlaying,
  pausedScale,
  showGlow,
  registerRefs,
  onTap,
}: {
  track: TrackRecord
  index: number
  cardW: number
  cardH: number
  isActive: boolean
  isPlaying: boolean
  pausedScale: number
  showGlow: boolean
  registerRefs: (index: number, refs: DeckSlideRefs | null) => void
  onTap: () => void
}) {
  const rootElRef = useRef<HTMLDivElement>(null)
  const blurElRef = useRef<HTMLImageElement>(null)
  const dimElRef = useRef<HTMLDivElement>(null)

  const cacheKey = `${track.id}:creamy-v2:${track.coverDataUrl?.length ?? 0}`
  const [blurredSrc, setBlurredSrc] = useState<string | null>(() => {
    return (
      getCachedBlurVariants(cacheKey)?.blurredCoverDataUrl ??
      track.blurredCoverDataUrl ??
      null
    )
  })

  useEffect(() => {
    if (!track.coverDataUrl) {
      setBlurredSrc(null)
      return
    }
    const hit = getCachedBlurVariants(cacheKey)
    if (hit?.blurredCoverDataUrl) {
      setBlurredSrc(hit.blurredCoverDataUrl)
      return
    }
    let cancelled = false
    void generatePreblurredVariants(cacheKey, track.coverDataUrl).then((pair) => {
      if (!cancelled && pair?.blurredCoverDataUrl) {
        setBlurredSrc(pair.blurredCoverDataUrl)
      }
    })
    return () => {
      cancelled = true
    }
  }, [cacheKey, track.coverDataUrl])

  useLayoutEffect(() => {
    registerRefs(index, {
      rootEl: rootElRef.current,
      blurEl: blurElRef.current,
      dimEl: dimElRef.current,
    })
    return () => registerRefs(index, null)
  }, [index, registerRefs])

  const accentRgb = hexToRgbTriplet(track.accentColor)
  const playScale = isActive ? (isPlaying ? 1 : pausedScale) : 1

  return (
    <div
      ref={rootElRef}
      data-testid={`deck-card-${index}`}
      onClick={onTap}
      style={{
        width: cardW,
        height: cardH,
        marginLeft: -cardW / 2,
        marginTop: -cardH / 2,
      }}
      className="absolute left-1/2 top-1/2 cursor-pointer select-none will-change-transform"
    >
      <div
        className="relative h-full w-full will-change-transform"
        style={{
          transform: `scale(${playScale})`,
          transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Warm glow behind active center card */}
        {showGlow && isActive && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 rounded-[26px]"
            style={{
              opacity: isPlaying ? 0.85 : 0.35,
              transition: 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)',
              background: `radial-gradient(circle at 50% 45%, rgba(${accentRgb}, 0.55) 0%, rgba(${accentRgb}, 0.16) 52%, transparent 78%)`,
            }}
          />
        )}

        {/* Frosted Poster Card Shell matching CoverFlow Glass Aesthetic */}
        <div
          className="relative flex h-full w-full flex-col overflow-hidden rounded-[20px] border border-white/25 bg-black/55"
          style={{
            boxShadow: isActive
              ? '0 22px 44px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.38)'
              : '0 14px 30px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
          }}
        >
          {/* Album Artwork Upper 78% */}
          <div className="relative flex-1 overflow-hidden">
            {track.coverDataUrl ? (
              <img
                src={track.coverDataUrl}
                alt={`${track.title} cover`}
                draggable={false}
                className="pointer-events-none h-full w-full select-none object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center"
                style={{
                  background: `linear-gradient(145deg, ${track.accentColor}cc, #0a0c14)`,
                }}
              >
                <Disc3 className="h-14 w-14 text-white/75" strokeWidth={1.3} />
              </div>
            )}

            {/* Pre-blurred depth layer fading in smoothly on outer fanned cards */}
            {(blurredSrc || track.coverDataUrl) && (
              <img
                ref={blurElRef}
                src={blurredSrc ?? track.coverDataUrl ?? undefined}
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover will-change-[opacity]"
                style={{ opacity: isActive ? 0 : 0.7 }}
              />
            )}
          </div>

          {/* Integrated Frosted Caption Bar inside Bottom Edge of Every Fanned Card */}
          <div
            className="relative z-10 flex flex-col items-center justify-center border-t border-white/12 px-2.5 py-2 text-center"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(26,28,36,0.72) 100%)',
            }}
          >
            <p className="w-full truncate text-[12px] font-semibold leading-tight text-white">
              {track.artist}
            </p>
            <p className="mt-0.5 w-full truncate text-[10px] font-medium leading-tight text-white/70">
              {track.title}
            </p>
          </div>

          {/* Depth Dimming Overlay on Fanned Outer Cards */}
          <div
            ref={dimElRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-black will-change-[opacity]"
            style={{ opacity: isActive ? 0 : 0.25 }}
          />
        </div>
      </div>
    </div>
  )
}

export function GlassDeckPlayer({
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
}: GlassDeckPlayerProps) {
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight : 844,
  }))
  const [isMuted, setIsMuted] = useState(() => audioEngine.getMuted())

  useEffect(() => {
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const cardW = useMemo(() => {
    const wCap = settings.compactPlayer ? 176 : 196
    const hCap = Math.round((viewport.height - 340) * 0.56)
    return Math.round(Math.max(146, Math.min(wCap, viewport.width * 0.48, hCap)))
  }, [viewport.width, viewport.height, settings.compactPlayer])

  const cardH = Math.round(cardW * 1.24)
  const stepPx = Math.round(cardW * 0.46)
  const gestureMode = settings.carouselGesture
  const isVerticalAxis = gestureMode === 'scroll'

  const [windowCenter, setWindowCenter] = useState(activeIndex)
  const windowCenterRef = useRef(activeIndex)
  const trackCountRef = useRef(tracks.length)
  trackCountRef.current = tracks.length

  const slideRefsMap = useRef<Map<number, DeckSlideRefs>>(new Map())
  const worldOffsetRef = useRef(-activeIndex * stepPx)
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
  const stepRef = useRef(stepPx)
  stepRef.current = stepPx
  const cardWRef = useRef(cardW)
  cardWRef.current = cardW
  const verticalRef = useRef(isVerticalAxis)
  verticalRef.current = isVerticalAxis
  const snapDurationRef = useRef(settings.snapDurationMs)
  snapDurationRef.current = settings.snapDurationMs

  const syncWindowCenter = useCallback((worldOffset: number) => {
    const count = trackCountRef.current
    if (count <= 0) return
    const step = Math.max(1, stepRef.current)
    const liveIdx = Math.max(0, Math.min(count - 1, Math.round(-worldOffset / step)))
    if (liveIdx !== windowCenterRef.current) {
      windowCenterRef.current = liveIdx
      setWindowCenter(liveIdx)
    }
  }, [])

  const applyDeckFrame = useCallback((worldOffset: number) => {
    const step = Math.max(1, stepRef.current)
    const w = cardWRef.current
    const vertical = verticalRef.current

    slideRefsMap.current.forEach((refs, idx) => {
      if (!refs.rootEl) return
      const signedDist = idx + worldOffset / step
      const absDist = Math.abs(signedDist)
      const dir = Math.sign(signedDist)

      // 5-Card Fanned CoverFlow Geometry
      let offsetPx = 0
      if (absDist <= 1) {
        offsetPx = dir * absDist * (w * 0.37)
      } else if (absDist <= 2) {
        offsetPx = dir * w * (0.37 + (absDist - 1) * 0.27)
      } else {
        offsetPx = dir * w * (0.64 + (absDist - 2) * 0.16)
      }

      const dropY = vertical ? 0 : Math.min(2.2, absDist) * 4.5
      const scale =
        absDist <= 1
          ? 1 - 0.13 * absDist
          : Math.max(0.58, 0.87 - 0.13 * (absDist - 1))
      const tiltDeg = -dir * Math.min(18, absDist * 7.5)
      const opacity =
        absDist <= 2
          ? 1 - 0.12 * absDist
          : Math.max(0, 0.76 - (absDist - 2) * 1.05)

      refs.rootEl.style.transform = vertical
        ? `perspective(950px) translate3d(0, ${offsetPx.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotateX(${(-tiltDeg).toFixed(2)}deg)`
        : `perspective(950px) translate3d(${offsetPx.toFixed(2)}px, ${dropY.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotateY(${tiltDeg.toFixed(2)}deg)`
      refs.rootEl.style.opacity = opacity.toFixed(3)
      refs.rootEl.style.zIndex = String(Math.round(60 - absDist * 14))
      refs.rootEl.style.pointerEvents = opacity > 0.08 ? 'auto' : 'none'

      if (refs.blurEl) {
        const blurOp = absDist < 0.08 ? 0 : Math.min(0.92, Math.pow(absDist / 2.0, 0.85) * 0.9)
        refs.blurEl.style.opacity = blurOp.toFixed(3)
      }
      if (refs.dimEl) {
        refs.dimEl.style.opacity = Math.min(0.45, absDist * 0.16).toFixed(3)
      }
    })
  }, [])

  const registerRefs = useCallback((idx: number, refs: DeckSlideRefs | null) => {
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
    (targetOffset: number, durationMs = 420) => {
      cancelSnap()
      const startOffset = worldOffsetRef.current
      const delta = targetOffset - startOffset
      if (Math.abs(delta) < 0.5) {
        worldOffsetRef.current = targetOffset
        syncWindowCenter(targetOffset)
        applyDeckFrame(targetOffset)
        return
      }
      const startTime = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs)
        const nextOffset = startOffset + delta * cubicBezierEaseOut(t)
        worldOffsetRef.current = nextOffset
        syncWindowCenter(nextOffset)
        applyDeckFrame(nextOffset)
        if (t < 1) {
          snapRafRef.current = window.requestAnimationFrame(tick)
        } else {
          snapRafRef.current = null
          worldOffsetRef.current = targetOffset
          syncWindowCenter(targetOffset)
          applyDeckFrame(targetOffset)
        }
      }
      snapRafRef.current = window.requestAnimationFrame(tick)
    },
    [applyDeckFrame, cancelSnap, syncWindowCenter],
  )

  const prevIdxRef = useRef(activeIndex)
  const prevStepRef = useRef(stepPx)
  const prevAxisRef = useRef(isVerticalAxis)

  useLayoutEffect(() => {
    const target = -activeIndex * stepPx
    const prevIdx = prevIdxRef.current
    const indexChanged = prevIdx !== activeIndex
    const stepChanged = prevStepRef.current !== stepPx
    const axisChanged = prevAxisRef.current !== isVerticalAxis
    prevIdxRef.current = activeIndex
    prevStepRef.current = stepPx
    prevAxisRef.current = isVerticalAxis

    if (dragStateRef.current.active) {
      applyDeckFrame(worldOffsetRef.current)
      return
    }
    if (axisChanged || (stepChanged && !indexChanged)) {
      cancelSnap()
      worldOffsetRef.current = target
      syncWindowCenter(target)
      applyDeckFrame(target)
    } else if (indexChanged) {
      const dist = Math.abs(worldOffsetRef.current - target)
      if (Math.abs(activeIndex - prevIdx) > 5 && dist > stepPx * 5.2) {
        const dir = Math.sign(activeIndex - prevIdx)
        worldOffsetRef.current = -(activeIndex - dir) * stepPx
        syncWindowCenter(worldOffsetRef.current)
        applyDeckFrame(worldOffsetRef.current)
      }
      animateToOffset(target, Math.min(720, snapDurationRef.current + Math.min(200, Math.round(dist * 0.25))))
    } else {
      applyDeckFrame(worldOffsetRef.current)
    }
  }, [activeIndex, windowCenter, stepPx, cardW, isVerticalAxis, applyDeckFrame, animateToOffset, cancelSnap, syncWindowCenter])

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

    let nextOffset = drag.startOffset + rawDelta
    const minOffset = -(tracks.length - 1) * stepPx
    if (nextOffset > 0) {
      nextOffset = (nextOffset * 0.25) / (1 + nextOffset / (stepPx * 2.5))
    } else if (nextOffset < minOffset) {
      const over = nextOffset - minOffset
      nextOffset = minOffset + (over * 0.25) / (1 + Math.abs(over) / (stepPx * 2.5))
    }

    worldOffsetRef.current = nextOffset
    syncWindowCenter(nextOffset)
    if (dragMoveRafRef.current === null) {
      dragMoveRafRef.current = window.requestAnimationFrame(() => {
        dragMoveRafRef.current = null
        applyDeckFrame(worldOffsetRef.current)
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
      applyDeckFrame(worldOffsetRef.current)
    }

    if (tracks.length === 0) return
    if (!drag.didDrag) {
      if (Math.abs(worldOffsetRef.current + activeIndex * stepPx) > 0.5) {
        animateToOffset(-activeIndex * stepPx, 180)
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
    const virtualIdx = -worldOffsetRef.current / Math.max(1, stepPx)
    const rawBoost = -velocity / (Math.max(1, stepPx) * 5.2)
    const boostMag = Math.abs(rawBoost)
    const scaledBoost = boostMag <= 0.52 ? boostMag : Math.min(3.5, 0.52 + (boostMag - 0.52) * 1.2)
    const targetIdx = Math.max(
      0,
      Math.min(tracks.length - 1, Math.round(virtualIdx + Math.sign(rawBoost) * scaledBoost)),
    )

    if (targetIdx !== activeIndex) {
      onSelectIndex(targetIdx)
      animateToOffset(-targetIdx * stepPx, snapDurationRef.current)
    } else {
      animateToOffset(-targetIdx * stepPx, snapDurationRef.current)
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
    let nextOffset = worldOffsetRef.current - primary * 0.58
    const maxOffset = stepPx * 0.22
    const minOffset = -(tracks.length - 1) * stepPx - stepPx * 0.22
    if (nextOffset > 0) {
      nextOffset = Math.min(maxOffset, nextOffset * 0.35)
    } else if (nextOffset < -(tracks.length - 1) * stepPx) {
      const bound = -(tracks.length - 1) * stepPx
      const over = nextOffset - bound
      nextOffset = Math.max(minOffset, bound + over * 0.35)
    }

    worldOffsetRef.current = nextOffset
    syncWindowCenter(nextOffset)
    if (wheelRafRef.current === null) {
      wheelRafRef.current = window.requestAnimationFrame(() => {
        wheelRafRef.current = null
        applyDeckFrame(worldOffsetRef.current)
      })
    }

    if (wheelIdleTimerRef.current !== null) window.clearTimeout(wheelIdleTimerRef.current)
    wheelIdleTimerRef.current = window.setTimeout(() => {
      wheelIdleTimerRef.current = null
      const curIdx = activeIndexRef.current
      const step = Math.max(1, stepRef.current)
      const stepsFromActive = -(worldOffsetRef.current + curIdx * step) / step
      let targetIdx = curIdx
      if (Math.abs(stepsFromActive) >= 0.52) {
        targetIdx = Math.max(0, Math.min(tracks.length - 1, Math.round(-worldOffsetRef.current / step)))
      } else if (Math.abs(stepsFromActive) >= 0.14) {
        targetIdx = Math.max(0, Math.min(tracks.length - 1, curIdx + Math.sign(stepsFromActive)))
      }

      if (targetIdx !== curIdx) onSelectIndex(targetIdx)
      animateToOffset(-targetIdx * step, snapDurationRef.current)
    }, 150)
  }

  // Render 7 slides around live scroll center so 5 fanned cards always have smooth outer wings
  const visibleSlides = useMemo(() => {
    if (tracks.length === 0) return []
    const start = Math.max(0, windowCenter - 3)
    const end = Math.min(tracks.length - 1, windowCenter + 3)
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
          <VanshBrandMark theme="coverflow-deck" />
        </div>
        <div className="liquid-glass relative w-full max-w-[332px] overflow-hidden rounded-[26px] p-6 text-center">
          <div className="relative z-10 flex flex-col items-center">
            <div className="liquid-glass-interactive mb-4 flex h-16 w-16 items-center justify-center rounded-2xl">
              <Disc3 className="h-8 w-8 text-white/90" strokeWidth={1.6} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">Glass Deck</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-white/75">
              Import offline audio or load the 4 demo tracks to explore the fanned Liquid Glass
              CoverFlow deck.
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
      data-testid="glass-deck-player"
      className="relative z-10 flex h-full w-full flex-col items-center justify-center px-3"
      style={{
        paddingTop: 'max(48px, calc(env(safe-area-inset-top) + 34px))',
        paddingBottom: 'calc(var(--bottom-nav-clearance) + 14px)',
      }}
    >
      {/* Top-Left Developer Signature */}
      <div className="absolute left-5 z-30" style={{ top: 'max(16px, env(safe-area-inset-top))' }}>
        <VanshBrandMark theme="coverflow-deck" />
      </div>

      {/* Centered Subtle Emblem Above the Fanned Cards */}
      <div className="mb-4 flex items-center gap-1.5 text-white/85">
        <Disc3
          className={`h-5 w-5 text-white drop-shadow-[0_2px_10px_rgba(255,255,255,0.35)] ${
            isPlaying ? 'vinyl-disc-spin' : ''
          }`}
          strokeWidth={2}
        />
        <span className="text-[15px] font-semibold tracking-tight text-white/90">
          GlassDeck
        </span>
      </div>

      {/* 5-Card Fanned CoverFlow Stage */}
      <div
        data-testid="player-carousel-stage"
        className={`relative w-full shrink-0 ${
          gestureMode === 'swipe' ? 'touch-pan-y' : 'touch-none'
        }`}
        style={{ height: cardH + 22 }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
      >
        {visibleSlides.map(({ track, index }) => (
          <DeckCard
            key={track.id}
            track={track}
            index={index}
            cardW={cardW}
            cardH={cardH}
            isActive={index === activeIndex}
            isPlaying={isPlaying}
            pausedScale={settings.pausedCoverScale}
            showGlow={settings.showCoverGlow}
            registerRefs={registerRefs}
            onTap={() => {
              if (dragStateRef.current.didDrag) return
              if (index === activeIndex) onTogglePlay()
              else onSelectIndex(index)
            }}
          />
        ))}
      </div>

      {/* Horizontal 3-Zone Apple Liquid Glass Control Pill Bar */}
      {activeTrack && (
        <div
          data-testid="floating-info-card"
          className="liquid-glass relative z-20 mt-6 flex w-full max-w-[376px] items-center justify-between gap-2 overflow-hidden rounded-full px-2.5 py-2"
        >
          {/* Left Zone: Prev / Play-Pause / Next */}
          <div className="relative z-10 flex shrink-0 items-center">
            <button
              type="button"
              data-testid="prev-track-btn"
              onClick={onPrev}
              aria-label="Previous track"
              className="press-spring flex h-8 w-8 items-center justify-center rounded-full text-white/85 hover:text-white"
            >
              <SkipBack className="h-4 w-4 fill-white/85" />
            </button>

            <button
              type="button"
              data-testid="play-pause-btn"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="press-spring flex h-8.5 w-8.5 items-center justify-center rounded-full text-white"
            >
              {isPlaying ? (
                <Pause className="h-[18px] w-[18px] fill-white" />
              ) : (
                <Play className="ml-0.5 h-[18px] w-[18px] fill-white" />
              )}
            </button>

            <button
              type="button"
              data-testid="next-track-btn"
              onClick={onNext}
              aria-label="Next track"
              className="press-spring flex h-8 w-8 items-center justify-center rounded-full text-white/85 hover:text-white"
            >
              <SkipForward className="h-4 w-4 fill-white/85" />
            </button>
          </div>

          {/* Center Zone: Recessed Dark Glass Now-Playing Mini Bar + Scrubber */}
          <div className="liquid-glass-dark-capsule relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden rounded-[14px] px-2 py-1.5">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 shrink-0 overflow-hidden rounded-[7px] border border-white/15 bg-black/50">
                {activeTrack.coverDataUrl ? (
                  <img
                    src={activeTrack.coverDataUrl}
                    alt={activeTrack.title}
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Disc3 className="h-3.5 w-3.5 text-white/60" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <MarqueeText
                  text={activeTrack.artist}
                  className="text-[11px] font-semibold leading-tight text-white"
                />
                <MarqueeText
                  text={activeTrack.title}
                  className="text-[9.5px] leading-tight text-white/62"
                />
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {settings.showMiniWaveform && <MiniWaveform isPlaying={isPlaying} />}
                <button
                  type="button"
                  onClick={() => onOpenInfo(activeTrack)}
                  aria-label="Track information"
                  className="press-spring flex h-5 w-5 items-center justify-center rounded-full text-white/70 hover:text-white"
                >
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <DeckMiniScrubber
              fallbackDuration={duration || activeTrack.duration}
              onSeek={onSeek}
            />
          </div>

          {/* Right Zone: Shuffle / Loop / Mute Toggle */}
          <div className="relative z-10 flex shrink-0 items-center">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={shuffle}
              className={`press-spring flex h-8 w-8 items-center justify-center rounded-full ${
                shuffle ? 'text-sky-300' : 'text-white/70 hover:text-white'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onToggleLoop}
              aria-label={loop ? 'Disable repeat' : 'Enable repeat'}
              aria-pressed={loop}
              className={`press-spring flex h-8 w-8 items-center justify-center rounded-full ${
                loop ? 'text-sky-300' : 'text-white/70 hover:text-white'
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsMuted(audioEngine.toggleMute())}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              aria-pressed={isMuted}
              className={`press-spring flex h-8 w-8 items-center justify-center rounded-full ${
                isMuted ? 'text-rose-300' : 'text-white/85 hover:text-white'
              }`}
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
