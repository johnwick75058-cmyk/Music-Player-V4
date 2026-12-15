import { useEffect, useId, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  Check,
  Orbit,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  Waves,
  X,
} from 'lucide-react'
import { audioEngine, type AudioProgressSnapshot } from '../services/audioEngine.ts'
import type { SleepTimerState, SleepTimerTheme } from '../types/music.ts'
import { formatTime } from '../utils/format.ts'
import { AppleDurationWheel } from './AppleDrumWheel.tsx'

interface SleepTimerViewProps {
  sleepTimer: SleepTimerState
  selectedMinutes: number
  trackDuration: number
  endChimeEnabled: boolean
  onSelectMinutes: (minutes: number) => void
  onStartDuration: (minutes: number) => void
  onStartEndOfTrack: () => void
  onTogglePause: () => void
  onAddFiveMinutes: () => void
  onCancel: () => void
  onToggleFadeOut: () => void
  onChangeFadeOutSeconds: (seconds: number) => void
  onToggleEndChime: () => void
}

interface TimerPrefs {
  theme: SleepTimerTheme
  showPresets: boolean
}

const TIMER_PREFS_KEY = 'glasswave.timerPrefs.v1'
const PRESET_MINUTES = [5, 10, 15, 30, 45, 60]
const FADE_OPTIONS = [10, 15, 30, 60]

const TIMER_THEMES: {
  id: SleepTimerTheme
  label: string
  tagline: string
  swatch: string
}[] = [
  {
    id: 'liquid-ring',
    label: 'Liquid Ring',
    tagline: 'Apple crystal sweep arc',
    swatch: 'from-white via-sky-300 to-violet-300',
  },
  {
    id: 'solar-eclipse',
    label: 'Solar Eclipse',
    tagline: 'Warm amber & dusk corona',
    swatch: 'from-amber-200 via-orange-400 to-rose-500',
  },
  {
    id: 'flip-clock',
    label: 'Split Flip',
    tagline: 'Retro frosted glass tiles',
    swatch: 'from-zinc-200 via-slate-300 to-sky-300',
  },
  {
    id: 'chrono-orbit',
    label: 'Chrono Dial',
    tagline: '60-tick precision orbital',
    swatch: 'from-cyan-300 via-indigo-400 to-purple-400',
  },
  {
    id: 'aurora-mist',
    label: 'Aurora Mist',
    tagline: 'Dreamy gradient type',
    swatch: 'from-emerald-300 via-cyan-300 to-fuchsia-400',
  },
]

function loadTimerPrefs(): TimerPrefs {
  try {
    const raw = localStorage.getItem(TIMER_PREFS_KEY)
    if (!raw) return { theme: 'liquid-ring', showPresets: true }
    const parsed = JSON.parse(raw) as Partial<TimerPrefs>
    const validTheme = TIMER_THEMES.some((t) => t.id === parsed.theme)
      ? (parsed.theme as SleepTimerTheme)
      : 'liquid-ring'
    return {
      theme: validTheme,
      showPresets: parsed.showPresets ?? true,
    }
  } catch {
    return { theme: 'liquid-ring', showPresets: true }
  }
}

