import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Disc3, Pencil, Trash2, X } from 'lucide-react'
import type { TrackRecord } from '../types/music.ts'
import {
  formatChannels,
  formatDateShort,
  formatFileSizeMb,
  formatSampleRate,
  formatTime,
} from '../utils/format.ts'

interface MusicInfoModalProps {
  track: TrackRecord | null
  onClose: () => void
  onRename: (trackId: string, newTitle: string, newArtist: string) => Promise<void>
  onDelete: (track: TrackRecord) => Promise<void>
}

export function MusicInfoModal({ track, onClose, onRename, onDelete }: MusicInfoModalProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [titleInput, setTitleInput] = useState('')
  const [artistInput, setArtistInput] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (track) {
      setTitleInput(track.title)
      setArtistInput(track.artist)
      setIsEditing(false)
      setIsSaving(false)
    }
  }, [track])

  const handleSaveRename = async () => {
    if (!track) return
    const nextTitle = titleInput.trim() || track.title
    const nextArtist = artistInput.trim() || track.artist
    setIsSaving(true)
    try {
      await onRename(track.id, nextTitle, nextArtist)
      setIsEditing(false)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <AnimatePresence>
      {track && (
        <motion.div
          key="music-info-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3.5 backdrop-blur-sm sm:items-center"
          style={{
            paddingBottom: 'max(16px, env(safe-area-inset-bottom))',
            paddingTop: 'max(16px, env(safe-area-inset-top))',
          }}
        >
          <motion.div
            key={track.id}
            data-testid="music-info-modal"
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass relative max-h-[86dvh] w-full max-w-[400px] overflow-y-auto no-scrollbar rounded-[28px] p-5"
          >
            <div className="relative z-10">
              {/* Top Bar */}
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-widest text-white/65">
                  Music Information
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close music information"
                  className="liquid-glass-interactive flex h-8 w-8 items-center justify-center rounded-full text-white/85"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Cover + Title + Artist */}
              <div className="flex items-center gap-3.5">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[18px] border border-white/25 shadow-lg">
                  {track.coverDataUrl ? (
                    <img
                      src={track.coverDataUrl}
                      alt={track.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-white/10">
                      <Disc3 className="h-8 w-8 text-white/75" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div className="flex flex-col gap-1.5">
                      <input
                        type="text"
                        value={titleInput}
                        onChange={(e) => setTitleInput(e.target.value)}
                        placeholder="Song title"
                        className="w-full rounded-xl border border-white/25 bg-black/25 px-2.5 py-1.5 text-sm font-semibold text-white focus:border-white/55 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={artistInput}
                        onChange={(e) => setArtistInput(e.target.value)}
                        placeholder="Artist"
                        className="w-full rounded-xl border border-white/20 bg-black/25 px-2.5 py-1 text-xs text-white/85 focus:border-white/55 focus:outline-none"
                      />
                    </div>
                  ) : (
                    <>
                      <h2 className="truncate text-base font-bold text-white">{track.title}</h2>
                      <p className="mt-0.5 truncate text-xs font-medium text-white/75">
                        {track.artist}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-white/55">{track.album}</p>
                    </>
                  )}
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="mt-4 divide-y divide-white/10 rounded-[20px] border border-white/15 bg-black/20 px-3.5 py-1 text-xs">
                <InfoRow label="File Name" value={track.fileName} />
                <InfoRow label="Format / Codec" value={track.formatLabel} />
                <InfoRow label="File Size" value={formatFileSizeMb(track.fileSize)} />
                <InfoRow
                  label="Exact Duration"
                  value={`${formatTime(track.duration)} (${track.duration.toFixed(2)}s)`}
                />
                <InfoRow
                  label="Sample Rate"
                  value={formatSampleRate(track.sampleRate)}
                />
                <InfoRow
                  label="Channels"
                  value={formatChannels(track.channels)}
                />
                <InfoRow
                  label="Estimated Bitrate"
                  value={
                    track.estimatedBitrateKbps ? `${track.estimatedBitrateKbps} kbps` : 'Unknown'
                  }
                />
                <InfoRow label="Date Imported" value={formatDateShort(track.dateImported)} />
              </div>

              {/* Action Footer: Rename + Delete */}
              <div className="mt-4 flex items-center gap-2.5">
                {isEditing ? (
                  <>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      disabled={isSaving}
                      onClick={() => void handleSaveRename()}
                      className="liquid-glass-interactive flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold text-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{isSaving ? 'Saving...' : 'Save Name'}</span>
                    </motion.button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false)
                        setTitleInput(track.title)
                        setArtistInput(track.artist)
                      }}
                      className="liquid-glass-dark-capsule rounded-full px-4 py-2.5 text-xs font-medium text-white/80"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setIsEditing(true)}
                      className="liquid-glass-interactive flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Rename</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => void onDelete(track)}
                      className="flex items-center justify-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/20 px-4 py-2.5 text-xs font-semibold text-rose-100 backdrop-blur-md transition-colors hover:bg-rose-500/35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </motion.button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="shrink-0 text-white/55">{label}</span>
      <span className="truncate text-right font-medium text-white/92 tabular-nums">{value}</span>
    </div>
  )
}
