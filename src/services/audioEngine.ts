import type { TrackRecord } from '../types/music.ts'

export interface AudioSnapshot {
  trackId: string | null
  isPlaying: boolean
  currentTime: number
  duration: number
  isBuffering: boolean
}

export interface AudioProgressSnapshot {
  currentTime: number
  duration: number
  isPlaying: boolean
}

interface EngineHandlers {
  onNext?: () => void
  onPrev?: () => void
  onEnded?: () => void
}

class SingleAudioEngine {
  private readonly audio: HTMLAudioElement
  private activeObjectUrl: string | null = null
  private currentTrackId: string | null = null
  private currentTrack: TrackRecord | null = null
  private loadToken = 0
  private wantPlay = false
  private awaitingSwapPlayToken: number | null = null
  private baseVolume = 1
  private fadeMultiplier = 1
  private stateListeners = new Set<(snap: AudioSnapshot) => void>()
  private progressListeners = new Set<(progress: AudioProgressSnapshot) => void>()
  private handlers: EngineHandlers = {}
  private isBuffering = false

  constructor() {
    this.audio = new Audio()
    this.audio.preload = 'auto'
    ;(this.audio as unknown as { playsInline?: boolean }).playsInline = true
    this.audio.volume = 1

    this.audio.addEventListener('play', () => {
      this.awaitingSwapPlayToken = null
      this.wantPlay = true
      this.syncMediaPlaybackState('playing')
      this.emitState()
      this.emitProgress()
    })
    this.audio.addEventListener('pause', () => {
      if (this.awaitingSwapPlayToken !== this.loadToken) {
        this.wantPlay = false
      }
      this.syncMediaPlaybackState('paused')
      this.emitState()
      this.emitProgress()
    })
    this.audio.addEventListener('timeupdate', () => {
      this.syncMediaPosition()
      // Only notify isolated progress subscribers so App & carousel never re-render on ticks
      this.emitProgress()
    })
    this.audio.addEventListener('loadedmetadata', () => {
      this.syncMediaPosition()
      this.emitState()
      this.emitProgress()
    })
    this.audio.addEventListener('durationchange', () => {
      this.syncMediaPosition()
      this.emitState()
      this.emitProgress()
    })
    this.audio.addEventListener('waiting', () => {
      this.isBuffering = true
      this.emitState()
    })
    this.audio.addEventListener('canplay', () => {
      this.isBuffering = false
      this.emitState()
    })
    this.audio.addEventListener('ended', () => {
      this.awaitingSwapPlayToken = null
      this.wantPlay = false
      this.isBuffering = false
      this.emitState()
      this.emitProgress()
      this.handlers.onEnded?.()
    })

    this.registerMediaSessionHandlers()
  }

  setHandlers(handlers: EngineHandlers): void {
    this.handlers = handlers
  }

  subscribe(listener: (snap: AudioSnapshot) => void): () => void {
    this.stateListeners.add(listener)
    listener(this.getSnapshot())
    return () => {
      this.stateListeners.delete(listener)
    }
  }

  subscribeProgress(listener: (progress: AudioProgressSnapshot) => void): () => void {
    this.progressListeners.add(listener)
    listener(this.getProgressSnapshot())
    return () => {
      this.progressListeners.delete(listener)
    }
  }

  getProgressSnapshot(): AudioProgressSnapshot {
    const rawDuration = this.audio.duration
    const duration =
      Number.isFinite(rawDuration) && rawDuration > 0
        ? rawDuration
        : (this.currentTrack?.duration ?? 0)
    return {
      currentTime: Number.isFinite(this.audio.currentTime) ? this.audio.currentTime : 0,
      duration,
      isPlaying: !this.audio.paused && !this.audio.ended,
    }
  }

  getSnapshot(): AudioSnapshot {
    const prog = this.getProgressSnapshot()
    return {
      trackId: this.currentTrackId,
      isPlaying: prog.isPlaying,
      currentTime: prog.currentTime,
      duration: prog.duration,
      isBuffering: this.isBuffering,
    }
  }

  setLoop(loop: boolean): void {
    this.audio.loop = loop
  }

  setFadeMultiplier(multiplier: number): void {
    this.fadeMultiplier = Math.max(0, Math.min(1, multiplier))
    this.applyVolume()
  }

  restoreVolume(): void {
    this.fadeMultiplier = 1
    this.applyVolume()
  }

  getMuted(): boolean {
    return this.baseVolume <= 0.001
  }

  toggleMute(): boolean {
    this.baseVolume = this.getMuted() ? 1 : 0
    this.applyVolume()
    return this.getMuted()
  }

  private applyVolume(): void {
    const target = Math.max(0, Math.min(1, this.baseVolume * this.fadeMultiplier))
    this.audio.volume = target
  }

