import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Disc3, Info, Plus, Search, Trash2, X } from 'lucide-react'
import type { TrackRecord } from '../types/music.ts'
import { formatFileSizeMb, formatTime, hexToRgbTriplet } from '../utils/format.ts'
import { MiniWaveform } from './MiniWaveform.tsx'

interface FilesLibraryViewProps {
  tracks: TrackRecord[]
  activeTrackId: string | null
  isPlaying: boolean
  showMiniWaveform: boolean
  isImporting: boolean
  importProgressText: string | null
  onImportFiles: () => void
  onPlayTrack: (index: number) => void
  onOpenInfo: (track: TrackRecord) => void
  onDeleteTrack: (track: TrackRecord) => void
}

export function FilesLibraryView({
  tracks,
  activeTrackId,
  isPlaying,
  showMiniWaveform,
  isImporting,
  importProgressText,
  onImportFiles,
  onPlayTrack,
  onOpenInfo,
  onDeleteTrack,
}: FilesLibraryViewProps) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return tracks.map((track, index) => ({ track, index }))
    return tracks
      .map((track, index) => ({ track, index }))
      .filter(
        ({ track }) =>
          track.title.toLowerCase().includes(q) ||
          track.artist.toLowerCase().includes(q) ||
          track.album.toLowerCase().includes(q) ||
          track.fileName.toLowerCase().includes(q),
      )
  }, [tracks, query])

  const totals = useMemo(() => {
    let duration = 0
    let bytes = 0
    for (const t of tracks) {
      duration += t.duration || 0
      bytes += t.fileSize || 0
    }
    return { duration, bytes }
  }, [tracks])

  return (
    <div
      className="no-scrollbar relative z-10 h-full w-full overflow-y-auto px-4"
      style={{
        paddingTop: 'max(18px, env(safe-area-inset-top))',
        paddingBottom: 'calc(var(--bottom-nav-clearance) + 12px)',
      }}
    >
      <div className="mx-auto flex w-full max-w-[440px] flex-col gap-3.5">
        {/* Header with Apple Liquid Glass "+" Import Circle matching Bottom Nav Orb */}
        <div className="flex items-center justify-between px-1">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight text-white">Offline Files</h1>
            <p className="text-xs text-white/62 tabular-nums">
              {isImporting
                ? importProgressText || 'Importing audio files...'
                : `${tracks.length} ${tracks.length === 1 ? 'track' : 'tracks'}${
                    tracks.length > 0
                      ? ` · ${formatTime(totals.duration)} · ${formatFileSizeMb(totals.bytes)}`
                      : ''
                  }`}
            </p>
          </div>

          <motion.button
            type="button"
            data-testid="import-files-btn"
            aria-label="Import songs from Files"
            disabled={isImporting}
            whileTap={{ scale: 0.91 }}
            onClick={onImportFiles}
            className="liquid-glass-nav-shell relative flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full focus:outline-none disabled:opacity-60"
          >
            <span
              aria-hidden="true"
              className="liquid-glass-active-lens pointer-events-none absolute inset-[3.5px] rounded-full opacity-55"
            />
            <Plus
              className={`relative z-10 h-[21px] w-[21px] text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.45)] transition-transform ${
                isImporting ? 'animate-spin' : ''
              }`}
              strokeWidth={2.2}
            />
          </motion.button>
        </div>

        {/* Search Input */}
        {tracks.length > 0 && (
          <div className="liquid-glass relative flex items-center gap-2 overflow-hidden rounded-full px-3.5 py-2.5">
            <Search className="relative z-10 h-4 w-4 shrink-0 text-white/60" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter library by song, artist, file..."
              className="relative z-10 w-full bg-transparent text-xs text-white placeholder:text-white/45 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="press-spring relative z-10 rounded-full p-0.5 text-white/65 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Premium Grouped Inset Library List */}
        {filtered.length === 0 ? (
          <div className="liquid-glass relative overflow-hidden rounded-[24px] px-4 py-8 text-center">
            <p className="relative z-10 text-xs text-white/65">
              {tracks.length === 0
                ? 'No local audio tracks yet. Tap the + button above to import songs from Files.'
                : 'No tracks match your filter.'}
            </p>
          </div>
        ) : (
          <div className="liquid-glass relative overflow-hidden rounded-[24px]">
            <div className="relative z-10 divide-y divide-white/[0.07]">
              <AnimatePresence initial={false}>
                {filtered.map(({ track, index }) => {
                  const isCurrent = track.id === activeTrackId
                  const accentRgb = hexToRgbTriplet(track.accentColor)
                  const formatBadge = track.formatLabel.split('·')[0].trim()

                  return (
                    <motion.div
                      key={track.id}
                      layout="position"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.18 }}
                      onClick={() => onPlayTrack(index)}
                      className="group relative flex cursor-pointer items-center gap-3.5 px-3.5 py-3 transition-colors active:bg-white/[0.06] hover:bg-white/[0.035]"
                      style={
                        isCurrent
                          ? {
                              background: `linear-gradient(90deg, rgba(${accentRgb}, 0.16) 0%, rgba(${accentRgb}, 0.04) 70%, transparent 100%)`,
                            }
                          : undefined
                      }
                    >
                      {/* Active accent edge indicator */}
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r-full"
                          style={{
                            backgroundColor: track.accentColor,
                            boxShadow: `0 0 10px rgba(${accentRgb}, 0.8)`,
                          }}
                        />
                      )}

                      {/* Crisp 52x52 Album Artwork Thumbnail */}
                      <div
                        className="relative h-[52px] w-[52px] shrink-0 overflow-hidden rounded-[13px] border border-white/15 bg-white/10"
                        style={{
                          boxShadow: isCurrent
                            ? `0 6px 18px rgba(${accentRgb}, 0.35)`
                            : '0 4px 12px rgba(0, 0, 0, 0.32)',
                        }}
                      >
                        {track.coverDataUrl ? (
                          <img
                            src={track.coverDataUrl}
                            alt={track.title}
                            draggable={false}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-white/10">
                            <Disc3 className="h-5 w-5 text-white/70" />
                          </div>
                        )}
                        {isCurrent && showMiniWaveform && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                            <MiniWaveform isPlaying={isPlaying} />
                          </div>
                        )}
                      </div>

                      {/* Clean 2-Line Apple Editorial Metadata */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p
                            className={`truncate text-[14.5px] font-semibold tracking-tight ${
                              isCurrent ? 'text-white' : 'text-white/95'
                            }`}
                          >
                            {track.title}
                          </p>
                          <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.06] px-1.5 py-[1px] text-[9px] font-semibold uppercase tracking-wider text-white/60">
                            {formatBadge}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[12px] font-medium text-white/65">
                          {track.artist}
                          <span className="mx-1 text-white/35">·</span>
                          <span className="text-white/48">{track.album}</span>
                        </p>
                      </div>

                      {/* Right Accessory Cluster: Duration + Info + Delete */}
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="mr-0.5 text-[11.5px] font-medium text-white/50 tabular-nums">
                          {formatTime(track.duration)}
                        </span>

                        <button
                          type="button"
                          data-testid={`track-info-btn-${index}`}
                          aria-label={`Track info for ${track.title}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            onOpenInfo(track)
                          }}
                          className="press-spring flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/75 hover:bg-white/14 hover:text-white"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          data-testid={`track-delete-btn-${index}`}
                          aria-label={`Delete ${track.title}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            onDeleteTrack(track)
                          }}
                          className="press-spring flex h-8 w-8 items-center justify-center rounded-full text-white/42 hover:bg-rose-500/20 hover:text-rose-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
