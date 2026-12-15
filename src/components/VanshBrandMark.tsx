import type { CSSProperties } from 'react'
import type { InterfaceMode } from '../types/music.ts'

interface VanshBrandMarkProps {
  theme: InterfaceMode
  className?: string
}

const FONT_STYLES: Record<InterfaceMode, { style: CSSProperties; className: string }> = {
  standard: {
    style: {
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif',
    },
    className: 'text-[18px] font-semibold tracking-tight text-white/92',
  },
  'super-glass': {
    style: {
      fontFamily: '"SF Pro Rounded", "Avenir Next", "Nunito", system-ui, sans-serif',
    },
    className:
      'text-[15px] font-light uppercase tracking-[0.26em] text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.45)]',
  },
  'full-bleed': {
    style: {
      fontFamily: '"Snell Roundhand", "Brush Script MT", "Segoe Script", Georgia, cursive',
    },
    className:
      'text-[22px] font-semibold tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]',
  },
  'coverflow-deck': {
    style: {
      fontFamily: '"SF Pro Rounded", "Helvetica Neue", -apple-system, sans-serif',
    },
    className:
      'text-[17px] font-bold tracking-[0.04em] text-white/95 drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]',
  },
  'nebula-orb': {
    style: {
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif',
    },
    className:
      'text-[18px] font-bold tracking-[-0.03em] text-white/95 drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]',
  },
  'turntable-pro': {
    style: {
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif',
    },
    className:
      'text-[16px] font-semibold uppercase tracking-[0.22em] text-white/82 drop-shadow-[0_1px_6px_rgba(0,0,0,0.55)]',
  },
  'rotary-text': {
    style: {
      fontFamily: '"New York", "Playfair Display", Georgia, "Times New Roman", serif',
    },
    className: 'text-[19px] italic font-medium tracking-normal text-white/95',
  },
  performance: {
    style: {
      fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    },
    className: 'text-[14px] font-semibold uppercase tracking-[0.18em] text-white/85',
  },
  vinyl: {
    style: {
      fontFamily: 'Georgia, "Palatino Linotype", "Book Antiqua", serif',
    },
    className: 'text-[19px] font-bold tracking-[0.04em] text-amber-100/95',
  },
  noir: {
    style: {
      fontFamily: '"Impact", "Arial Narrow", "Helvetica Neue", sans-serif',
    },
    className: 'text-[18px] font-extrabold uppercase tracking-[0.2em] text-white',
  },
}

export function VanshBrandMark({ theme, className = '' }: VanshBrandMarkProps) {
  const spec = FONT_STYLES[theme] ?? FONT_STYLES.standard

  return (
    <span
      data-testid="vansh-brand-mark"
      style={spec.style}
      className={`pointer-events-none select-none leading-none transition-all duration-300 ${spec.className} ${className}`}
    >
      Vansh
    </span>
  )
}
