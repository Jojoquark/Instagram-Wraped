import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { EASE } from '../lib/motion'

/** Scroll-triggered entrance used on the landing and summary pages. */
export function Reveal({ children, delay = 0, y = 28, className = '', as = 'div' }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'section' | 'li' | 'p' | 'h2' }) {
  const M = motion[as]
  return (
    <M
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-8% 0px' }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </M>
  )
}

/** Splits a headline into lines that slide up from a mask. */
export function LineReveal({ lines, className = '', delay = 0, stagger = 0.08 }: { lines: ReactNode[]; className?: string; delay?: number; stagger?: number }) {
  return (
    <span className={className}>
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.06em]">
          <motion.span
            className="block"
            initial={{ y: '105%' }}
            whileInView={{ y: '0%' }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, delay: delay + i * stagger, ease: EASE }}
          >
            {l}
          </motion.span>
        </span>
      ))}
    </span>
  )
}
