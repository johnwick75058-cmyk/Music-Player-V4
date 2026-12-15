import { useEffect, useState } from 'react'
import { generatePreblurredVariants, getCachedBlurVariants } from '../services/coverBlurCache.ts'
import type { GlassSettings, TrackRecord } from '../types/music.ts'

interface AmbientBackgroundProps {
  track: TrackRecord | null
  settings: GlassSettings
}

interface AmbientSlideLayer {
  key: string
  imageUrl: string | null
  accentColor: string
}

export function AmbientBackground({ track, settings }: AmbientBackgroundProps) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(
    () =>
      track?.ambientCoverDataUrl ??
      (track ? getCachedBlurVariants(track.id)?.ambientCoverDataUrl : null) ??
      track?.coverDataUrl ??
      null,
  )

  useEffect(() => {
    if (!track) {
      setResolvedUrl(null)
      return
    }
    if (track.ambientCoverDataUrl) {
      setResolvedUrl(track.ambientCoverDataUrl)
      return
    }
    const cached = getCachedBlurVariants(track.id)
    if (cached?.ambientCoverDataUrl) {
      setResolvedUrl(cached.ambientCoverDataUrl)
      return
    }

    let cancelled = false
    setResolvedUrl(track.coverDataUrl ?? null)
    void generatePreblurredVariants(track.id, track.coverDataUrl).then((pair) => {
      if (!cancelled && pair?.ambientCoverDataUrl) {
        setResolvedUrl(pair.ambientCoverDataUrl)
      }
    })
    return () => {
      cancelled = true
    }
  }, [track])

  const nextKey = track ? `${track.id}:${resolvedUrl ?? track.accentColor}` : 'empty-ambient'
  const [layers, setLayers] = useState<{
    prev: AmbientSlideLayer | null
    current: AmbientSlideLayer
    fadingIn: boolean
  }>(() => ({
    prev: null,
    current: {
      key: nextKey,
      imageUrl: resolvedUrl,
      accentColor: track?.accentColor ?? '#38bdf8',
    },
    fadingIn: true,
  }))

  useEffect(() => {
    setLayers((state) => {
      if (state.current.key === nextKey) return state
      return {
        prev: state.current,
        current: {
          key: nextKey,
          imageUrl: resolvedUrl,
          accentColor: track?.accentColor ?? '#38bdf8',
        },
        fadingIn: false,
      }
    })

    const raf = window.requestAnimationFrame(() => {
      setLayers((state) => (state.fadingIn ? state : { ...state, fadingIn: true }))
    })

    const cleanupTimer = window.setTimeout(() => {
      setLayers((state) => (state.prev ? { ...state, prev: null } : state))
    }, Math.max(250, settings.bgCrossfadeMs + 80))

    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(cleanupTimer)
    }
  }, [nextKey, resolvedUrl, track?.accentColor, settings.bgCrossfadeMs])

  const crossfadeDuration = `${settings.bgCrossfadeMs}ms`
  const isPerformance =
    settings.interfaceMode === 'performance' || settings.interfaceMode === 'full-bleed'
  const isRotaryText = settings.interfaceMode === 'rotary-text'
  const isNoir = settings.interfaceMode === 'noir'
  const isSuperGlass = settings.interfaceMode === 'super-glass'
  const rawBrightness = settings.ambientGlowBrightness / 100
  const layerBrightnessOpacity = Math.min(
    1,
    Math.max(0.32, isSuperGlass ? rawBrightness * 1.15 : rawBrightness),
  )

  if (isPerformance) {
    return (
      <div
        aria-hidden="true"
        data-testid="ambient-bg-performance"
        className="pointer-events-none fixed inset-0 z-0 bg-black"
      />
    )
  }

  if (isRotaryText) {
    return (
      <div
        aria-hidden="true"
        data-testid="ambient-bg-rotary"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 22% 45%, #272b34 0%, #1c1f27 56%, #13151b 100%)',
        }}
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${
        settings.oledPureBlack ? 'bg-black' : 'bg-[#05070d]'
      }`}
      style={isNoir ? { filter: 'grayscale(1) contrast(1.08)' } : undefined}
    >
      {/* Outgoing ambient track layer */}
      {layers.prev && (
        <div
          key={`prev-${layers.prev.key}`}
          className="absolute inset-0"
          style={{
            opacity: layers.fadingIn ? 0 : 1,
            transition: `opacity ${crossfadeDuration} cubic-bezier(0.22, 1, 0.36, 1)`,
          }}
        >
          <AmbientTextureTriad
            imageUrl={layers.prev.imageUrl}
            accentColor={layers.prev.accentColor}
            brightnessOpacity={layerBrightnessOpacity}
          />
        </div>
      )}

      {/* Active GPU-drifting 3-layer pre-blurred album art atmosphere */}
      <div
        key={`cur-${layers.current.key}`}
        className="absolute inset-0"
        style={{
          opacity: layers.fadingIn ? 1 : 0,
          transition: `opacity ${crossfadeDuration} cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      >
        <AmbientTextureTriad
          imageUrl={layers.current.imageUrl}
          accentColor={layers.current.accentColor}
          brightnessOpacity={layerBrightnessOpacity}
        />
      </div>

      {/* Deep dark optical vignette for crisp white Liquid Glass contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 38%, rgba(5, 8, 16, 0.16) 0%, rgba(5, 8, 16, 0.56) 66%, rgba(3, 5, 11, 0.86) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-48"
        style={{
          background: 'linear-gradient(180deg, rgba(3, 5, 11, 0) 0%, rgba(3, 5, 11, 0.64) 100%)',
        }}
      />
    </div>
  )
}

function AmbientTextureTriad({
  imageUrl,
  accentColor,
  brightnessOpacity,
}: {
  imageUrl: string | null
  accentColor: string
  brightnessOpacity: number
}) {
  if (!imageUrl) {
    return (
      <div className="relative h-full w-full overflow-hidden" style={{ opacity: brightnessOpacity }}>
        <div
          className="ambient-layer-a absolute -inset-16 opacity-80"
          style={{
            background: `radial-gradient(circle at 30% 25%, ${accentColor}66, transparent 58%)`,
          }}
        />
        <div
          className="ambient-layer-b absolute -inset-16 opacity-75"
          style={{
            background:
              'radial-gradient(circle at 75% 70%, rgba(139, 92, 246, 0.45), transparent 60%)',
          }}
        />
        <div
          className="ambient-layer-c absolute -inset-16 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(56, 189, 248, 0.36), transparent 65%)',
          }}
        />
      </div>
    )
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ opacity: brightnessOpacity }}
    >
      {/* Layer 1 (16s drift): Primary luminous color cloud */}
      <img
        src={imageUrl}
        alt=""
        draggable={false}
        className="ambient-layer-a pointer-events-none absolute -inset-12 h-[calc(100%+6rem)] w-[calc(100%+6rem)] select-none object-cover opacity-85"
      />

      {/* Layer 2 (19s drift): Secondary offset atmospheric color wash */}
      <img
        src={imageUrl}
        alt=""
        draggable={false}
        className="ambient-layer-b pointer-events-none absolute -inset-16 h-[calc(100%+8rem)] w-[calc(100%+8rem)] select-none object-cover object-right-bottom opacity-55 mix-blend-screen"
      />

      {/* Layer 3 (22s drift): Slow counter-rotating depth bloom */}
      <img
        src={imageUrl}
        alt=""
        draggable={false}
        className="ambient-layer-c pointer-events-none absolute -inset-16 h-[calc(100%+8rem)] w-[calc(100%+8rem)] select-none object-cover object-left-top opacity-45 mix-blend-lighten"
      />

      {/* Soft accent core glow */}
      <div
        className="absolute inset-0 opacity-35"
        style={{
          background: `radial-gradient(circle at 50% 35%, ${accentColor}66 0%, transparent 64%)`,
        }}
      />
    </div>
  )
}
