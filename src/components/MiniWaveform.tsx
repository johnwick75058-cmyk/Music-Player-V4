import { motion } from 'framer-motion'

interface MiniWaveformProps {
  isPlaying: boolean
}

const BARS = [
  { heights: [0.32, 0.95, 0.45, 0.82, 0.32], duration: 0.95 },
  { heights: [0.55, 0.35, 1.0, 0.42, 0.72], duration: 0.78 },
  { heights: [0.4, 0.88, 0.38, 0.98, 0.45], duration: 1.08 },
  { heights: [0.65, 0.3, 0.84, 0.5, 0.65], duration: 0.86 },
]

export function MiniWaveform({ isPlaying }: MiniWaveformProps) {
  return (
    <div
      aria-label={isPlaying ? 'Audio playing' : 'Audio paused'}
      className="flex h-4 items-center gap-[2.5px] px-1.5"
    >
      {BARS.map((bar, index) => (
        <motion.span
          key={index}
          className="block w-[2.5px] rounded-full bg-white/90 shadow-[0_0_8px_rgba(255,255,255,0.45)]"
          style={{ height: 14, transformOrigin: '50% 50%' }}
          animate={
            isPlaying
              ? {
                  scaleY: bar.heights,
                  opacity: [0.68, 1, 0.72, 0.95, 0.7],
                }
              : {
                  scaleY: 0.24,
                  opacity: 0.45,
                }
          }
          transition={
            isPlaying
              ? {
                  duration: bar.duration,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: index * 0.08,
                }
              : {
                  duration: 0.25,
                  ease: 'easeOut',
                }
          }
        />
      ))}
    </div>
  )
}
