import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Contrast,
  Disc,
  Disc3,
  Droplets,
  Gauge,
  Hand,
  Heart,
  Image as ImageIcon,
  Info,
  Layers,
  Palette,
  RotateCcw,
  Sliders,
  Smartphone,
  Sparkles,
  Type,
  User,
  Vibrate,
  Zap,
} from 'lucide-react'
import {
  APP_ICON_CATALOG,
  getAppIconOption,
  loadSelectedAppIconId,
  selectAppIcon,
  subscribeSelectedAppIcon,
} from '../services/appIconService.ts'
import { triggerButtonHaptic, triggerTestHaptic } from '../services/hapticsService.ts'
import { PHYSICS_PRESETS } from '../services/settingsStore.ts'
import type {
  CarouselGestureMode,
  GlassSettings,
  HapticStrength,
  InterfaceMode,
  PhysicsPreset,
} from '../types/music.ts'
import { VanshBrandMark } from './VanshBrandMark.tsx'

interface SettingsViewProps {
  settings: GlassSettings
  onChange: (patch: Partial<GlassSettings>) => void
  onReset: () => void
}

type SettingsSection = 'hub' | 'themes' | 'icons' | 'glass' | 'haptics' | 'animation' | 'about'
type SubSection = Exclude<SettingsSection, 'hub'>

const SUB_TABS: { id: SubSection; label: string }[] = [
  { id: 'themes', label: 'Themes' },
  { id: 'icons', label: 'Icons' },
  { id: 'glass', label: 'Glass' },
  { id: 'haptics', label: 'Haptics' },
  { id: 'animation', label: 'Motion' },
  { id: 'about', label: 'About' },
]

const THEME_OPTIONS: {
  id: InterfaceMode
  label: string
  tagline: string
  hint: string
  swatchBg: string
  Icon: typeof Sparkles
}[] = [
  {
    id: 'standard',
    label: 'Liquid Glass',
    tagline: 'Creamy Frosted',
    hint: 'Creamy frosted optical glass & 3-layer drifting ambient album art.',
    swatchBg: 'linear-gradient(135deg, rgba(56,189,248,0.45), rgba(139,92,246,0.45))',
    Icon: Sparkles,
  },
  {
    id: 'super-glass',
    label: 'Super Glass',
    tagline: 'Crystal Prism',
    hint: 'Extra-creamy high-saturation crystal refraction & luminous depth.',
    swatchBg: 'linear-gradient(135deg, rgba(244,114,182,0.55), rgba(56,189,248,0.65))',
    Icon: Zap,
  },
  {
    id: 'full-bleed',
    label: 'Hero Stage',
    tagline: 'Full Art Deck',
    hint: 'Edge-to-edge rounded hero artwork with dark #141416 Apple control deck.',
    swatchBg: 'linear-gradient(155deg, #ea580c 0%, #991b1b 55%, #141416 100%)',
    Icon: ImageIcon,
  },
  {
    id: 'coverflow-deck',
    label: 'Glass Deck',
    tagline: '5-Card Fanned Pill',
    hint: 'Fanned 5-card CoverFlow stack with 3-zone Apple Liquid Glass control pill.',
    swatchBg: 'linear-gradient(135deg, #dc2626 0%, #f59e0b 52%, #18181b 100%)',
    Icon: Layers,
  },
  {
    id: 'nebula-orb',
    label: 'Nebula Orb',
    tagline: 'Tactile Circles',
    hint: 'Full-bleed portrait poster with stacked right orbs, needle bar & 3 giant Liquid Glass transport circles.',
    swatchBg: 'linear-gradient(155deg, #f97316 0%, #c2410c 52%, #0c0a09 100%)',
    Icon: CircleDot,
  },
  {
    id: 'turntable-pro',
    label: 'Turntable Pro',
    tagline: 'Tonearm & Force Keys',
    hint: 'Analog vinyl platter with pivoting aluminum tonearm & Apple Lock-Screen Force-press hardware buttons.',
    swatchBg: 'linear-gradient(155deg, #786332 0%, #1c1917 58%, #09090b 100%)',
    Icon: Disc3,
  },
  {
    id: 'rotary-text',
    label: 'Rotary Text',
    tagline: 'Type Only Dial',
    hint: 'No graphics, zero blur—minimal curved editorial song wheel & scroll handle.',
    swatchBg: 'linear-gradient(135deg, #272b34, #14161b)',
    Icon: Type,
  },
  {
    id: 'performance',
    label: 'Pure Black',
    tagline: 'All-Black OLED',
    hint: 'All-black #000000 mode, zero glass blur—only song preview, controls & menu.',
    swatchBg: '#000000',
    Icon: Gauge,
  },
  {
    id: 'vinyl',
    label: 'Vinyl Studio',
    tagline: 'Spinning Disc',
    hint: 'Circular spinning vinyl record sleeves inside creamy dark glass.',
    swatchBg: 'radial-gradient(circle, #fbbf24 18%, #11131a 46%, #090a0f 100%)',
    Icon: Disc,
  },
  {
    id: 'noir',
    label: 'Noir Mono',
    tagline: 'Silver Gelatin',
    hint: 'High-contrast monochrome black-and-white album art & smoked glass.',
    swatchBg: 'linear-gradient(135deg, #d4d4d8, #18181b)',
    Icon: Contrast,
  },
]