function saveTimerPrefs(prefs: TimerPrefs): void {
  try {
    localStorage.setItem(TIMER_PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Ignore storage errors
  }
}

function formatDurationHuman(totalMinutes: number): string {
  const hrs = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60
  if (hrs <= 0) return `${mins}m`
  if (mins === 0) return `${hrs}h`
  return `${hrs}h ${mins}m`
}

function formatStopClock(remainingSeconds: number): string {
  const endMs = Date.now() + Math.max(0, remainingSeconds) * 1000
  const date = new Date(endMs)
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

function splitClockUnits(totalSeconds: number, isUnknownEnd: boolean) {
  if (isUnknownEnd) {
    return [
      { value: 'END', unit: 'TRACK' },
    ]
  }
  const safe = Math.max(0, Math.ceil(totalSeconds))
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hrs > 0) {
    return [
      { value: String(hrs).padStart(2, '0'), unit: 'HR' },
      { value: String(mins).padStart(2, '0'), unit: 'MIN' },
      { value: String(secs).padStart(2, '0'), unit: 'SEC' },
    ]
  }
  return [
    { value: String(mins).padStart(2, '0'), unit: 'MIN' },
    { value: String(secs).padStart(2, '0'), unit: 'SEC' },
  ]
}

interface TimerThemeStageProps {
  theme: SleepTimerTheme
  compact: boolean
  active: boolean
  paused: boolean
  isEndOfTrack: boolean
  unknownDuration: boolean
  progressRatio: number
  displayReadout: string
  secondsToDisplay: number
  statusLabel: string
}

function TimerThemeStage({
  theme,
  compact,
  active,
  paused,
  isEndOfTrack,
  unknownDuration,
  progressRatio,
  displayReadout,
  secondsToDisplay,
  statusLabel,
}: TimerThemeStageProps) {
  const gradId = useId().replace(/:/g, '')
  const boxPx = compact ? 132 : 196
  const radius = compact ? 52 : 78
  const strokeWidth = compact ? 5.5 : 7.5
  const circumference = 2 * Math.PI * radius

  const ratio = Math.max(0, Math.min(1, progressRatio))
  const dashOffset = circumference * (1 - ratio)

  if (theme === 'flip-clock') {
    const tiles = splitClockUnits(secondsToDisplay, unknownDuration)
    return (
      <div className={`flex w-full flex-col items-center ${compact ? 'py-2' : 'py-4'}`}>
        <div className="flex items-center justify-center gap-2.5">
          {tiles.map((tile, i) => (
            <div key={tile.unit} className="flex items-center gap-2.5">
              <div className="flex flex-col items-center">
                <div
                  className={`liquid-glass-dark-capsule relative flex items-center justify-center overflow-hidden rounded-[18px] border border-white/18 shadow-[0_12px_28px_rgba(0,0,0,0.45)] ${
                    compact ? 'h-[66px] min-w-[68px] px-3' : 'h-[88px] min-w-[84px] px-4'
                  }`}
                >
                  {/* Top glossy half */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.12] to-transparent"
                  />
                  {/* Center split-flap hinge line */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-[1.5px] -translate-y-1/2 bg-black/55 shadow-[0_1px_0_rgba(255,255,255,0.16)]"
                  />
                  <span
                    data-testid={i === 0 ? 'sleep-timer-countdown' : undefined}
                    className={`relative z-10 font-bold tracking-tight text-white tabular-nums ${
                      compact ? 'text-[30px]' : 'text-[40px]'
                    }`}
                  >
                    {tile.value}
                  </span>
                </div>
                <span className="mt-1.5 text-[9.5px] font-semibold tracking-[0.18em] text-white/50">
                  {tile.unit}
                </span>
              </div>

              {i < tiles.length - 1 && (
                <span className="-mt-4 text-xl font-bold text-white/45">:</span>
              )}
            </div>
          ))}
        </div>

        {/* Sleek Liquid Glass Progress Bar under Split Tiles */}
        <div className="mt-3 w-full max-w-[230px]">
          <div className="h-[5px] w-full overflow-hidden rounded-full bg-white/12">
            <div
              className="h-full rounded-full bg-gradient-to-r from-white/90 via-sky-300 to-indigo-300 transition-[width] duration-300 ease-linear"
              style={{ width: `${(ratio * 100).toFixed(1)}%` }}
            />
          </div>
          <p className="mt-1.5 text-center text-[11px] font-medium text-white/65">{statusLabel}</p>
        </div>
      </div>
    )
  }

  if (theme === 'aurora-mist') {
    return (
      <div
        className={`relative flex w-full flex-col items-center justify-center overflow-hidden rounded-[22px] ${
          compact ? 'py-3.5' : 'py-7'
        }`}
      >
        {/* Cornerless Aurora Glow Orbs */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute h-36 w-52 rounded-full blur-2xl transition-opacity duration-700 ${
            active && !paused ? 'opacity-90' : 'opacity-65'
          }`}
          style={{
            background:
              'radial-gradient(circle at 30% 45%, rgba(52,211,153,0.48), rgba(56,189,248,0.34) 48%, rgba(192,132,252,0.3) 82%, transparent 100%)',
          }}
        />
        <span
          data-testid="sleep-timer-countdown"
          className={`relative z-10 font-extralight tracking-tighter text-white drop-shadow-[0_4px_24px_rgba(125,211,252,0.4)] tabular-nums ${
            compact ? 'text-[44px] leading-none' : 'text-[60px] leading-none'
          }`}
        >
          {displayReadout}
        </span>
        <div className="relative z-10 mt-3 w-full max-w-[210px]">
          <div className="h-[4px] w-full overflow-hidden rounded-full bg-white/14">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-cyan-300 to-fuchsia-300 transition-[width] duration-300 ease-linear"
              style={{ width: `${(ratio * 100).toFixed(1)}%` }}
            />
          </div>
        </div>
        <span className="relative z-10 mt-2 text-[11px] font-medium text-white/75">
          {statusLabel}
        </span>
      </div>
    )
  }

  if (theme === 'solar-eclipse') {
    return (
      <div className="relative flex flex-col items-center justify-center">
        <div
          className="relative flex items-center justify-center"
          style={{ width: boxPx, height: boxPx }}
        >
          {/* Warm Eclipse Corona Backlight */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-2 rounded-full blur-xl transition-opacity duration-500 ${
              active && !paused ? 'opacity-95' : 'opacity-60'
            }`}
            style={{
              background:
                'radial-gradient(circle, rgba(251,146,60,0.48) 0%, rgba(244,63,94,0.28) 54%, transparent 75%)',
            }}
          />

          <svg viewBox={`0 0 ${boxPx} ${boxPx}`} className="h-full w-full -rotate-90">
            <defs>
              <linearGradient id={`eclipse-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.98" />
                <stop offset="52%" stopColor="#fb923c" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.92" />
              </linearGradient>
            </defs>
            <circle
              cx={boxPx / 2}
              cy={boxPx / 2}
              r={radius}
              fill="rgba(8, 7, 11, 0.72)"
              stroke="rgba(255, 255, 255, 0.1)"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={boxPx / 2}
              cy={boxPx / 2}
              r={radius}
              fill="none"
              stroke={`url(#eclipse-${gradId})`}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-300 ease-linear"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              data-testid="sleep-timer-countdown"
              className={`font-bold tracking-tight text-amber-50 tabular-nums ${
                compact ? 'text-[23px]' : 'text-[34px]'
              }`}
            >
              {displayReadout}
            </span>
            <span className="mt-0.5 text-[10.5px] font-medium text-amber-200/75">
              {statusLabel}
            </span>
          </div>
        </div>
      </div>
    )
  }

  if (theme === 'chrono-orbit') {
    const orbitAngleDeg = ratio * 360 - 90
    const orbitRad = (orbitAngleDeg * Math.PI) / 180
    const cx = boxPx / 2
    const cy = boxPx / 2
    const dotX = cx + radius * Math.cos(orbitRad)
    const dotY = cy + radius * Math.sin(orbitRad)
    const tickCount = 60

    return (
      <div className="relative flex items-center justify-center" style={{ width: boxPx, height: boxPx }}>
        <svg viewBox={`0 0 ${boxPx} ${boxPx}`} className="h-full w-full">
          <defs>
            <linearGradient id={`chrono-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="55%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#e879f9" />
            </linearGradient>
          </defs>

          {/* 60 Precision Watch Ticks */}
          {Array.from({ length: tickCount }).map((_, idx) => {
            const angle = (idx * 6 - 90) * (Math.PI / 180)
            const isMajor = idx % 5 === 0
            const outerR = radius + (compact ? 6 : 9)
            const innerR = outerR - (isMajor ? (compact ? 5.5 : 7.5) : compact ? 3 : 4)
            return (
              <line
                key={idx}
                x1={cx + innerR * Math.cos(angle)}
                y1={cy + innerR * Math.sin(angle)}
                x2={cx + outerR * Math.cos(angle)}
                y2={cy + outerR * Math.sin(angle)}
                stroke={isMajor ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.16)'}
                strokeWidth={isMajor ? 1.5 : 1}
                strokeLinecap="round"
              />
            )
          })}

          <g transform={`rotate(-90 ${cx} ${cy})`}>
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth={strokeWidth * 0.72}
            />
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={`url(#chrono-${gradId})`}
              strokeWidth={strokeWidth * 0.78}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-300 ease-linear"
            />
          </g>

          {/* Orbiting Glow Bead */}
          <circle
            cx={dotX}
            cy={dotY}
            r={compact ? 4 : 5.5}
            fill="#ffffff"
            className="drop-shadow-[0_0_8px_rgba(103,232,249,0.95)]"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            data-testid="sleep-timer-countdown"
            className={`font-semibold tracking-tight text-white tabular-nums ${
              compact ? 'text-[22px]' : 'text-[31px]'
            }`}
          >
            {displayReadout}
          </span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-cyan-200/75">
            {isEndOfTrack ? 'Track End' : statusLabel}
          </span>
        </div>
      </div>
    )
  }

  // Default: Apple Liquid Ring
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: boxPx, height: boxPx }}
    >
      <svg
        viewBox={`0 0 ${boxPx} ${boxPx}`}
        className="h-full w-full -rotate-90 drop-shadow-[0_0_16px_rgba(255,255,255,0.22)]"
      >
        <defs>
          <linearGradient id={`ring-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="52%" stopColor="#7dd3fc" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <circle
          cx={boxPx / 2}
          cy={boxPx / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={boxPx / 2}
          cy={boxPx / 2}
          r={radius}
          fill="none"
          stroke={`url(#ring-${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-300 ease-linear"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
        <span
          data-testid="sleep-timer-countdown"
          className={`font-bold tracking-tight text-white tabular-nums ${
            compact ? 'text-[23px]' : 'text-[32px]'
          }`}
        >
          {displayReadout}
        </span>
        <span className="mt-0.5 text-[10.5px] font-medium text-white/65">{statusLabel}</span>
      </div>
    </div>
  )
}

export function SleepTimerView({
  sleepTimer,
  selectedMinutes,
  trackDuration,
  endChimeEnabled,
  onSelectMinutes,
  onStartDuration,
  onStartEndOfTrack,
  onTogglePause,
  onAddFiveMinutes,
  onCancel,
  onToggleFadeOut,
  onChangeFadeOutSeconds,
  onToggleEndChime,
}: SleepTimerViewProps) {
  const [prefs, setPrefs] = useState<TimerPrefs>(() => loadTimerPrefs())
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  const updatePrefs = (patch: Partial<TimerPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch }
      saveTimerPrefs(next)
      return next
    })
  }

  const isEndOfTrack = sleepTimer.active && sleepTimer.mode === 'end-of-track'
  const [progress, setProgress] = useState<AudioProgressSnapshot>(() =>
    audioEngine.getProgressSnapshot(),
  )

  useEffect(() => {
    if (!isEndOfTrack) return
    return audioEngine.subscribeProgress(setProgress)
  }, [isEndOfTrack])

  const effectiveDuration = progress.duration > 0 ? progress.duration : trackDuration
  const trackRemaining = Math.max(0, effectiveDuration - progress.currentTime)
  const unknownEndDuration = isEndOfTrack && effectiveDuration <= 0

  const progressRatio = (() => {
    if (!sleepTimer.active) return 1
    if (isEndOfTrack) {
      return effectiveDuration > 0 ? Math.max(0, Math.min(1, trackRemaining / effectiveDuration)) : 1
    }
    return sleepTimer.totalSeconds > 0
      ? Math.max(0, Math.min(1, sleepTimer.remainingSeconds / sleepTimer.totalSeconds))
      : 0
  })()

  const secondsToDisplay = sleepTimer.active
    ? isEndOfTrack
      ? trackRemaining
      : sleepTimer.remainingSeconds
    : selectedMinutes * 60

  const displayReadout = sleepTimer.active
    ? isEndOfTrack
      ? effectiveDuration > 0
        ? formatTime(trackRemaining)
        : 'End'
      : formatTime(sleepTimer.remainingSeconds)
    : formatTime(selectedMinutes * 60)

  const fadeWindow = Math.max(5, sleepTimer.fadeOutSeconds || 15)
  const statusLabel = sleepTimer.active
    ? sleepTimer.paused
      ? 'Paused'
      : isEndOfTrack
        ? 'End of Track'
        : sleepTimer.gentleFadeOut && sleepTimer.remainingSeconds <= fadeWindow
          ? 'Fading Out...'
          : 'Active'
    : 'Ready'

  const predictedStopClock = useMemo(() => {
    if (sleepTimer.active) {
      if (sleepTimer.paused) return 'Timer paused'
      if (isEndOfTrack && effectiveDuration <= 0) return 'Stops when current song finishes'
      const secs = isEndOfTrack ? trackRemaining : sleepTimer.remainingSeconds
      return `Pauses music around ${formatStopClock(secs)}`
    }
    return `${formatDurationHuman(selectedMinutes)} · Scroll wheel to set duration`
  }, [
    sleepTimer.active,
    sleepTimer.paused,
    sleepTimer.remainingSeconds,
    isEndOfTrack,
    effectiveDuration,
    trackRemaining,
    selectedMinutes,
  ])

  const renderThemeSwatchIcon = (id: SleepTimerTheme) => {
    switch (id) {
      case 'solar-eclipse':
        return <Sun className="h-4 w-4 text-amber-300" />
      case 'flip-clock':
        return (
          <span className="rounded border border-white/25 bg-white/10 px-1 py-0.5 text-[9px] font-bold tracking-wider text-white">
            00
          </span>
        )
      case 'chrono-orbit':
        return <Orbit className="h-4 w-4 text-cyan-300" />
      case 'aurora-mist':
        return <Waves className="h-4 w-4 text-emerald-300" />
      default:
        return <Sparkles className="h-4 w-4 text-sky-300" />
    }
  }

  return (
    <div
      className="no-scrollbar relative z-10 h-full w-full overflow-y-auto px-4"
      style={{
        paddingTop: 'max(18px, env(safe-area-inset-top))',
        paddingBottom: 'calc(var(--bottom-nav-clearance) + 12px)',
      }}
    >
      <div className="mx-auto flex w-full max-w-[420px] flex-col gap-3">
        {/* Header with Apple Liquid Glass Settings Icon Orb matching Bottom Menu Bar */}
        <div className="flex items-center justify-between px-1">
          <div className="min-w-0 pr-2">
            <h1 className="text-[22px] font-bold tracking-tight text-white">Sleep Timer</h1>
            <p className="truncate text-xs text-white/65">{predictedStopClock}</p>
          </div>

          <motion.button
            type="button"
            data-testid="timer-settings-btn"
            aria-label="Timer settings and themes"
            whileTap={{ scale: 0.91 }}
            onClick={() => setIsSettingsOpen(true)}
            className="liquid-glass-nav-shell relative flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full focus:outline-none"
          >
            <span
              aria-hidden="true"
              className="liquid-glass-active-lens pointer-events-none absolute inset-[3.5px] rounded-full opacity-55"
            />
            <Settings
              className="relative z-10 h-[20px] w-[20px] text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]"
              strokeWidth={2}
            />
          </motion.button>
        </div>

        {/* Main Stage: Theme Preview / Active Countdown + Apple Scroll Wheel */}
        <div className="liquid-glass relative flex flex-col items-center overflow-hidden rounded-[28px] px-4 py-4">
          <div className="relative z-10 flex w-full flex-col items-center">
            <TimerThemeStage
              theme={prefs.theme}
              compact={!sleepTimer.active}
              active={sleepTimer.active}
              paused={sleepTimer.paused}
              isEndOfTrack={isEndOfTrack}
              unknownDuration={unknownEndDuration}
              progressRatio={progressRatio}
              displayReadout={displayReadout}
              secondsToDisplay={secondsToDisplay}
              statusLabel={statusLabel}
            />

            {/* Apple iOS Cylindrical Drum Wheel when Idle */}
            {!sleepTimer.active && (
              <div className="liquid-glass-dark-capsule mt-2.5 w-full overflow-hidden rounded-[22px] py-1">
                <AppleDurationWheel
                  totalMinutes={selectedMinutes}
                  onChangeMinutes={onSelectMinutes}
                />
              </div>
            )}

            {/* Primary Action Row */}
            <div className="mt-3.5 flex w-full items-center justify-center gap-2">
              {!sleepTimer.active ? (
                <motion.button
                  type="button"
                  data-testid="sleep-start-btn"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onStartDuration(selectedMinutes)}
                  className="liquid-glass-interactive flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold text-white"
                >
                  <Play className="h-4 w-4 fill-white" />
                  <span>Start {formatDurationHuman(selectedMinutes)} Timer</span>
                </motion.button>
              ) : (
                <>
                  {!isEndOfTrack && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={onTogglePause}
                      className="liquid-glass-interactive flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold text-white"
                    >
                      {sleepTimer.paused ? (
                        <>
                          <Play className="h-3.5 w-3.5 fill-white" />
                          <span>Resume</span>
                        </>
                      ) : (
                        <>
                          <Pause className="h-3.5 w-3.5 fill-white" />
                          <span>Pause</span>
                        </>
                      )}
                    </motion.button>
                  )}

                  {!isEndOfTrack && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={onAddFiveMinutes}
                      className="liquid-glass-dark-capsule flex items-center justify-center gap-1 rounded-full px-3.5 py-2.5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>5m</span>
                    </motion.button>
                  )}

                  <motion.button
                    type="button"
                    data-testid="sleep-cancel-btn"
                    whileTap={{ scale: 0.95 }}
                    onClick={onCancel}
                    className={`flex items-center justify-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/20 px-4 py-2.5 text-xs font-semibold text-rose-100 backdrop-blur-md ${
                      isEndOfTrack ? 'flex-1' : ''
                    }`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Cancel</span>
                  </motion.button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Quick Presets Row (Toggable inside Timer Settings) */}
        {prefs.showPresets && (
          <div className="liquid-glass relative overflow-hidden rounded-[24px] p-3.5">
            <div className="relative z-10 flex flex-wrap items-center gap-2">
              {PRESET_MINUTES.map((mins) => {
                const isSelected =
                  sleepTimer.active && sleepTimer.mode === 'duration'
                    ? Math.round(sleepTimer.totalSeconds / 60) === mins
                    : selectedMinutes === mins
                return (
                  <motion.button
                    key={mins}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => {
                      onSelectMinutes(mins)
                      if (sleepTimer.active) {
                        onStartDuration(mins)
                      }
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                      isSelected
                        ? 'liquid-glass-interactive text-white ring-1 ring-white/45'
                        : 'liquid-glass-dark-capsule text-white/78 hover:text-white'
                    }`}
                  >
                    {mins}m
                  </motion.button>
                )
              })}

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onStartEndOfTrack}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  isEndOfTrack
                    ? 'liquid-glass-interactive text-sky-200 ring-1 ring-sky-300/60'
                    : 'liquid-glass-dark-capsule text-white/85 hover:text-white'
                }`}
              >
                End of Track
              </motion.button>
            </div>
          </div>
        )}
      </div>

      {/* Dedicated Timer Settings Modal (Themes, Fade Window, Wheel Preferences) */}
      <AnimatePresence>
        {isSettingsOpen && (
          <motion.div
            key="timer-settings-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsSettingsOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-md"
            style={{
              paddingTop: 'max(16px, env(safe-area-inset-top))',
              paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
            }}
          >
            <motion.div
              data-testid="timer-settings-modal"
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass no-scrollbar relative max-h-[82vh] w-full max-w-[390px] overflow-y-auto rounded-[28px] p-4.5 shadow-2xl"
            >
              <div className="relative z-10 flex flex-col gap-4">
                {/* Modal Header */}
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-[18px] font-bold tracking-tight text-white">
                      Timer Settings
                    </h2>
                    <p className="text-[11.5px] text-white/60">
                      Clock face themes & fade behavior
                    </p>
                  </div>

                  <motion.button
                    type="button"
                    aria-label="Close timer settings"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setIsSettingsOpen(false)}
                    className="liquid-glass-nav-shell relative flex h-10 w-10 items-center justify-center rounded-full focus:outline-none"
                  >
                    <X className="relative z-10 h-4 w-4 text-white" />
                  </motion.button>
                </div>

                {/* Cool Timer Themes Section */}
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/65">
                    Timer Face Themes
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {TIMER_THEMES.map((t) => {
                      const active = prefs.theme === t.id
                      return (
                        <button
                          key={t.id}
                          type="button"
                          data-testid={`timer-theme-${t.id}`}
                          onClick={() => updatePrefs({ theme: t.id })}
                          className={`press-spring relative flex items-center gap-2.5 rounded-[18px] p-2.5 text-left transition-all ${
                            active
                              ? 'liquid-glass-interactive ring-1 ring-white/55'
                              : 'liquid-glass-dark-capsule text-white/80 hover:text-white'
                          }`}
                        >
                          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/[0.08]">
                            <span
                              aria-hidden="true"
                              className={`absolute inset-0 bg-gradient-to-br ${t.swatch} opacity-20`}
                            />
                            {renderThemeSwatchIcon(t.id)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-white">{t.label}</p>
                            <p className="truncate text-[10px] text-white/55">{t.tagline}</p>
                          </div>
                          {active && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-sky-300" strokeWidth={2.5} />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Gentle Fade-Out & Fade Duration */}
                <div className="liquid-glass-dark-capsule rounded-[20px] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-white">Gentle Audio Fade-Out</p>
                      <p className="text-[11px] text-white/58">
                        Lowers volume smoothly before pausing
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={sleepTimer.gentleFadeOut}
                      aria-label="Toggle gentle fade-out"
                      onClick={onToggleFadeOut}
                      className={`relative h-7 w-12 shrink-0 rounded-full border border-white/25 p-0.5 transition-colors ${
                        sleepTimer.gentleFadeOut ? 'bg-sky-400/55' : 'bg-white/15'
                      }`}
                    >
                      <motion.span
                        layout
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className={`block h-5.5 w-5.5 rounded-full bg-white shadow-md ${
                          sleepTimer.gentleFadeOut ? 'ml-auto' : 'mr-auto'
                        }`}
                      />
                    </button>
                  </div>

                  {sleepTimer.gentleFadeOut && (
                    <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
                      <span className="text-[11px] font-medium text-white/68">Fade Window</span>
                      <div className="flex gap-1.5">
                        {FADE_OPTIONS.map((sec) => {
                          const selected = fadeWindow === sec
                          return (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => onChangeFadeOutSeconds(sec)}
                              className={`press-spring rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                selected
                                  ? 'liquid-glass-interactive text-white ring-1 ring-white/45'
                                  : 'bg-white/[0.06] text-white/65 hover:text-white'
                              }`}
                            >
                              {sec}s
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Presets Row & Gentle Bell Chime */}
                <div className="liquid-glass-dark-capsule divide-y divide-white/10 rounded-[20px]">
                  <div className="flex items-center justify-between p-3.5">
                    <div>
                      <p className="text-xs font-semibold text-white">Quick Preset Pills</p>
                      <p className="text-[11px] text-white/58">
                        Show 5m–60m & End of Track row below wheel
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs.showPresets}
                      aria-label="Toggle quick preset pills"
                      onClick={() => updatePrefs({ showPresets: !prefs.showPresets })}
                      className={`relative h-7 w-12 shrink-0 rounded-full border border-white/25 p-0.5 transition-colors ${
                        prefs.showPresets ? 'bg-sky-400/55' : 'bg-white/15'
                      }`}
                    >
                      <motion.span
                        layout
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className={`block h-5.5 w-5.5 rounded-full bg-white shadow-md ${
                          prefs.showPresets ? 'ml-auto' : 'mr-auto'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3.5">
                    <div className="flex items-center gap-2.5">
                      <Bell className="h-4 w-4 text-sky-300" />
                      <div>
                        <p className="text-xs font-semibold text-white">Soft End Chime</p>
                        <p className="text-[11px] text-white/58">
                          Play warm bell tone when timer finishes
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={endChimeEnabled}
                      aria-label="Toggle completion chime"
                      onClick={onToggleEndChime}
                      className={`relative h-7 w-12 shrink-0 rounded-full border border-white/25 p-0.5 transition-colors ${
                        endChimeEnabled ? 'bg-sky-400/55' : 'bg-white/15'
                      }`}
                    >
                      <motion.span
                        layout
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className={`block h-5.5 w-5.5 rounded-full bg-white shadow-md ${
                          endChimeEnabled ? 'ml-auto' : 'mr-auto'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