  async loadTrack(track: TrackRecord | null, autoplay: boolean | 'preserve'): Promise<void> {
    const token = ++this.loadToken

    if (!track) {
      this.awaitingSwapPlayToken = null
      this.wantPlay = false
      this.audio.pause()
      this.currentTrackId = null
      this.currentTrack = null
      this.isBuffering = false
      this.audio.removeAttribute('src')
      this.audio.load()
      if (this.activeObjectUrl) {
        URL.revokeObjectURL(this.activeObjectUrl)
        this.activeObjectUrl = null
      }
      this.clearMediaSession()
      this.emitState()
      this.emitProgress()
      return
    }

    const shouldPlay = autoplay === 'preserve' ? this.wantPlay : autoplay
    this.wantPlay = shouldPlay

    if (this.currentTrackId === track.id && this.activeObjectUrl) {
      this.currentTrack = track
      this.updateMediaMetadata(track)
      if (shouldPlay && this.audio.paused) {
        this.awaitingSwapPlayToken = token
        await this.safePlay(token)
      }
      this.emitState()
      this.emitProgress()
      return
    }

    // Strictly stop any active playback before loading next source
    this.awaitingSwapPlayToken = shouldPlay ? token : null
    this.audio.pause()
    this.isBuffering = false

    const prevUrl = this.activeObjectUrl
    const nextUrl = URL.createObjectURL(track.audioBlob)
    this.activeObjectUrl = nextUrl
    this.currentTrackId = track.id
    this.currentTrack = track

    this.audio.src = nextUrl
    this.audio.currentTime = 0
    this.audio.load()

    if (prevUrl) {
      URL.revokeObjectURL(prevUrl)
    }

    this.updateMediaMetadata(track)
    this.emitState()
    this.emitProgress()

    if (shouldPlay) {
      this.restoreVolume()
      await this.safePlay(token)
    }
  }

  updateTrackMetadataOnly(track: TrackRecord): void {
    if (this.currentTrackId !== track.id) return
    this.currentTrack = track
    this.updateMediaMetadata(track)
  }

  async play(): Promise<void> {
    if (!this.currentTrackId || !this.activeObjectUrl) return
    this.restoreVolume()
    const token = this.loadToken
    this.wantPlay = true
    this.awaitingSwapPlayToken = token
    await this.safePlay(token)
  }

  pause(): void {
    this.awaitingSwapPlayToken = null
    this.wantPlay = false
    this.audio.pause()
    this.emitState()
    this.emitProgress()
  }

  async togglePlay(): Promise<void> {
    if (!this.currentTrackId) return
    if (this.audio.paused || this.audio.ended) {
      await this.play()
    } else {
      this.pause()
    }
  }

  seek(seconds: number): void {
    const snap = this.getProgressSnapshot()
    const maxDur = snap.duration > 0 ? snap.duration : 0
    const clamped = Math.max(0, Math.min(maxDur, seconds))
    try {
      this.audio.currentTime = clamped
    } catch {
      // Ignore seek before metadata ready
    }
    this.syncMediaPosition()
    this.emitProgress()
  }

  private async safePlay(expectedToken: number): Promise<void> {
    if (expectedToken !== this.loadToken) return
    try {
      await this.audio.play()
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      if (expectedToken === this.loadToken) {
        this.awaitingSwapPlayToken = null
        this.wantPlay = false
      }
    }
    if (expectedToken !== this.loadToken) {
      this.audio.pause()
    } else if (this.audio.paused) {
      this.awaitingSwapPlayToken = null
    }
    this.emitState()
    this.emitProgress()
  }

  private emitState(): void {
    const snapshot = this.getSnapshot()
    for (const listener of this.stateListeners) {
      listener(snapshot)
    }
  }

  private emitProgress(): void {
    const progress = this.getProgressSnapshot()
    for (const listener of this.progressListeners) {
      listener(progress)
    }
  }

  private updateMediaMetadata(track: TrackRecord): void {
    if (!('mediaSession' in navigator)) return
    try {
      const artwork: MediaImage[] = track.coverDataUrl
        ? [
            {
              src: track.coverDataUrl,
              sizes: '512x512',
              type: 'image/jpeg',
            },
          ]
        : []
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album,
        artwork,
      })
    } catch {
      // Ignore MediaMetadata errors on unsupported browsers
    }
  }

  private clearMediaSession(): void {
    if (!('mediaSession' in navigator)) return
    try {
      navigator.mediaSession.metadata = null
      navigator.mediaSession.playbackState = 'none'
    } catch {
      // Ignore
    }
  }

  private syncMediaPlaybackState(state: MediaSessionPlaybackState): void {
    if (!('mediaSession' in navigator)) return
    try {
      navigator.mediaSession.playbackState = state
    } catch {
      // Ignore
    }
  }

  private syncMediaPosition(): void {
    if (!('mediaSession' in navigator) || !('setPositionState' in navigator.mediaSession)) {
      return
    }
    const snap = this.getProgressSnapshot()
    if (!Number.isFinite(snap.duration) || snap.duration <= 0) return
    const pos = Math.max(0, Math.min(snap.duration, snap.currentTime))
    try {
      navigator.mediaSession.setPositionState({
        duration: snap.duration,
        playbackRate: this.audio.playbackRate || 1,
        position: pos,
      })
    } catch {
      // Ignore invalid position state errors
    }
  }

  private registerMediaSessionHandlers(): void {
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    const safeHandle = (action: MediaSessionAction, fn: MediaSessionActionHandler) => {
      try {
        ms.setActionHandler(action, fn)
      } catch {
        // Action not supported
      }
    }

    safeHandle('play', () => {
      void this.play()
    })
    safeHandle('pause', () => {
      this.pause()
    })
    safeHandle('previoustrack', () => {
      this.handlers.onPrev?.()
    })
    safeHandle('nexttrack', () => {
      this.handlers.onNext?.()
    })
    safeHandle('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        this.seek(details.seekTime)
      }
    })
    safeHandle('seekbackward', (details) => {
      const offset = details.seekOffset ?? 10
      this.seek(this.getProgressSnapshot().currentTime - offset)
    })
    safeHandle('seekforward', (details) => {
      const offset = details.seekOffset ?? 10
      this.seek(this.getProgressSnapshot().currentTime + offset)
    })
  }
}

export const audioEngine = new SingleAudioEngine()
