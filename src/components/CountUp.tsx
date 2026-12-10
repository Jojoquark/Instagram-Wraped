import { animate, useInView } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useStatic } from '../story/staticContext'
import { usePrefersReducedMotion } from '../lib/motion'

interface Props {
  value: number
  duration?: number
  delay?: number
  decimals?: number
  suffix?: string
  className?: string
}

/** Animated number that counts up once it enters the viewport. */
export function CountUp({ value, duration = 1.6, delay = 0, decimals = 0, suffix = '', className }: Props) {
  const isStatic = useStatic()
  const reduced = usePrefersReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-5% 0px' })
  const [v, setV] = useState(isStatic || reduced ? value : 0)
  useEffect(() => {
    if (isStatic || reduced) { setV(value); return }
    if (!inView) return
    const c = animate(0, value, { duration, delay, ease: [0.16, 1, 0.3, 1], onUpdate: setV })
    return () => c.stop()
  }, [inView, value, duration, delay, isStatic, reduced])
  const text = v.toLocaleString('de-DE', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  return (
    <span ref={ref} className={`tabular ${className ?? ''}`} aria-label={`${value.toLocaleString('de-DE')}${suffix}`}>
      {text}{suffix}
    </span>
  )
}
