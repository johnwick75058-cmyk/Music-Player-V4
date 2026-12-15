import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AmbientBackground } from './components/AmbientBackground.tsx'
import { FilesLibraryView } from './components/FilesLibraryView.tsx'
import { LiquidTabBar } from './components/LiquidTabBar.tsx'
import { MusicInfoModal } from './components/MusicInfoModal.tsx'
import { GlassDeckPlayer } from './components/GlassDeckPlayer.tsx'
import { HeroStagePlayer } from './components/HeroStagePlayer.tsx'
import { NebulaOrbPlayer } from './components/NebulaOrbPlayer.tsx'
import { PlayerCarousel } from './components/PlayerCarousel.tsx'
import { RotaryTextPlayer } from './components/RotaryTextPlayer.tsx'
import { SearchView } from './components/SearchView.tsx'
import { SettingsView } from './components/SettingsView.tsx'
import { SleepTimerView } from './components/SleepTimerView.tsx'
import { TurntableProPlayer } from './components/TurntableProPlayer.tsx'
import { audioEngine, type AudioSnapshot } from './services/audioEngine.ts'
import {
  deleteTrackById,
  getAllTracks,
  loadActiveTrackId,
  putTracks,
  saveActiveTrackId,
  updateTrackMetadata,
} from './services/db.ts'
import { createOfflineDemoTracks } from './services/demoTracks.ts'
import { generatePreblurredVariants, seedBlurCache } from './services/coverBlurCache.ts'
import { parseAudioFileToTrack } from './services/metadataParser.ts'
import {
  initNativeTabbar,
  isNativeCapacitorApp,
  syncNativeTabbarState,
} from './services/nativeTabbar.ts'
import { hexToRgbTriplet } from './utils/format.ts'
import {
  applySettingsToCssVars,
  DEFAULT_GLASS_SETTINGS,
  loadSettings,
  saveSettings,
} from './services/settingsStore.ts'
import {
  syncHapticConfig,
  triggerButtonHaptic,
  triggerTrackSwitchHaptic,
} from './services/hapticsService.ts'
import { initAppIconOnStartup } from './services/appIconService.ts'
import type { AppTab, GlassSettings, SleepTimerState, TrackRecord } from './types/music.ts'

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('player')
  const [tracks, setTracks] = useState<TrackRecord[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [isReady, setIsReady] = useState(false)

  const [settings, setSettings] = useState<GlassSettings>(() => {
    const initial = loadSettings()
    applySettingsToCssVars(initial)
    return initial
  })

  const [audioSnap, setAudioSnap] = useState<AudioSnapshot>(() => audioEngine.getSnapshot())
  const [shuffle, setShuffle] = useState(false)
  const [loop, setLoop] = useState(false)

  const [isImporting, setIsImporting] = useState(false)
  const [importProgressText, setImportProgressText] = useState<string | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [infoModalTrack, setInfoModalTrack] = useState<TrackRecord | null>(null)

  const [selectedTimerMinutes, setSelectedTimerMinutes] = useState(15)
  const [sleepEndChime, setSleepEndChime] = useState<boolean>(() => {
    try {
      return localStorage.getItem('glasswave.timerChime.v1') === '1'
    } catch {
      return false
    }
  })
  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>(() => {
    let savedFade = 15
    try {
      const raw = Number(localStorage.getItem('glasswave.timerFadeSec.v1'))
      if (Number.isFinite(raw) && raw >= 5 && raw <= 60) savedFade = raw
    } catch {
      // Ignore storage read error
    }
    return {
      active: false,
      paused: false,
      mode: 'duration',
      totalSeconds: 15 * 60,
      remainingSeconds: 15 * 60,
      gentleFadeOut: true,
      fadeOutSeconds: savedFade,
    }
  })

  const fileInputRef = useRef<HTMLInputElement>(null)
  const toastTimerRef = useRef<number | null>(null)
  const isNativeApp = isNativeCapacitorApp()
  const [nativeNavReady, setNativeNavReady] = useState(false)
  const initialTabRef = useRef<AppTab>(activeTab)

  const nativeTimerBadge = sleepTimer.active
    ? sleepTimer.mode === 'end-of-track'
      ? 'End'
      : String(Math.max(1, Math.ceil(sleepTimer.remainingSeconds / 60)))
    : null

  // Initialize native iOS Liquid Glass bottom tabbar when running inside Capacitor
  useEffect(() => {
    if (!isNativeApp) return
    document.documentElement.setAttribute('data-native-app', 'true')
    let cancelled = false
    let cleanup = () => {}

    void initNativeTabbar(initialTabRef.current, (tab) => {
      setActiveTab(tab)
    }).then((dispose) => {
      if (cancelled) {
        dispose()
      } else {
        cleanup = dispose
        setNativeNavReady(true)
      }
    })

    return () => {
      cancelled = true
      cleanup()
    }
  }, [isNativeApp])

  // Sync active tab, sleep timer badge, and modal visibility to native iOS tabbar
  useEffect(() => {
    if (!isNativeApp || !nativeNavReady) return
    void syncNativeTabbarState(activeTab, nativeTimerBadge, infoModalTrack !== null)
  }, [isNativeApp, nativeNavReady, activeTab, nativeTimerBadge, infoModalTrack])

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null)
    }, 2600)
  }, [])

  // Subscribe to single-audio engine snapshots
  useEffect(() => {
    return audioEngine.subscribe(setAudioSnap)
  }, [])

  // Sync CSS variables, Haptics config & localStorage whenever settings change
  useEffect(() => {
    applySettingsToCssVars(settings)
    syncHapticConfig(settings)
    saveSettings(settings)
  }, [settings])

  // Apply saved iPhone / PWA icon metadata on startup
  useEffect(() => {
    initAppIconOnStartup()
  }, [])

  // Load persisted offline tracks from IndexedDB on startup
  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      try {
        const stored = await getAllTracks()
        if (cancelled) return
        for (const t of stored) {
          if (t.blurredCoverDataUrl && t.ambientCoverDataUrl) {
            seedBlurCache(t.id, {
              blurredCoverDataUrl: t.blurredCoverDataUrl,
              ambientCoverDataUrl: t.ambientCoverDataUrl,
            })
          } else if (t.coverDataUrl) {
            void generatePreblurredVariants(t.id, t.coverDataUrl)
          }
        }
        setTracks(stored)
        if (stored.length > 0) {
          const savedId = loadActiveTrackId()
          const foundIdx = savedId ? stored.findIndex((t) => t.id === savedId) : -1
          const startIdx = foundIdx >= 0 ? foundIdx : 0
          setActiveIndex(startIdx)
          saveActiveTrackId(stored[startIdx].id)
          void audioEngine.loadTrack(stored[startIdx], false)
        }
      } catch {
        // Ignore IDB boot error cleanly
      } finally {
        if (!cancelled) setIsReady(true)
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
  }, [])

  const activeTrack = tracks[activeIndex] ?? null

  // Sync active album accent color RGB triplet for living optical glass caustics
  useEffect(() => {
    const rgb = hexToRgbTriplet(activeTrack?.accentColor ?? '#38bdf8')
    document.documentElement.style.setProperty('--track-accent-rgb', rgb)
  }, [activeTrack?.accentColor])

  // Global pointer/touch light tracker for iOS 27 living Liquid Glass reflections
  useEffect(() => {
    if (
      settings.interfaceMode === 'performance' ||
      settings.interfaceMode === 'rotary-text' ||
      settings.interfaceMode === 'full-bleed'
    ) {
      return
    }
    let targetX = 50
    let targetY = 34
    let currentX = 50
    let currentY = 34
    let rafId = 0

    const onPointerMove = (e: PointerEvent) => {
      const w = Math.max(1, window.innerWidth)
      const h = Math.max(1, window.innerHeight)
      targetX = Math.max(5, Math.min(95, (e.clientX / w) * 100))
      targetY = Math.max(5, Math.min(95, (e.clientY / h) * 100))
    }

    const tick = () => {
      currentX += (targetX - currentX) * 0.14
      currentY += (targetY - currentY) * 0.14
      const style = document.documentElement.style
      style.setProperty('--pointer-x', `${currentX.toFixed(1)}%`)
      style.setProperty('--pointer-y', `${currentY.toFixed(1)}%`)
      rafId = window.requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerMove, { passive: true })
    rafId = window.requestAnimationFrame(tick)

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerMove)
      window.cancelAnimationFrame(rafId)
    }
  }, [settings.interfaceMode])

  const selectTrackByIndex = useCallback(
    (index: number, autoplay: boolean | 'preserve' = 'preserve', withHaptic = true) => {
      if (tracks.length === 0) return
      const clamped = Math.max(0, Math.min(tracks.length - 1, index))
      if (withHaptic && clamped !== activeIndex) {
        triggerTrackSwitchHaptic()
      }
      const target = tracks[clamped]
      setActiveIndex(clamped)
      saveActiveTrackId(target.id)
      void audioEngine.loadTrack(target, autoplay)
    },
    [tracks, activeIndex],
  )

  const handleNext = useCallback(
    (autoplay: boolean | 'preserve' = 'preserve') => {
      if (tracks.length === 0) return
      triggerTrackSwitchHaptic()
      if (shuffle && tracks.length > 1) {
        let nextIdx = activeIndex
        while (nextIdx === activeIndex) {
          nextIdx = Math.floor(Math.random() * tracks.length)
        }
        selectTrackByIndex(nextIdx, autoplay, false)
        return
      }
      const nextIdx = (activeIndex + 1) % tracks.length
      selectTrackByIndex(nextIdx, autoplay, false)
    },
    [tracks.length, shuffle, activeIndex, selectTrackByIndex],
  )

  const handlePrev = useCallback(
    (autoplay: boolean | 'preserve' = 'preserve') => {
      if (tracks.length === 0) return
      triggerTrackSwitchHaptic()
      if (audioEngine.getSnapshot().currentTime > 3) {
        audioEngine.seek(0)
        return
      }
      if (shuffle && tracks.length > 1) {
        let prevIdx = activeIndex
        while (prevIdx === activeIndex) {
          prevIdx = Math.floor(Math.random() * tracks.length)
        }
        selectTrackByIndex(prevIdx, autoplay, false)
        return
      }
      const prevIdx = (activeIndex - 1 + tracks.length) % tracks.length
      selectTrackByIndex(prevIdx, autoplay, false)
    },
    [tracks.length, shuffle, activeIndex, selectTrackByIndex],
  )

  // Keep audio loop flag updated (override loop if end-of-track sleep timer is armed)
  useEffect(() => {
    const endOfTrackArmed =
      sleepTimer.active && !sleepTimer.paused && sleepTimer.mode === 'end-of-track'
    audioEngine.setLoop(loop && !endOfTrackArmed)
  }, [loop, sleepTimer.active, sleepTimer.paused, sleepTimer.mode])

  // Soft warm completion chime using Web Audio API (no external audio assets)
  const playSleepEndChime = useCallback(() => {
    if (!sleepEndChime) return
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctx) return
      const ctx = new Ctx()
      const now = ctx.currentTime
      const notes = [528, 792]
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + i * 0.12)
        gain.gain.setValueAtTime(0.0001, now + i * 0.12)
        gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.12 + 0.08)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 1.45)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + i * 0.12)
        osc.stop(now + i * 0.12 + 1.5)
      })
      window.setTimeout(() => {
        void ctx.close()
      }, 1900)
    } catch {
      // Ignore audio context errors
    }
  }, [sleepEndChime])

  // Register Media Session + Ended handlers
  useEffect(() => {
    audioEngine.setHandlers({
      onNext: () => handleNext(true),
      onPrev: () => handlePrev(true),
      onEnded: () => {
        if (sleepTimer.active && !sleepTimer.paused && sleepTimer.mode === 'end-of-track') {
          audioEngine.pause()
          audioEngine.restoreVolume()
          playSleepEndChime()
          setSleepTimer((prev) => ({
            ...prev,
            active: false,
            paused: false,
            remainingSeconds: selectedTimerMinutes * 60,
          }))
          showToast('Sleep timer finished')
          return
        }
        if (tracks.length > 1 || shuffle) {
          handleNext(true)
        }
      },
    })
  }, [
    handleNext,
    handlePrev,
    sleepTimer.active,
    sleepTimer.paused,
    sleepTimer.mode,
    selectedTimerMinutes,
    tracks.length,
    shuffle,
    showToast,
    playSleepEndChime,
  ])

  // Sleep Timer countdown & customizable Gentle Fade-Out for duration mode
  const lastTickRef = useRef<number>(0)
  useEffect(() => {
    if (!sleepTimer.active || sleepTimer.paused || sleepTimer.mode !== 'duration') {
      return
    }
    lastTickRef.current = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      const elapsedSec = (now - lastTickRef.current) / 1000
      lastTickRef.current = now

      setSleepTimer((prev) => {
        if (!prev.active || prev.paused || prev.mode !== 'duration') return prev
        const nextRemaining = Math.max(0, prev.remainingSeconds - elapsedSec)
        const fadeWindow = Math.max(5, prev.fadeOutSeconds || 15)

        if (prev.gentleFadeOut && nextRemaining <= fadeWindow && nextRemaining > 0) {
          audioEngine.setFadeMultiplier(nextRemaining / fadeWindow)
        }

        if (nextRemaining <= 0) {
          audioEngine.pause()
          audioEngine.restoreVolume()
          playSleepEndChime()
          return {
            ...prev,
            active: false,
            paused: false,
            remainingSeconds: selectedTimerMinutes * 60,
          }
        }

        return {
          ...prev,
          remainingSeconds: nextRemaining,
        }
      })
    }, 250)

    return () => window.clearInterval(id)
  }, [sleepTimer.active, sleepTimer.paused, sleepTimer.mode, selectedTimerMinutes, playSleepEndChime])

  // End-of-track Gentle Fade-Out monitor (subscribes directly to progress without re-rendering App)
  useEffect(() => {
    if (!sleepTimer.active || sleepTimer.paused || sleepTimer.mode !== 'end-of-track') {
      return
    }
    if (!sleepTimer.gentleFadeOut) {
      audioEngine.restoreVolume()
      return
    }
    const fadeWindow = Math.max(5, sleepTimer.fadeOutSeconds || 15)
    return audioEngine.subscribeProgress(({ currentTime, duration, isPlaying }) => {
      if (!isPlaying) return
      const remaining = Math.max(0, duration - currentTime)
      if (duration > fadeWindow + 3 && remaining <= fadeWindow) {
        audioEngine.setFadeMultiplier(Math.max(0, remaining / fadeWindow))
      } else {
        audioEngine.restoreVolume()
      }
    })
  }, [sleepTimer.active, sleepTimer.paused, sleepTimer.mode, sleepTimer.gentleFadeOut, sleepTimer.fadeOutSeconds])

  const triggerFilePicker = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const files = Array.from(fileList)
    setIsImporting(true)
    try {
      const imported: TrackRecord[] = []
      for (let i = 0; i < files.length; i++) {
        setImportProgressText(`Importing ${i + 1} / ${files.length}...`)
        try {
          const record = await parseAudioFileToTrack(files[i], i)
          imported.push(record)
        } catch {
          // Skip unreadable file cleanly without aborting batch
        }
      }

      if (imported.length > 0) {
        await putTracks(imported)
        const wasEmpty = tracks.length === 0
        const nextTracks = [...tracks, ...imported]
        setTracks(nextTracks)
        if (wasEmpty) {
          setActiveIndex(0)
          saveActiveTrackId(imported[0].id)
          void audioEngine.loadTrack(imported[0], false)
        }
        showToast(
          `Saved ${imported.length} ${imported.length === 1 ? 'track' : 'tracks'} offline`,
        )
      }
    } finally {
      setIsImporting(false)
      setImportProgressText(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleLoadDemoTracks = async () => {
    setIsImporting(true)
    setImportProgressText('Synthesizing offline tracks...')
    try {
      const existingIds = new Set(tracks.map((t) => t.id))
      const created = await createOfflineDemoTracks(existingIds)
      if (created.length === 0) {
        showToast('Demo tracks already loaded')
        return
      }
      await putTracks(created)
      const wasEmpty = tracks.length === 0
      const nextTracks = [...tracks, ...created]
      setTracks(nextTracks)
      if (wasEmpty) {
        setActiveIndex(0)
        saveActiveTrackId(created[0].id)
        void audioEngine.loadTrack(created[0], false)
      }
      showToast(`Loaded ${created.length} offline demo tracks`)
    } finally {
      setIsImporting(false)
      setImportProgressText(null)
    }
  }

  const handleRenameTrack = async (trackId: string, newTitle: string, newArtist: string) => {
    const updated = await updateTrackMetadata(trackId, { title: newTitle, artist: newArtist })
    if (!updated) return
    setTracks((prev) => prev.map((t) => (t.id === trackId ? updated : t)))
    setInfoModalTrack((prev) => (prev && prev.id === trackId ? updated : prev))
    audioEngine.updateTrackMetadataOnly(updated)
    showToast('Track info updated')
  }

  const handleDeleteTrack = async (track: TrackRecord) => {
    await deleteTrackById(track.id)
    const deletedIdx = tracks.findIndex((t) => t.id === track.id)
    const remaining = tracks.filter((t) => t.id !== track.id)
    setTracks(remaining)
    setInfoModalTrack((prev) => (prev?.id === track.id ? null : prev))

    if (remaining.length === 0) {
      setActiveIndex(0)
      saveActiveTrackId(null)
      await audioEngine.loadTrack(null, false)
    } else if (deletedIdx === activeIndex) {
      const nextIdx = Math.min(deletedIdx, remaining.length - 1)
      setActiveIndex(nextIdx)
      saveActiveTrackId(remaining[nextIdx].id)
      await audioEngine.loadTrack(remaining[nextIdx], false)
    } else if (deletedIdx < activeIndex) {
      setActiveIndex((idx) => Math.max(0, idx - 1))
    }

    showToast(`Deleted "${track.title}"`)
  }

  const handleUpdateSettings = (patch: Partial<GlassSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }

  const handleResetSettings = () => {
    setSettings({ ...DEFAULT_GLASS_SETTINGS })
    showToast('Reset Liquid Glass settings')
  }

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden select-none">
      {/* Hidden native multi-file audio picker */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.m4a,.wav,.flac,.aac,.ogg"
        className="hidden"
        onChange={(e) => void handleFilesSelected(e.target.files)}
      />

      {/* Dynamic Ambient Album Art Backdrop */}
      <AmbientBackground track={activeTrack} settings={settings} />

      {/* Subtle Floating Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key="toast"
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4"
            style={{ top: 'max(14px, env(safe-area-inset-top))' }}
          >
            <div className="liquid-glass rounded-full px-4 py-1.5 text-xs font-medium text-white shadow-xl">
              {toastMessage}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Views */}
      {isReady && (
        <AnimatePresence mode="wait">
          {activeTab === 'player' && (
            <motion.div
              key="tab-player"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="h-full w-full"
            >
              {settings.interfaceMode === 'rotary-text' ? (
                <RotaryTextPlayer
                  tracks={tracks}
                  activeIndex={activeIndex}
                  isPlaying={audioSnap.isPlaying}
                  duration={audioSnap.duration}
                  snapDurationMs={settings.snapDurationMs}
                  shuffle={shuffle}
                  loop={loop}
                  isImporting={isImporting}
                  onSelectIndex={(idx) => selectTrackByIndex(idx, 'preserve')}
                  onTogglePlay={() => {
                    triggerButtonHaptic()
                    void audioEngine.togglePlay()
                  }}
                  onNext={() => handleNext(true)}
                  onPrev={() => handlePrev(true)}
                  onSeek={(sec) => audioEngine.seek(sec)}
                  onToggleShuffle={() => {
                    triggerButtonHaptic()
                    setShuffle((s) => !s)
                  }}
                  onToggleLoop={() => {
                    triggerButtonHaptic()
                    setLoop((l) => !l)
                  }}
                  onOpenInfo={(track) => {
                    triggerButtonHaptic()
                    setInfoModalTrack(track)
                  }}
                  onImportFiles={triggerFilePicker}
                  onLoadDemoTracks={() => void handleLoadDemoTracks()}
                />
              ) : settings.interfaceMode === 'full-bleed' ? (
                <HeroStagePlayer
                  tracks={tracks}
                  activeIndex={activeIndex}
                  isPlaying={audioSnap.isPlaying}
                  duration={audioSnap.duration}
                  shuffle={shuffle}
                  loop={loop}
                  settings={settings}
                  isImporting={isImporting}
                  onSelectIndex={(idx) => selectTrackByIndex(idx, 'preserve')}
                  onTogglePlay={() => {
                    triggerButtonHaptic()
                    void audioEngine.togglePlay()
                  }}
                  onNext={() => handleNext(true)}
                  onPrev={() => handlePrev(true)}
                  onSeek={(sec) => audioEngine.seek(sec)}
                  onToggleShuffle={() => {
                    triggerButtonHaptic()
                    setShuffle((s) => !s)
                  }}
                  onToggleLoop={() => {
                    triggerButtonHaptic()
                    setLoop((l) => !l)
                  }}
                  onOpenInfo={(track) => {
                    triggerButtonHaptic()
                    setInfoModalTrack(track)
                  }}
                  onImportFiles={triggerFilePicker}
                  onLoadDemoTracks={() => void handleLoadDemoTracks()}
                />
              ) : settings.interfaceMode === 'coverflow-deck' ? (
                <GlassDeckPlayer
                  tracks={tracks}
                  activeIndex={activeIndex}
                  isPlaying={audioSnap.isPlaying}
                  duration={audioSnap.duration}
                  shuffle={shuffle}
                  loop={loop}
                  settings={settings}
                  isImporting={isImporting}
                  onSelectIndex={(idx) => selectTrackByIndex(idx, 'preserve')}
                  onTogglePlay={() => {
                    triggerButtonHaptic()
                    void audioEngine.togglePlay()
                  }}
                  onNext={() => handleNext(true)}
                  onPrev={() => handlePrev(true)}
                  onSeek={(sec) => audioEngine.seek(sec)}
                  onToggleShuffle={() => {
                    triggerButtonHaptic()
                    setShuffle((s) => !s)
                  }}
                  onToggleLoop={() => {
                    triggerButtonHaptic()
                    setLoop((l) => !l)
                  }}
                  onOpenInfo={(track) => {
                    triggerButtonHaptic()
                    setInfoModalTrack(track)
                  }}
                  onImportFiles={triggerFilePicker}
                  onLoadDemoTracks={() => void handleLoadDemoTracks()}
                />
              ) : settings.interfaceMode === 'nebula-orb' ? (
                <NebulaOrbPlayer
                  tracks={tracks}
                  activeIndex={activeIndex}
                  isPlaying={audioSnap.isPlaying}
                  duration={audioSnap.duration}
                  shuffle={shuffle}
                  loop={loop}
                  settings={settings}
                  isImporting={isImporting}
                  onSelectIndex={(idx) => selectTrackByIndex(idx, 'preserve')}
                  onTogglePlay={() => {
                    triggerButtonHaptic()
                    void audioEngine.togglePlay()
                  }}
                  onNext={() => handleNext(true)}
                  onPrev={() => handlePrev(true)}
                  onSeek={(sec) => audioEngine.seek(sec)}
                  onToggleShuffle={() => {
                    triggerButtonHaptic()
                    setShuffle((s) => !s)
                  }}
                  onToggleLoop={() => {
                    triggerButtonHaptic()
                    setLoop((l) => !l)
                  }}
                  onOpenInfo={(track) => {
                    triggerButtonHaptic()
                    setInfoModalTrack(track)
                  }}
                  onImportFiles={triggerFilePicker}
                  onLoadDemoTracks={() => void handleLoadDemoTracks()}
                />
              ) : settings.interfaceMode === 'turntable-pro' ? (
                <TurntableProPlayer
                  tracks={tracks}
                  activeIndex={activeIndex}
                  isPlaying={audioSnap.isPlaying}
                  duration={audioSnap.duration}
                  settings={settings}
                  isImporting={isImporting}
                  onSelectIndex={(idx) => selectTrackByIndex(idx, 'preserve')}
                  onTogglePlay={() => void audioEngine.togglePlay()}
                  onNext={() => handleNext(true)}
                  onPrev={() => handlePrev(true)}
                  onSeek={(sec) => audioEngine.seek(sec)}
                  onOpenInfo={(track) => setInfoModalTrack(track)}
                  onImportFiles={triggerFilePicker}
                  onLoadDemoTracks={() => void handleLoadDemoTracks()}
                />
              ) : (
                <PlayerCarousel
                  tracks={tracks}
                  activeIndex={activeIndex}
                  isPlaying={audioSnap.isPlaying}
                  duration={audioSnap.duration}
                  shuffle={shuffle}
                  loop={loop}
                  settings={settings}
                  isImporting={isImporting}
                  onSelectIndex={(idx) => selectTrackByIndex(idx, 'preserve')}
                  onTogglePlay={() => {
                    triggerButtonHaptic()
                    void audioEngine.togglePlay()
                  }}
                  onNext={() => handleNext(true)}
                  onPrev={() => handlePrev(true)}
                  onSeek={(sec) => audioEngine.seek(sec)}
                  onToggleShuffle={() => {
                    triggerButtonHaptic()
                    setShuffle((s) => !s)
                  }}
                  onToggleLoop={() => {
                    triggerButtonHaptic()
                    setLoop((l) => !l)
                  }}
                  onOpenInfo={(track) => {
                    triggerButtonHaptic()
                    setInfoModalTrack(track)
                  }}
                  onImportFiles={triggerFilePicker}
                  onLoadDemoTracks={() => void handleLoadDemoTracks()}
                />
              )}
            </motion.div>
          )}

          {activeTab === 'files' && (
            <motion.div
              key="tab-files"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="h-full w-full"
            >
              <FilesLibraryView
                tracks={tracks}
                activeTrackId={activeTrack?.id ?? null}
                isPlaying={audioSnap.isPlaying}
                showMiniWaveform={settings.showMiniWaveform}
                isImporting={isImporting}
                importProgressText={importProgressText}
                onImportFiles={triggerFilePicker}
                onPlayTrack={(idx) => {
                  selectTrackByIndex(idx, true)
                  setActiveTab('player')
                }}
                onOpenInfo={(track) => setInfoModalTrack(track)}
                onDeleteTrack={(track) => void handleDeleteTrack(track)}
              />
            </motion.div>
          )}

          {activeTab === 'timer' && (
            <motion.div
              key="tab-timer"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="h-full w-full"
            >
              <SleepTimerView
                sleepTimer={sleepTimer}
                selectedMinutes={selectedTimerMinutes}
                trackDuration={audioSnap.duration || activeTrack?.duration || 0}
                endChimeEnabled={sleepEndChime}
                onSelectMinutes={setSelectedTimerMinutes}
                onStartDuration={(mins) => {
                  audioEngine.restoreVolume()
                  setSleepTimer((prev) => ({
                    ...prev,
                    active: true,
                    paused: false,
                    mode: 'duration',
                    totalSeconds: mins * 60,
                    remainingSeconds: mins * 60,
                  }))
                }}
                onStartEndOfTrack={() => {
                  audioEngine.restoreVolume()
                  setSleepTimer((prev) => ({
                    ...prev,
                    active: true,
                    paused: false,
                    mode: 'end-of-track',
                  }))
                }}
                onTogglePause={() => {
                  audioEngine.restoreVolume()
                  setSleepTimer((prev) => ({
                    ...prev,
                    paused: !prev.paused,
                  }))
                }}
                onAddFiveMinutes={() => {
                  audioEngine.restoreVolume()
                  setSleepTimer((prev) => ({
                    ...prev,
                    totalSeconds: prev.totalSeconds + 300,
                    remainingSeconds: prev.remainingSeconds + 300,
                  }))
                }}
                onCancel={() => {
                  audioEngine.restoreVolume()
                  setSleepTimer((prev) => ({
                    ...prev,
                    active: false,
                    paused: false,
                    remainingSeconds: selectedTimerMinutes * 60,
                  }))
                }}
                onToggleFadeOut={() => {
                  setSleepTimer((prev) => {
                    const next = !prev.gentleFadeOut
                    if (!next) audioEngine.restoreVolume()
                    return { ...prev, gentleFadeOut: next }
                  })
                }}
                onChangeFadeOutSeconds={(secs) => {
                  try {
                    localStorage.setItem('glasswave.timerFadeSec.v1', String(secs))
                  } catch {
                    // Ignore storage error
                  }
                  setSleepTimer((prev) => ({ ...prev, fadeOutSeconds: secs }))
                }}
                onToggleEndChime={() => {
                  setSleepEndChime((prev) => {
                    const next = !prev
                    try {
                      localStorage.setItem('glasswave.timerChime.v1', next ? '1' : '0')
                    } catch {
                      // Ignore storage error
                    }
                    return next
                  })
                }}
              />
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key="tab-settings"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="h-full w-full"
            >
              <SettingsView
                settings={settings}
                onChange={handleUpdateSettings}
                onReset={handleResetSettings}
              />
            </motion.div>
          )}

          {activeTab === 'search' && (
            <motion.div
              key="tab-search"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="h-full w-full"
            >
              <SearchView
                tracks={tracks}
                activeTrackId={activeTrack?.id ?? null}
                isPlaying={audioSnap.isPlaying}
                showMiniWaveform={settings.showMiniWaveform}
                isImporting={isImporting}
                onPlayTrack={(idx) => {
                  selectTrackByIndex(idx, true)
                  setActiveTab('player')
                }}
                onOpenInfo={(track) => setInfoModalTrack(track)}
                onImportFiles={triggerFilePicker}
                onLoadDemoTracks={() => void handleLoadDemoTracks()}
              />
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Floating Bottom Liquid Glass Pill Navigation (Web / Browser only) */}
      {!isNativeApp && (
        <LiquidTabBar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          settings={settings}
          sleepTimer={sleepTimer}
        />
      )}

      {/* Music Information Modal Sheet */}
      <MusicInfoModal
        track={infoModalTrack}
        onClose={() => setInfoModalTrack(null)}
        onRename={handleRenameTrack}
        onDelete={handleDeleteTrack}
      />
    </main>
  )
}

export default App