const GESTURE_MODES: { id: CarouselGestureMode; label: string; desc: string }[] = [
  { id: 'swipe', label: 'Swipe', desc: 'Left / Right' },
  { id: 'scroll', label: 'Scroll', desc: 'Top / Bottom' },
  { id: 'both', label: 'Both', desc: 'Swipe & Wheel' },
]

export function SettingsView({ settings, onChange, onReset }: SettingsViewProps) {
  const [section, setSection] = useState<SettingsSection>('hub')
  const [selectedIconId, setSelectedIconId] = useState(() => loadSelectedAppIconId())
  const [iconStatusText, setIconStatusText] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => subscribeSelectedAppIcon(setSelectedIconId), [])

  const isPerformance = settings.interfaceMode === 'performance'
  const isRotaryText = settings.interfaceMode === 'rotary-text'
  const isFullBleed = settings.interfaceMode === 'full-bleed'
  const bypassesGlass = isPerformance || isRotaryText || isFullBleed
  const currentTheme = THEME_OPTIONS.find((m) => m.id === settings.interfaceMode) ?? THEME_OPTIONS[0]
  const activeIconOpt = getAppIconOption(selectedIconId)

  const navigateSection = (target: SettingsSection) => {
    setSection(target)
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handlePickIcon = (iconId: string) => {
    void selectAppIcon(iconId).then((res) => {
      setIconStatusText(res.message)
    })
  }

  const selectPreset = (preset: PhysicsPreset) => {
    if (preset === 'custom') {
      onChange({ physicsPreset: 'custom' })
      return
    }
    const cfg = PHYSICS_PRESETS[preset]
    onChange({
      physicsPreset: preset,
      springStiffness: cfg.stiffness,
      springDamping: cfg.damping,
    })
  }

  const sectionTitle =
    section === 'themes'
      ? 'Themes & Player'
      : section === 'icons'
        ? 'App Icons'
        : section === 'glass'
          ? 'Liquid Glass'
          : section === 'haptics'
            ? 'Haptics'
            : section === 'animation'
              ? 'Animation'
              : section === 'about'
                ? 'About'
                : 'Settings'

  return (
    <div
      ref={scrollRef}
      className="no-scrollbar relative z-10 h-full w-full overflow-y-auto px-4"
      style={{
        paddingTop: 'max(18px, env(safe-area-inset-top))',
        paddingBottom: 'calc(var(--bottom-nav-clearance) + 12px)',
      }}
    >
      <div className="mx-auto flex w-full max-w-[440px] flex-col gap-3.5">
        {/* Top Header */}
        <div className="flex items-center justify-between px-1">
          {section === 'hub' ? (
            <>
              <div>
                <h1 className="text-[22px] font-bold tracking-tight text-white">Settings</h1>
                <p className="text-xs text-white/65">
                  Themes, Liquid Glass, animations &amp; app info
                </p>
              </div>
              <motion.button
                type="button"
                data-testid="reset-settings-btn"
                whileTap={{ scale: 0.92 }}
                onClick={onReset}
                className="liquid-glass-nav-shell relative flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-semibold text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </motion.button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5">
                <motion.button
                  type="button"
                  data-testid="settings-back-btn"
                  aria-label="Back to Settings"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    triggerButtonHaptic()
                    navigateSection('hub')
                  }}
                  className="liquid-glass-nav-shell relative flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full focus:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className="liquid-glass-active-lens pointer-events-none absolute inset-[3.5px] rounded-full opacity-45"
                  />
                  <ChevronLeft className="relative z-10 h-5 w-5 text-white" strokeWidth={2.2} />
                </motion.button>
                <div>
                  <h1 className="text-[20px] font-bold tracking-tight text-white">
                    {sectionTitle}
                  </h1>
                  <p className="text-[11px] text-white/58">Settings</p>
                </div>
              </div>

              {section !== 'about' && section !== 'icons' && (
                <motion.button
                  type="button"
                  data-testid="reset-settings-btn"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => {
                    triggerButtonHaptic()
                    onReset()
                  }}
                  className="liquid-glass-nav-shell relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </motion.button>
              )}
              {section === 'icons' && selectedIconId !== 'default' && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handlePickIcon('default')}
                  className="liquid-glass-nav-shell relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Default</span>
                </motion.button>
              )}
            </>
          )}
        </div>

        {/* Quick Section Pill Bar inside Sub-Views */}
        {section !== 'hub' && (
          <div className="liquid-glass-nav-shell grid grid-cols-6 gap-0.5 rounded-full p-1">
            {SUB_TABS.map((tab) => {
              const active = section === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`settings-subtab-${tab.id}`}
                  onClick={() => {
                    triggerButtonHaptic()
                    navigateSection(tab.id)
                  }}
                  className={`press-spring rounded-full py-1.5 text-[10.5px] font-semibold transition-colors ${
                    active
                      ? 'liquid-glass-active-lens text-white shadow-sm'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          {section === 'hub' && (
            <motion.div
              key="settings-hub"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col gap-3.5"
            >
              {/* Categorized Preferences Card */}
              <div className="liquid-glass relative overflow-hidden rounded-[24px]">
                <div className="relative z-10 divide-y divide-white/[0.08]">
                  <HubRowButton
                    testId="settings-section-themes"
                    icon={<Palette className="h-4.5 w-4.5 text-white" />}
                    iconBg="linear-gradient(135deg, #8b5cf6, #ec4899)"
                    title="Themes & Player Controls"
                    subtitle={`${currentTheme.label} · ${
                      isRotaryText
                        ? 'Rotary Wheel'
                        : GESTURE_MODES.find((g) => g.id === settings.carouselGesture)?.label ??
                          'Swipe'
                    } · ${settings.cornerFeather}% feather`}
                    onClick={() => navigateSection('themes')}
                  />

                  <HubRowButton
                    testId="settings-section-icons"
                    icon={
                      <img
                        src={activeIconOpt.previewUrl}
                        alt={activeIconOpt.label}
                        draggable={false}
                        className="h-full w-full rounded-[11px] object-cover"
                      />
                    }
                    iconBg="transparent"
                    title="App Icons"
                    subtitle={`${APP_ICON_CATALOG.length} iPhone icons · Active: ${activeIconOpt.label}`}
                    onClick={() => navigateSection('icons')}
                  />

                  <HubRowButton
                    testId="settings-section-glass"
                    icon={<Droplets className="h-4.5 w-4.5 text-white" />}
                    iconBg="linear-gradient(135deg, #0ea5e9, #38bdf8)"
                    title="Liquid Glass"
                    subtitle={
                      bypassesGlass
                        ? `Bypassed in ${currentTheme.label} mode`
                        : `${settings.glassBlur}px blur · ${settings.glassTint}% tint · ${
                            settings.livingReflectionsEnabled ? 'Reflections On' : 'Reflections Off'
                          }`
                    }
                    onClick={() => navigateSection('glass')}
                  />

                  <HubRowButton
                    testId="settings-section-haptics"
                    icon={<Vibrate className="h-4.5 w-4.5 text-white" />}
                    iconBg="linear-gradient(135deg, #f43f5e, #f97316)"
                    title="Haptics"
                    subtitle={
                      settings.hapticsEnabled
                        ? `Enabled · ${settings.hapticForceStrength} Force-Hold & track ticks`
                        : 'Disabled · Tap to turn on Taptic feedback'
                    }
                    onClick={() => navigateSection('haptics')}
                  />

                  <HubRowButton
                    testId="settings-section-animation"
                    icon={<Sliders className="h-4.5 w-4.5 text-white" />}
                    iconBg="linear-gradient(135deg, #f59e0b, #fb7185)"
                    title="Animation & Physics"
                    subtitle={`${
                      settings.physicsPreset.charAt(0).toUpperCase() +
                      settings.physicsPreset.slice(1)
                    } · ${settings.snapDurationMs}ms snap · ${settings.coverTiltDeg}° tilt`}
                    onClick={() => navigateSection('animation')}
                  />
                </div>
              </div>

              {/* About Card */}
              <div className="liquid-glass relative overflow-hidden rounded-[24px]">
                <div className="relative z-10">
                  <HubRowButton
                    testId="settings-section-about"
                    icon={<Info className="h-4.5 w-4.5 text-white" />}
                    iconBg="linear-gradient(135deg, #10b981, #06b6d4)"
                    title="About Music"
                    subtitle="Developer: Vansh · Made just for fun · v27.03.2006"
                    onClick={() => navigateSection('about')}
                  />
                </div>
              </div>

              <p className="pt-1 text-center text-[11px] font-medium text-white/45">
                Developed by Vansh · Made just for fun · Version 27.03.2006
              </p>
            </motion.div>
          )}

          {section === 'icons' && (
            <motion.div
              key="settings-icons"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col gap-3.5"
            >
              {/* Active Icon Spotlight Card */}
              <section className="liquid-glass relative overflow-hidden rounded-[24px] p-4">
                <div className="relative z-10 flex items-center gap-3.5">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[18px] border border-white/25 shadow-xl">
                    <img
                      src={activeIconOpt.previewUrl}
                      alt={activeIconOpt.label}
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-[15px] font-bold tracking-tight text-white">
                        {activeIconOpt.label}
                      </h2>
                      <span className="rounded-full bg-white/12 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-sky-200">
                        Active
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-white/65">{activeIconOpt.subtitle}</p>
                    <p className="mt-1 text-[10.5px] leading-snug text-white/50">
                      {iconStatusText ??
                        'Tap any of the 14 custom Music icons below to change your iPhone icon.'}
                    </p>
                  </div>
                </div>
              </section>

              {/* 14-Icon Grid Selector */}
              <section className="liquid-glass relative overflow-hidden rounded-[24px] p-4">
                <div className="relative z-10">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-white/70">
                      Choose iPhone App Icon
                    </h2>
                    <span className="text-[11px] font-medium text-white/60 tabular-nums">
                      {APP_ICON_CATALOG.length} styles
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {APP_ICON_CATALOG.map((iconOpt) => {
                      const active = selectedIconId === iconOpt.id
                      return (
                        <button
                          key={iconOpt.id}
                          type="button"
                          data-testid={`app-icon-${iconOpt.id}`}
                          onClick={() => handlePickIcon(iconOpt.id)}
                          className={`press-spring group relative flex flex-col items-center rounded-[20px] p-2.5 text-center transition-all ${
                            active
                              ? 'liquid-glass-interactive ring-1 ring-white/55'
                              : 'liquid-glass-dark-capsule hover:bg-white/[0.06]'
                          }`}
                        >
                          <div
                            className="relative h-14 w-14 overflow-hidden rounded-[15px] border border-white/20 shadow-lg"
                            style={
                              active
                                ? { boxShadow: `0 8px 20px ${iconOpt.accentHex}44` }
                                : undefined
                            }
                          >
                            <img
                              src={iconOpt.previewUrl}
                              alt={iconOpt.label}
                              draggable={false}
                              className="h-full w-full object-cover"
                            />
                            {active && (
                              <span className="absolute bottom-1 right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-sky-500 text-white shadow">
                                <Check className="h-2.5 w-2.5" strokeWidth={3} />
                              </span>
                            )}
                          </div>
                          <p className="mt-2 w-full truncate text-[11px] font-semibold text-white">
                            {iconOpt.label}
                          </p>
                          <p className="w-full truncate text-[9.5px] text-white/52">
                            {iconOpt.subtitle}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {section === 'themes' && (
            <motion.div
              key="settings-themes"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col gap-3.5"
            >
              {/* Player Themes Grid */}
              <section className="liquid-glass relative overflow-hidden rounded-[24px] p-4">
                <div className="relative z-10 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-white/70">
                      Player Themes
                    </h2>
                    <span className="rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-0.5 text-[10px] font-semibold text-white/85">
                      {currentTheme.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {THEME_OPTIONS.map(({ id, label, tagline, swatchBg, Icon }) => {
                      const active = settings.interfaceMode === id
                      return (
                        <button
                          key={id}
                          type="button"
                          data-testid={`mode-${id}`}
                          onClick={() => onChange({ interfaceMode: id })}
                          className={`press-spring flex items-center gap-2.5 rounded-2xl p-2.5 text-left ${
                            active
                              ? 'liquid-glass-interactive text-white ring-1 ring-white/50'
                              : 'liquid-glass-dark-capsule text-white/75 hover:text-white'
                          }`}
                        >
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 text-white shadow-inner"
                            style={{ background: swatchBg }}
                          >
                            <Icon className="h-4 w-4 drop-shadow" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[12px] font-semibold leading-tight text-white">
                              {label}
                            </p>
                            <p className="mt-0.5 truncate text-[10px] text-white/58">{tagline}</p>
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  <p className="text-[11px] leading-relaxed text-white/62">{currentTheme.hint}</p>
                </div>
              </section>

              {/* Gesture & Player Layout Options */}
              <section className="liquid-glass relative overflow-hidden rounded-[24px] p-4">
                <div className="relative z-10 flex flex-col gap-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-white/70">
                      Navigation &amp; Layout
                    </h2>
                    <Hand className="h-3.5 w-3.5 text-white/55" />
                  </div>

                  <div className={isRotaryText ? 'pointer-events-none opacity-45' : ''}>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-white/88">Track Change Gesture</span>
                      <span className="text-[11px] font-semibold text-sky-300">
                        {isRotaryText
                          ? 'Rotary Wheel'
                          : GESTURE_MODES.find((g) => g.id === settings.carouselGesture)?.desc}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {GESTURE_MODES.map((g) => {
                        const active = settings.carouselGesture === g.id
                        return (
                          <button
                            key={g.id}
                            type="button"
                            data-testid={`gesture-${g.id}`}
                            onClick={() => onChange({ carouselGesture: g.id })}
                            className={`press-spring rounded-full py-1.5 text-[11.5px] font-semibold ${
                              active
                                ? 'liquid-glass-interactive text-white ring-1 ring-white/45'
                                : 'liquid-glass-dark-capsule text-white/75 hover:text-white'
                            }`}
                          >
                            {g.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-white/10 pt-3">
                    <ToggleRow
                      testId="toggle-oled-black"
                      label="OLED Pure Black Mode"
                      subtitle="Use true #000000 black backdrop canvas"
                      checked={settings.oledPureBlack || isPerformance || isFullBleed}
                      disabled={isPerformance || isRotaryText || isFullBleed}
                      onToggle={() => onChange({ oledPureBlack: !settings.oledPureBlack })}
                    />

                    <ToggleRow
                      testId="toggle-cover-glow"
                      label="Album Art Ambient Glow"
                      subtitle="Colored glow beneath active playing cover"
                      checked={
                        settings.showCoverGlow && !bypassesGlass && settings.interfaceMode !== 'noir'
                      }
                      disabled={bypassesGlass || settings.interfaceMode === 'noir'}
                      onToggle={() => onChange({ showCoverGlow: !settings.showCoverGlow })}
                    />

                    <ToggleRow
                      testId="toggle-mini-waveform"
                      label="Live Audio Waveform"
                      subtitle="Animated sound bars in player & library"
                      checked={settings.showMiniWaveform}
                      onToggle={() => onChange({ showMiniWaveform: !settings.showMiniWaveform })}
                    />

                    <ToggleRow
                      testId="toggle-compact-player"
                      label="Compact Player Layout"
                      subtitle="Tighter album art & floating controls spacing"
                      checked={settings.compactPlayer}
                      disabled={isRotaryText || isFullBleed}
                      onToggle={() => onChange({ compactPlayer: !settings.compactPlayer })}
                    />

                    <div className="border-t border-white/10 pt-2.5">
                      <SliderRow
                        testId="slider-corner-feather"
                        label="Corner Feather Softness"
                        valueLabel={`${settings.cornerFeather}%`}
                        min={0}
                        max={100}
                        step={1}
                        value={settings.cornerFeather}
                        onChange={(v) => onChange({ cornerFeather: v })}
                      />
                    </div>
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {section === 'glass' && (
            <motion.div
              key="settings-glass"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              transition={{ duration: 0.16 }}
            >
              <section className="liquid-glass relative overflow-hidden rounded-[24px] p-4">
                <div className="relative z-10 flex flex-col gap-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-white/70">
                      Optical Liquid Glass
                    </h2>
                    {bypassesGlass && (
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white/65">
                        Bypassed in {currentTheme.label}
                      </span>
                    )}
                  </div>

                  <div className={bypassesGlass ? 'pointer-events-none opacity-45' : ''}>
                    <div className="flex flex-col gap-3.5">
                      <SliderRow
                        testId="slider-glass-blur"
                        label="Glass Creaminess / Blur"
                        valueLabel={`${settings.glassBlur}px`}
                        min={0}
                        max={56}
                        step={1}
                        value={settings.glassBlur}
                        onChange={(v) => onChange({ glassBlur: v })}
                      />

                      <SliderRow
                        testId="slider-glass-tint"
                        label="Glass Tint Opacity"
                        valueLabel={`${settings.glassTint}%`}
                        min={2}
                        max={24}
                        step={1}
                        value={settings.glassTint}
                        onChange={(v) => onChange({ glassTint: v })}
                      />

                      <SliderRow
                        testId="slider-glass-border"
                        label="Glass Border Softness"
                        valueLabel={`${settings.glassBorderOpacity}%`}
                        min={0}
                        max={36}
                        step={1}
                        value={settings.glassBorderOpacity}
                        onChange={(v) => onChange({ glassBorderOpacity: v })}
                      />

                      <SliderRow
                        testId="slider-glass-saturation"
                        label="Backdrop Color Saturation"
                        valueLabel={`${settings.glassSaturation}%`}
                        min={100}
                        max={280}
                        step={5}
                        value={settings.glassSaturation}
                        onChange={(v) => onChange({ glassSaturation: v })}
                      />

                      <SliderRow
                        testId="slider-glass-brightness"
                        label="Glass Surface Brightness"
                        valueLabel={`${settings.glassBrightness}%`}
                        min={80}
                        max={135}
                        step={1}
                        value={settings.glassBrightness}
                        onChange={(v) => onChange({ glassBrightness: v })}
                      />

                      <SliderRow
                        testId="slider-glass-inner-glow"
                        label="Inner Glow Diffusion"
                        valueLabel={`${settings.glassInnerGlow}%`}
                        min={0}
                        max={30}
                        step={1}
                        value={settings.glassInnerGlow}
                        onChange={(v) => onChange({ glassInnerGlow: v })}
                      />

                      <div className="border-t border-white/10 pt-2.5">
                        <ToggleRow
                          label="Living Light Reflections"
                          subtitle="Pointer-reactive diffused sheen across glass"
                          checked={settings.livingReflectionsEnabled}
                          onToggle={() =>
                            onChange({
                              livingReflectionsEnabled: !settings.livingReflectionsEnabled,
                            })
                          }
                        />
                        {settings.livingReflectionsEnabled && (
                          <div className="mt-2">
                            <SliderRow
                              testId="slider-living-reflections"
                              label="Reflection Intensity"
                              valueLabel={`${settings.livingReflectionsIntensity}%`}
                              min={0}
                              max={100}
                              step={1}
                              value={settings.livingReflectionsIntensity}
                              onChange={(v) => onChange({ livingReflectionsIntensity: v })}
                            />
                          </div>
                        )}
                      </div>

                      <div className="border-t border-white/10 pt-2.5">
                        <SliderRow
                          label="Ambient Glow Brightness"
                          valueLabel={`${settings.ambientGlowBrightness}%`}
                          min={35}
                          max={130}
                          step={1}
                          value={settings.ambientGlowBrightness}
                          onChange={(v) => onChange({ ambientGlowBrightness: v })}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {section === 'haptics' && (
            <motion.div
              key="settings-haptics"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col gap-3.5"
            >
              {/* Master System Haptics & Feedback Toggles */}
              <section className="liquid-glass relative overflow-hidden rounded-[24px] p-4">
                <div className="relative z-10 flex flex-col gap-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-white/70">
                      Taptic Engine &amp; Haptics
                    </h2>
                    <Smartphone className="h-3.5 w-3.5 text-white/55" />
                  </div>

                  <ToggleRow
                    testId="toggle-haptics-enabled"
                    label="Enable App Haptics"
                    subtitle="Turn tactile feedback on or off across Music"
                    checked={settings.hapticsEnabled}
                    onToggle={() => {
                      const next = !settings.hapticsEnabled
                      onChange({ hapticsEnabled: next })
                      if (next) {
                        window.setTimeout(() => triggerTestHaptic('tap'), 20)
                      }
                    }}
                  />

                  <div
                    className={`flex flex-col gap-3 border-t border-white/10 pt-3 ${
                      !settings.hapticsEnabled ? 'pointer-events-none opacity-45' : ''
                    }`}
                  >
                    <ToggleRow
                      testId="toggle-haptic-track"
                      label="Next, Prev &amp; Swipe Haptics"
                      subtitle="Tactile detent when skipping or scrolling songs"
                      checked={settings.hapticTrackSwitch}
                      disabled={!settings.hapticsEnabled}
                      onToggle={() => onChange({ hapticTrackSwitch: !settings.hapticTrackSwitch })}
                    />

                    <ToggleRow
                      testId="toggle-haptic-buttons"
                      label="Buttons &amp; Navigation Haptics"
                      subtitle="Light tap feel on Play/Pause, tabs &amp; controls"
                      checked={settings.hapticButtons}
                      disabled={!settings.hapticsEnabled}
                      onToggle={() => onChange({ hapticButtons: !settings.hapticButtons })}
                    />

                    {/* Turntable Notification-Center Force Hold Pop Strength */}
                    <div className="border-t border-white/10 pt-2.5">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-medium text-white/88">
                          Force-Press Strength (Turntable Pro)
                        </span>
                        <span className="text-[11px] font-semibold capitalize text-rose-300">
                          {settings.hapticForceStrength}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['light', 'medium', 'heavy'] as HapticStrength[]).map((level) => {
                          const active = settings.hapticForceStrength === level
                          return (
                            <button
                              key={level}
                              type="button"
                              data-testid={`haptic-strength-${level}`}
                              onClick={() => {
                                onChange({ hapticForceStrength: level })
                                window.setTimeout(() => triggerTestHaptic('force'), 20)
                              }}
                              className={`press-spring rounded-full py-1.5 text-[11.5px] font-semibold capitalize ${
                                active
                                  ? 'liquid-glass-interactive text-white ring-1 ring-white/45'
                                  : 'liquid-glass-dark-capsule text-white/75 hover:text-white'
                              }`}
                            >
                              {level}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Haptic Preview Deck */}
              <section className="liquid-glass relative overflow-hidden rounded-[24px] p-4">
                <div className="relative z-10 flex flex-col gap-2.5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-white/70">
                    Test Haptic Feel
                  </h2>
                  <p className="text-[11px] leading-relaxed text-white/60">
                    Uses native iOS Taptic Engine when built via Capacitor, or vibration haptics in
                    supported mobile browsers.
                  </p>
                  <div
                    className={`mt-1 grid grid-cols-3 gap-2 ${
                      !settings.hapticsEnabled ? 'pointer-events-none opacity-45' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => triggerTestHaptic('tap')}
                      className="liquid-glass-dark-capsule press-spring rounded-full py-2 text-[11px] font-semibold text-white/90 hover:text-white"
                    >
                      Button Tap
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerTestHaptic('track')}
                      className="liquid-glass-dark-capsule press-spring rounded-full py-2 text-[11px] font-semibold text-white/90 hover:text-white"
                    >
                      Next / Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerTestHaptic('force')}
                      className="liquid-glass-interactive press-spring rounded-full py-2 text-[11px] font-semibold text-white"
                    >
                      Force Pop
                    </button>
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {section === 'animation' && (
            <motion.div
              key="settings-animation"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              transition={{ duration: 0.16 }}
            >
              <section className="liquid-glass relative overflow-hidden rounded-[24px] p-4">
                <div className="relative z-10 flex flex-col gap-3.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-white/70">
                      Motion &amp; Spring Physics
                    </h2>
                    <Sliders className="h-3.5 w-3.5 text-white/55" />
                  </div>

                  <SliderRow
                    testId="slider-snap-speed"
                    label="Swipe / Scroll Snap Speed"
                    valueLabel={`${settings.snapDurationMs}ms`}
                    min={200}
                    max={700}
                    step={10}
                    value={settings.snapDurationMs}
                    onChange={(v) => onChange({ snapDurationMs: v })}
                  />

                  <SliderRow
                    testId="slider-cover-tilt"
                    label="3D Cover Drag Tilt"
                    valueLabel={`${settings.coverTiltDeg}°`}
                    min={0}
                    max={18}
                    step={1}
                    value={settings.coverTiltDeg}
                    onChange={(v) => onChange({ coverTiltDeg: v })}
                  />

                  <SliderRow
                    testId="slider-paused-scale"
                    label="Paused Cover Zoom Scale"
                    valueLabel={settings.pausedCoverScale.toFixed(2)}
                    min={0.78}
                    max={1}
                    step={0.01}
                    value={settings.pausedCoverScale}
                    onChange={(v) => onChange({ pausedCoverScale: v })}
                  />

                  <SliderRow
                    testId="slider-press-bounce"
                    label="Button Press Bounce"
                    valueLabel={settings.pressBounceScale.toFixed(2)}
                    min={0.84}
                    max={0.98}
                    step={0.01}
                    value={settings.pressBounceScale}
                    onChange={(v) => onChange({ pressBounceScale: v })}
                  />

                  <SliderRow
                    label="Rack-Focus Depth Blur"
                    valueLabel={`${settings.rackFocusSideBlur}px`}
                    min={4}
                    max={28}
                    step={1}
                    value={settings.rackFocusSideBlur}
                    onChange={(v) => onChange({ rackFocusSideBlur: v })}
                  />

                  <SliderRow
                    label="Side Cover Scale Depth"
                    valueLabel={settings.sideCoverScale.toFixed(2)}
                    min={0.72}
                    max={0.95}
                    step={0.01}
                    value={settings.sideCoverScale}
                    onChange={(v) => onChange({ sideCoverScale: v })}
                  />

                  <SliderRow
                    testId="slider-ambient-drift"
                    label="Ambient Drift Cycle"
                    valueLabel={`${settings.ambientDriftSeconds}s`}
                    min={8}
                    max={36}
                    step={1}
                    value={settings.ambientDriftSeconds}
                    onChange={(v) => onChange({ ambientDriftSeconds: v })}
                  />

                  <SliderRow
                    label="Background Crossfade Speed"
                    valueLabel={`${settings.bgCrossfadeMs}ms`}
                    min={200}
                    max={1200}
                    step={25}
                    value={settings.bgCrossfadeMs}
                    onChange={(v) => onChange({ bgCrossfadeMs: v })}
                  />

                  {/* Dock Physics Preset */}
                  <div className="border-t border-white/10 pt-2.5">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-white/85">Dock Physics Preset</span>
                      <span className="text-[11px] font-semibold capitalize text-sky-300">
                        {settings.physicsPreset}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['silky', 'snappy', 'bouncy', 'custom'] as PhysicsPreset[]).map(
                        (preset) => {
                          const active = settings.physicsPreset === preset
                          return (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => selectPreset(preset)}
                              className={`press-spring rounded-full py-1.5 text-[11px] font-semibold capitalize ${
                                active
                                  ? 'liquid-glass-interactive text-white ring-1 ring-white/50'
                                  : 'liquid-glass-dark-capsule text-white/75 hover:text-white'
                              }`}
                            >
                              {preset}
                            </button>
                          )
                        },
                      )}
                    </div>

                    {settings.physicsPreset === 'custom' && (
                      <div className="mt-3 flex flex-col gap-2.5 rounded-2xl border border-white/10 bg-black/20 p-3">
                        <SliderRow
                          label="Spring Stiffness"
                          valueLabel={`${settings.springStiffness}`}
                          min={120}
                          max={550}
                          step={5}
                          value={settings.springStiffness}
                          onChange={(v) => onChange({ springStiffness: v })}
                        />
                        <SliderRow
                          label="Spring Damping"
                          valueLabel={`${settings.springDamping}`}
                          min={14}
                          max={48}
                          step={1}
                          value={settings.springDamping}
                          onChange={(v) => onChange({ springDamping: v })}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 border-t border-white/10 pt-2.5">
                    <ToggleRow
                      label="Elastic Pill Stretch"
                      subtitle="Fluid liquid stretch when switching bottom tabs"
                      checked={settings.elasticPillStretch}
                      onToggle={() =>
                        onChange({ elasticPillStretch: !settings.elasticPillStretch })
                      }
                    />

                    <ToggleRow
                      label="Now-Playing Subtle Float"
                      subtitle="Gentle vertical float when playing"
                      checked={settings.nowPlayingFloat}
                      onToggle={() => onChange({ nowPlayingFloat: !settings.nowPlayingFloat })}
                    />
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {section === 'about' && (
            <motion.div
              key="settings-about"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              transition={{ duration: 0.16 }}
              className="flex flex-col gap-3.5"
            >
              {/* Brand Hero Card */}
              <section className="liquid-glass relative overflow-hidden rounded-[26px] px-5 py-6 text-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-4 h-36 w-52 -translate-x-1/2 rounded-full blur-2xl"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(56,189,248,0.28) 0%, rgba(168,85,247,0.2) 55%, transparent 100%)',
                  }}
                />
                <div className="relative z-10 flex flex-col items-center">
                  <div className="mb-3 h-16 w-16 overflow-hidden rounded-[22px] border border-white/25 shadow-lg">
                    <img
                      src={activeIconOpt.previewUrl}
                      alt="Music app icon"
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <VanshBrandMark theme={settings.interfaceMode} className="text-[26px]" />

                  <p className="mt-1.5 text-sm font-semibold text-white">Music</p>
                  <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-white/65">
                    Made just for fun — an offline iPhone music player crafted with creamy Liquid
                    Glass &amp; silky motion physics.
                  </p>

                  <span
                    data-testid="about-version-badge"
                    className="liquid-glass-dark-capsule mt-3.5 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-semibold tracking-wide text-sky-200 tabular-nums"
                  >
                    <span>Version 27.03.2006</span>
                  </span>
                </div>
              </section>

              {/* Developer & App Credits Inset List */}
              <section className="liquid-glass relative overflow-hidden rounded-[24px]">
                <div className="relative z-10 divide-y divide-white/[0.08]">
                  <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
                        <User className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-medium text-white/75">Developer</span>
                    </div>
                    <span
                      data-testid="about-developer-name"
                      className="text-xs font-semibold text-white"
                    >
                      Vansh
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
                        <Heart className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-medium text-white/75">Built With Purpose</span>
                    </div>
                    <span className="text-xs font-semibold text-white">Made just for fun</span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                        <Info className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-medium text-white/75">App Version</span>
                    </div>
                    <span className="text-xs font-semibold text-white tabular-nums">27.03.2006</span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                        <Disc className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-medium text-white/75">Storage Engine</span>
                    </div>
                    <span className="text-xs font-medium text-white/85">100% Offline IndexedDB</span>
                  </div>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

interface HubRowButtonProps {
  title: string
  subtitle: string
  icon: React.ReactNode
  iconBg: string
  testId?: string
  onClick: () => void
}

function HubRowButton({
  title,
  subtitle,
  icon,
  iconBg,
  testId,
  onClick,
}: HubRowButtonProps) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={() => {
        triggerButtonHaptic()
        onClick()
      }}
      className="press-spring flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.04] active:bg-white/[0.07]"
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] shadow-md"
        style={{ background: iconBg }}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold tracking-tight text-white">{title}</p>
        <p className="mt-0.5 truncate text-[11.5px] text-white/58">{subtitle}</p>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-white/40" />
    </button>
  )
}

