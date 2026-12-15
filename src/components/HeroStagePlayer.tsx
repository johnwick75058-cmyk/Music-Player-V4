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
} from 'lucide-react'
import { generatePreblurredVariants, getCachedBlurVariants } from '../services/coverBlurCache.ts'
import type { GlassSettings, TrackRecord } from '../types/music.ts'
import { LiquidScrubber } from './LiquidScrubber.tsx'
import { MarqueeText } from './MarqueeText.tsx'
import { VanshBrandMark } from './VanshBrandMark.tsx'

interface HeroStagePlayerProps {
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

interface HeroSlideRefs {
  rootEl: HTMLDivElement | null
  cardLayerEl: HTMLDivElement | null
  cloudLayerEl: HTMLDivElement | null
  blurEl: HTMLImageElement | null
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

function HeroSlide({
  track,
  index,
  isActive,
  registerRefs,
  onTap,
}: {
  track: TrackRecord
  index: number
  isActive: boolean
  registerRefs: (index: number, refs: HeroSlideRefs | null) => void
  onTap: () => void
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const cardLayerRef = useRef<HTMLDivElement>(null)
  const cloudLayerRef = useRef<HTMLDivElement>(null)
  const blurRef = useRef<HTMLImageElement>(null)

  const cacheKey = `${track.id}:creamy-v2:${track.coverDataUrl?.length ?? 0}`
  const [blurPair, setBlurPair] = useState<{ blurred: string | null; ambient: string | null }>(() => {
    const hit = getCachedBlurVariants(cacheKey)
    return {
      blurred: hit?.blurredCoverDataUrl ?? track.blurredCoverDataUrl ?? null,
      ambient: hit?.ambientCoverDataUrl ?? track.ambientCoverDataUrl ?? null,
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
      rootEl: rootRef.current,
      cardLayerEl: cardLayerRef.current,
      cloudLayerEl: cloudLayerRef.current,
      blurEl: blurRef.current,
    })
    return () => registerRefs(index, null)
  }, [index, registerRefs])

  const blurredSrc = blurPair.blurred ?? track.coverDataUrl
  const cloudSrc = blurPair.ambient ?? blurPair.blurred ?? track.coverDataUrl

  return (
    <div
      ref={rootRef}
      data-testid={`hero-slide-${index}`}
      onClick={onTap}
      style={{
        opacity: isActive ? 1 : 0,
        pointerEvents: isActive ? 'auto' : 'none',
      }}
      className="absolute inset-0 cursor-pointer select-none will-change-transform"
    >
      {/* Cornerless creamy preview cloud layer */}
      <div
        ref={cloudLayerRef}
        aria-hidden="true"
        className="preview-cloud-mask pointer-events-none absolute -inset-6 will-change-[opacity]"
        style={{ opacity: isActive ? 0 : 1 }}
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
              background: `radial-gradient(closest-side, ${track.accentColor}cc 0%, ${track.accentColor}44 58%, transparent 100%)`,
            }}
          />
        )}
      </div>

      {/* Sharp center artwork card */}
      <div
        ref={cardLayerRef}
        className="relative h-full w-full will-change-[opacity]"
        style={{ opacity: isActive ? 1 : 0 }}
      >
        {track.coverDataUrl ? (
          <img
            src={track.coverDataUrl}
            alt={`${track.title} hero cover`}
            draggable={false}
            className="pointer-events-none h-full w-full select-none object-cover"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{
              background: `linear-gradient(145deg, ${track.accentColor}dd, #090b12)`,
            }}
          >
            <Disc3 className="h-20 w-20 text-white/75" strokeWidth={1.3} />
          </div>
        )}

        {blurredSrc && (
          <img
            ref={blurRef}
            src={blurredSrc}
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover will-change-[opacity]"
            style={{ opacity: isActive ? 0 : 1 }}
          />
        )}
      </div>
    </div>
  )
}

