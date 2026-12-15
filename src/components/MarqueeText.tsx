import { useEffect, useRef, useState, type CSSProperties } from 'react'

interface MarqueeTextProps {
  text: string
  className?: string
}

export function MarqueeText({ text, className = '' }: MarqueeTextProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const [overflowPx, setOverflowPx] = useState(0)

  useEffect(() => {
    const measure = () => {
      const container = containerRef.current
      const span = textRef.current
      if (!container || !span) return
      const delta = span.scrollWidth - container.clientWidth
      setOverflowPx(delta > 4 ? delta + 8 : 0)
    }
    measure()
    const observer = new ResizeObserver(measure)
    if (containerRef.current) observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [text])

  const style: CSSProperties | undefined =
    overflowPx > 0
      ? ({
          '--marquee-shift': `-${overflowPx}px`,
          '--marquee-duration': `${Math.max(6, Math.min(16, 4 + overflowPx / 18))}s`,
        } as CSSProperties)
      : undefined

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden whitespace-nowrap ${className}`}
      style={
        overflowPx > 0
          ? {
              WebkitMaskImage:
                'linear-gradient(90deg, transparent 0%, #000 5%, #000 94%, transparent 100%)',
              maskImage:
                'linear-gradient(90deg, transparent 0%, #000 5%, #000 94%, transparent 100%)',
            }
          : undefined
      }
    >
      <span
        ref={textRef}
        className={`inline-block will-change-transform ${overflowPx > 0 ? 'animate-marquee' : ''}`}
        style={style}
      >
        {text}
      </span>
    </div>
  )
}