interface SliderRowProps {
  label: string
  valueLabel: string
  min: number
  max: number
  step: number
  value: number
  testId?: string
  onChange: (value: number) => void
}

function SliderRow({
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  testId,
  onChange,
}: SliderRowProps) {
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-white/88">{label}</span>
        <span className="font-semibold text-white tabular-nums">{valueLabel}</span>
      </div>
      <input
        data-testid={testId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="glass-slider mt-0.5"
      />
    </div>
  )
}

interface ToggleRowProps {
  label: string
  subtitle: string
  checked: boolean
  disabled?: boolean
  testId?: string
  onToggle: () => void
}

function ToggleRow({
  label,
  subtitle,
  checked,
  disabled = false,
  testId,
  onToggle,
}: ToggleRowProps) {
  return (
    <div
      className={`flex items-center justify-between gap-3 ${
        disabled ? 'pointer-events-none opacity-50' : ''
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-white">{label}</p>
        <p className="text-[11px] text-white/60">{subtitle}</p>
      </div>
      <button
        type="button"
        data-testid={testId}
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => {
          triggerButtonHaptic()
          onToggle()
        }}
        className={`relative h-7 w-12 shrink-0 rounded-full border border-white/25 p-0.5 transition-colors ${
          checked ? 'bg-sky-400/55' : 'bg-white/15'
        }`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
          className={`block h-5.5 w-5.5 rounded-full bg-white shadow-md ${
            checked ? 'ml-auto' : 'mr-auto'
          }`}
        />
      </button>
    </div>
  )
}