export function HeroStagePlayer({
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
}: HeroStagePlayerProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [stageSize, setStageSize] = useState({ width: 370, height: 380 })

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const update = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setStageSize({ width: el.clientWidth, height: el.clientHeight })
      }
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const gestureMode = settings.carouselGesture
  const isVerticalAxis = gestureMode === 'scroll'
  const pitch = isVerticalAxis ? stageSize.height : stageSize.width

  const [windowCenter, setWindowCenter] = useState(activeIndex)
  const windowCenterRef = useRef(activeIndex)
  const trackCountRef = useRef(tracks.length)
  trackCountRef.current = tracks.length

  const slideRefsMap = useRef<Map<number, HeroSlideRefs>>(new Map())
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
  const isVerticalRef = useRef(isVerticalAxis)
  isVerticalRef.current = isVerticalAxis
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
    const vertical = isVerticalRef.current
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
        absAxis <= knee ? dAxis : Math.sign(dAxis) * (knee + (absAxis - knee) * 0.65)
      const slideScale = Math.max(0.72, 1 - 0.12 * Math.min(1.8, absDist))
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

      if (refs.cardLayerEl) {
        refs.cardLayerEl.style.opacity = Math.max(0, 1 - Math.min(1, absDist / 0.56)).toFixed(3)
      }
      if (refs.cloudLayerEl) {
        refs.cloudLayerEl.style.opacity = Math.min(1, Math.pow(Math.min(1, absDist / 0.42), 0.72)).toFixed(3)
      }
      if (refs.blurEl) {
        refs.blurEl.style.opacity = Math.min(1, Math.pow(Math.min(1, absDist / 0.44), 0.8)).toFixed(3)
      }
    })
  }, [])

  const registerRefs = useCallback((idx: number, refs: HeroSlideRefs | null) => {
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
      const distFromTarget = Math.abs(worldOffsetRef.current - target)
      if (Math.abs(activeIndex - prevIdx) > 5 && distFromTarget > pitch * 5.2) {
        const dir = Math.sign(activeIndex - prevIdx)
        worldOffsetRef.current = -(activeIndex - dir) * pitch
        syncWindowCenter(worldOffsetRef.current)
        applyVisualFrame(worldOffsetRef.current)
      }
      const extraMs = Math.min(260, Math.round(distFromTarget * 0.22))
      animateToOffset(target, Math.min(760, snapDurationRef.current + extraMs))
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
      // Ignore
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
    const velBoost = Math.sign(rawBoost) * scaledBoost
    const targetIdx = Math.max(0, Math.min(tracks.length - 1, Math.round(virtualIdx + velBoost)))

    const jumpDistance = Math.abs(targetIdx - virtualIdx)
    const dur = Math.round(
      Math.max(220, Math.min(760, settings.snapDurationMs - Math.min(120, Math.abs(velocity) * 0.06) + jumpDistance * 40)),
    )

    if (targetIdx !== activeIndex) {
      onSelectIndex(targetIdx)
      animateToOffset(-targetIdx * pitch, dur)
    } else {
      animateToOffset(-targetIdx * pitch, dur)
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
    const scrollGain = 1.45
    let nextOffset = worldOffsetRef.current - primary * scrollGain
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
        className="relative z-10 flex h-full w-full flex-col items-center justify-center bg-black px-5"
        style={{
          paddingTop: 'max(18px, env(safe-area-inset-top))',
          paddingBottom: 'var(--bottom-nav-clearance)',
        }}
      >
        <div className="mb-6">
          <VanshBrandMark theme="full-bleed" />
        </div>
        <div className="w-full max-w-[332px] rounded-[28px] border border-white/[0.08] bg-[#141416] p-6 text-center">
          <h1 className="text-lg font-semibold text-white">Hero Stage</h1>
          <p className="mt-1.5 text-xs text-white/60">
            Import your audio files or load the 4 demo tracks to showcase full-bleed stage covers.
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              disabled={isImporting}
              onClick={onImportFiles}
              className="press-spring flex items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-semibold text-black"
            >
              <FolderOpen className="h-4 w-4" />
              <span>Import from Files</span>
            </button>
            <button
              type="button"
              disabled={isImporting}
              onClick={onLoadDemoTracks}
              className="press-spring flex items-center justify-center gap-2 rounded-full bg-white/[0.08] py-2.5 text-xs font-medium text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Load 4 Offline Demo Tracks</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      data-testid="hero-stage-player"
      className="relative z-10 flex h-full w-full flex-col bg-black px-2.5"
      style={{
        paddingTop: 'max(8px, env(safe-area-inset-top))',
        paddingBottom: 'calc(var(--bottom-nav-clearance) + 6px)',
      }}
    >
      {/* Top Full-Bleed Rounded Hero Artwork Stage with Feathered Corner Dissolve */}
      <div
        ref={stageRef}
        data-testid="player-carousel-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
        className={`hero-feather-mask relative min-h-[240px] flex-1 overflow-hidden rounded-[34px] bg-black ${
          gestureMode === 'swipe' ? 'touch-pan-y' : 'touch-none'
        }`}
      >
        {visibleSlides.map(({ track, index }) => (
          <HeroSlide
            key={track.id}
            track={track}
            index={index}
            isActive={index === activeIndex}
            registerRefs={registerRefs}
            onTap={() => {
              if (dragStateRef.current.didDrag) return
              if (index === activeIndex) onTogglePlay()
              else onSelectIndex(index)
            }}
          />
        ))}

        {/* Top & Bottom Feathered Scrims merging smoothly into #000000 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-24 bg-gradient-to-b from-black/60 via-black/20 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-20 bg-gradient-to-t from-black via-black/45 to-transparent"
        />

        <div className="pointer-events-none absolute inset-x-4 top-3.5 z-30 flex items-center justify-between">
          <VanshBrandMark theme="full-bleed" />

          {activeTrack && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onOpenInfo(activeTrack)
              }}
              aria-label="Open track information"
              className="press-spring pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Bottom Matte Dark Charcoal Control Card (#141416) with soft edge blend */}
      {activeTrack && (
        <div
          data-testid="floating-info-card"
          className="mt-1.5 shrink-0 rounded-[28px] bg-[#121215] px-5 py-4"
          style={{
            boxShadow:
              '0 0 36px 8px rgba(0, 0, 0, 0.72), inset 0 0 22px rgba(255, 255, 255, 0.025)',
          }}
        >
          {/* Centered Song Title & Artist · Album */}
          <div className="mb-3 text-center">
            <MarqueeText
              text={activeTrack.title}
              className="text-[17px] font-bold tracking-tight text-white"
            />
            <p className="mt-0.5 truncate text-[12.5px] font-medium text-white/55">
              {activeTrack.artist} · {activeTrack.album}
            </p>
          </div>

          {/* Colored Accent Isolated Scrubber */}
          <LiquidScrubber
            fallbackDuration={duration || activeTrack.duration}
            performanceMode
            onSeek={onSeek}
          />

          {/* Centered Apple Transport Row */}
          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label="Toggle shuffle"
              aria-pressed={shuffle}
              className={`press-spring flex h-9 w-9 items-center justify-center rounded-full ${
                shuffle ? 'text-white' : 'text-white/55 hover:text-white'
              }`}
            >
              <Shuffle className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous track"
                className="press-spring flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.08] text-white hover:bg-white/[0.13]"
              >
                <SkipBack className="h-4 w-4 fill-white" />
              </button>

              <button
                type="button"
                data-testid="play-pause-btn"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="press-spring flex h-11 w-[70px] items-center justify-center rounded-full bg-white/[0.15] text-white hover:bg-white/[0.2]"
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5 fill-white" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5 fill-white" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label="Next track"
                className="press-spring flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.08] text-white hover:bg-white/[0.13]"
              >
                <SkipForward className="h-4 w-4 fill-white" />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleLoop}
              aria-label="Toggle repeat track"
              aria-pressed={loop}
              className={`press-spring flex h-9 w-9 items-center justify-center rounded-full ${
                loop ? 'text-white' : 'text-white/55 hover:text-white'
              }`}
            >
              <Repeat className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
