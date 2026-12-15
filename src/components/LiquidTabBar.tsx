import { useEffect, useRef, useState } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
  type PanInfo,
} from 'framer-motion'
import {
  Disc3,
  FolderOpen,
  Moon,
  Search,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react'
import { getSpringTransition } from '../services/settingsStore.ts'
import { triggerButtonHaptic } from '../services/hapticsService.ts'
import type { AppTab, GlassSettings, SleepTimerState } from '../types/music.ts'
import { formatTime } from '../utils/format.ts'

interface LiquidTabBarProps {
  activeTab: AppTab
  onSelectTab: (tab: AppTab) => void
  settings: GlassSettings
  sleepTimer: SleepTimerState
}

type MainPillTab = Exclude<AppTab, 'search'>

const MAIN_TABS: { id: MainPillTab; label: string; Icon: LucideIcon }[] = [
  { id: 'player', label: 'Player', Icon: Disc3 },
  { id: 'files', label: 'Files', Icon: FolderOpen },
  { id: 'timer', label: 'Timer', Icon: Moon },
  { id: 'settings', label: 'Settings', Icon: SlidersHorizontal },
]

export function LiquidTabBar({
  activeTab,
  onSelectTab,
  settings,
  sleepTimer,
}: LiquidTabBarProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [trackWidth, setTrackWidth] = useState(288)
  const [isScrubbing, setIsScrubbing] = useState(false)
  const slotWidth = trackWidth / MAIN_TABS.length

  const mainTabIndex = MAIN_TABS.findIndex((t) => t.id === activeTab)
  const isMainTabActive = mainTabIndex >= 0
  const isSearchActive = activeTab === 'search'

  const pillX = useMotionValue(Math.max(0, mainTabIndex) * slotWidth)
  const pillVelocity = useVelocity(pillX)
  const suppressStretchRef = useRef(false)

  const rawScaleX = useTransform(pillVelocity, (vel) => {
    if (!settings.elasticPillStretch || suppressStretchRef.current) return 1
    return 1 + Math.min(0.15, Math.abs(vel) / 4200)
  })
  const rawScaleY = useTransform(pillVelocity, (vel) => {
    if (!settings.elasticPillStretch || suppressStretchRef.current) return 1
    return 1 - Math.min(0.07, Math.abs(vel) / 8400)
  })

  const scaleX = useSpring(rawScaleX, { stiffness: 420, damping: 28, mass: 0.45 })
  const scaleY = useSpring(rawScaleY, { stiffness: 420, damping: 28, mass: 0.45 })

  const animRef = useRef<ReturnType<typeof animate> | null>(null)
  const isScrubbingRef = useRef(false)
  const scrubStartXRef = useRef(0)
  const wasSearchRef = useRef(isSearchActive)
  const prevSlotWidthRef = useRef(slotWidth)
  const didPanRef = useRef(false)

  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    const updateWidth = () => {
      if (el.clientWidth > 0) setTrackWidth(el.clientWidth)
    }
    updateWidth()
    const observer = new ResizeObserver(updateWidth)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const widthChanged = Math.abs(prevSlotWidthRef.current - slotWidth) > 0.5
    prevSlotWidthRef.current = slotWidth

    if (isScrubbingRef.current) return

    if (isMainTabActive) {
      const targetX = mainTabIndex * slotWidth
      animRef.current?.stop()
      if (wasSearchRef.current || widthChanged) {
        suppressStretchRef.current = true
        pillX.set(targetX)
        window.requestAnimationFrame(() => {
          suppressStretchRef.current = false
        })
      } else {
        const baseSpring = getSpringTransition(settings)
        animRef.current = animate(pillX, targetX, {
          type: 'spring',
          stiffness: baseSpring.stiffness * 1.15,
          damping: Math.max(18, baseSpring.damping * 0.96),
          mass: 0.72,
        })
      }
    }

    wasSearchRef.current = isSearchActive
  }, [
    activeTab,
    isMainTabActive,
    isSearchActive,
    mainTabIndex,
    slotWidth,
    settings,
    pillX,
  ])

  const handlePanStart = () => {
    if (!isMainTabActive) return
    animRef.current?.stop()
    isScrubbingRef.current = true
    didPanRef.current = true
    setIsScrubbing(true)
    scrubStartXRef.current = pillX.get()
  }

  const handlePan = (_e: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (!isScrubbingRef.current) return
    const maxX = (MAIN_TABS.length - 1) * slotWidth
    const raw = scrubStartXRef.current + info.offset.x
    const clamped = Math.max(0, Math.min(maxX, raw))
    pillX.set(clamped)
  }

  const handlePanEnd = (_e: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (!isScrubbingRef.current) return
    isScrubbingRef.current = false
    setIsScrubbing(false)

    const projected = pillX.get() + info.velocity.x * 0.045
    const targetIdx = Math.max(
      0,
      Math.min(MAIN_TABS.length - 1, Math.round(projected / Math.max(1, slotWidth))),
    )
    const targetTab = MAIN_TABS[targetIdx].id

    if (targetTab !== activeTab) {
      triggerButtonHaptic()
      onSelectTab(targetTab)
    } else {
      const baseSpring = getSpringTransition(settings)
      animRef.current = animate(pillX, targetIdx * slotWidth, {
        type: 'spring',
        stiffness: baseSpring.stiffness * 1.15,
        damping: Math.max(18, baseSpring.damping * 0.96),
        mass: 0.72,
      })
    }

    window.setTimeout(() => {
      didPanRef.current = false
    }, 45)
  }

  const timerBadge = sleepTimer.active
    ? sleepTimer.mode === 'end-of-track'
      ? 'End'
      : formatTime(sleepTimer.remainingSeconds)
    : null

  return (
    <nav
      aria-label="Primary Navigation"
      className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3"
      style={{ bottom: 'max(14px, env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto flex w-full max-w-[382px] items-center gap-2.5">
        {/* Main 4-Tab Liquid Glass Capsule */}
        <motion.div
          className="liquid-glass-nav-shell relative flex-1 touch-pan-y overflow-hidden rounded-full p-[4px]"
          onPanStart={handlePanStart}
          onPan={handlePan}
          onPanEnd={handlePanEnd}
        >
          <div
            ref={trackRef}
            className="relative z-10 grid h-[50px] w-full grid-cols-4 items-center"
          >
            {/* Outer wrapper handles smooth x glide + velocity droplet stretch */}
            <motion.div
              aria-hidden="true"
              style={{
                width: slotWidth,
                x: pillX,
                scaleX,
                scaleY,
                transformOrigin: '50% 50%',
              }}
              className="pointer-events-none absolute inset-y-0 left-0 will-change-transform"
            >
              {/* Living iOS 27 Refractive Droplet Lens: lifts slightly during finger scrub */}
              <motion.div
                initial={false}
                animate={{
                  opacity: isMainTabActive ? 1 : 0,
                  scale: !isMainTabActive ? 0.84 : isScrubbing ? 1.07 : 1,
                }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="liquid-glass-active-lens h-full w-full rounded-full"
              />
            </motion.div>

            {MAIN_TABS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`nav-tab-${id}`}
                  onClick={() => {
                    if (didPanRef.current) return
                    triggerButtonHaptic()
                    onSelectTab(id)
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className="relative z-10 flex h-full flex-col items-center justify-center gap-[2px] rounded-full px-1 text-center focus:outline-none"
                >
                  <div className="relative flex items-center justify-center">
                    <Icon
                      className={`h-[19px] w-[19px] transition-all duration-200 ${
                        isActive
                          ? 'scale-[1.08] text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.45)]'
                          : 'text-white/80'
                      }`}
                      strokeWidth={isActive ? 2.2 : 1.85}
                    />
                    {id === 'timer' && timerBadge && (
                      <span
                        data-testid="timer-pill-badge"
                        className="absolute -top-1.5 left-[58%] whitespace-nowrap rounded-full border border-white/35 bg-sky-400/45 px-1.5 py-[1px] text-[8.5px] font-semibold leading-none text-white backdrop-blur-md tabular-nums"
                      >
                        {timerBadge}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10.5px] leading-none tracking-tight transition-colors duration-200 ${
                      isActive ? 'font-semibold text-white' : 'font-medium text-white/76'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              )
            })}
          </div>
        </motion.div>

        {/* Detached Floating Circular Search Button */}
        <motion.button
          type="button"
          data-testid="nav-tab-search"
          aria-label="Search Music"
          aria-current={isSearchActive ? 'page' : undefined}
          whileTap={{ scale: 0.91 }}
          onClick={() => {
            triggerButtonHaptic()
            onSelectTab('search')
          }}
          className="liquid-glass-nav-shell relative flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full focus:outline-none"
        >
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{
              opacity: isSearchActive ? 1 : 0,
              scale: isSearchActive ? 1 : 0.72,
            }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="liquid-glass-active-lens pointer-events-none absolute inset-[4px] rounded-full"
          />

          <Search
            className={`relative z-10 h-[21px] w-[21px] transition-all duration-200 ${
              isSearchActive
                ? 'scale-110 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.55)]'
                : 'text-white/88'
            }`}
            strokeWidth={isSearchActive ? 2.35 : 2.0}
          />
        </motion.button>
      </div>
    </nav>
  )
}
