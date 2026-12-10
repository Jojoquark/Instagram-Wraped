import { motion } from 'motion/react'
import type { CSSProperties, ReactNode } from 'react'
import { EASE } from '../lib/motion'
import { useStatic } from './staticContext'

/** Entrance animation for slide content; renders final state when exporting. */
export function Rise({ children, d = 0, y = 30, x = 0, scale = 1, className = '', style }: { children?: ReactNode; d?: number; y?: number; x?: number; scale?: number; className?: string; style?: CSSProperties }) {
  const s = useStatic()
  if (s) return <div className={className} style={style}>{children}</div>
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y, x, scale }}
      animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      transition={{ duration: 0.95, delay: d, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

/** Masked line reveal for big slide headlines. */
export function Lines({ lines, d = 0, stagger = 0.09, className = '' }: { lines: ReactNode[]; d?: number; stagger?: number; className?: string }) {
  const s = useStatic()
  return (
    <div className={className}>
      {lines.map((l, i) => (
        <div key={i} className="overflow-hidden pb-[0.08em] -mb-[0.08em]">
          {s ? (
            <div>{l}</div>
          ) : (
            <motion.div initial={{ y: '110%' }} animate={{ y: '0%' }} transition={{ duration: 1.05, delay: d + i * stagger, ease: EASE }}>
              {l}
            </motion.div>
          )}
        </div>
      ))}
    </div>
  )
}

/** Bar that grows to its value. */
export function Grow({ pct, d = 0, className = '', style, vertical = false }: { pct: number; d?: number; className?: string; style?: CSSProperties; vertical?: boolean }) {
  const s = useStatic()
  const size = `${Math.max(0, Math.min(1, pct)) * 100}%`
  const target = vertical ? { height: size } : { width: size }
  if (s) return <div className={className} style={{ ...style, ...target }} />
  return (
    <motion.div
      className={className}
      style={style}
      initial={vertical ? { height: 0 } : { width: 0 }}
      animate={target}
      transition={{ duration: 1.3, delay: d, ease: EASE }}
    />
  )
}

export function SlideBody({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`absolute inset-0 flex flex-col px-[7.5cqw] pt-[13cqh] pb-[8cqh] ${className}`}>{children}</div>
}

export function Kicker({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`font-grotesk text-[3.1cqw] font-medium uppercase tracking-[0.16em] ${className}`}>{children}</div>
}

export function Serif({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`font-serif italic tracking-[-0.01em] ${className}`}>{children}</span>
}

/** Small source note printed on every slide so screenshots stay honest. */
export function Footnote({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`font-grotesk text-[2.4cqw] leading-snug opacity-60 ${className}`}>{children}</div>
}

/** Generated cover art for artists without a licensed image: deterministic gradient + monogram. */
export function GeneratedCover({ name, className = '', style }: { name: string; className?: string; style?: CSSProperties }) {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const hues = [h % 360, (h >> 8) % 360]
  const initials = name.replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase()
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        ...style,
        background: `radial-gradient(120% 90% at 20% 15%, hsl(${hues[0]} 95% 62%), transparent 60%), radial-gradient(120% 120% at 90% 100%, hsl(${hues[1]} 90% 45%), hsl(${(hues[1] + 40) % 360} 60% 12%))`,
      }}
      aria-hidden
    >
      <div className="absolute inset-0 grid place-items-center font-display font-black tracking-[-0.06em] text-white/90 mix-blend-overlay" style={{ fontSize: '42cqw' }}>
        <span style={{ fontSize: '0.38em' }}>{initials}</span>
      </div>
      <div className="absolute inset-[8%] rounded-full border border-white/25" />
      <div className="absolute inset-[30%] rounded-full border border-white/20" />
    </div>
  )
}
