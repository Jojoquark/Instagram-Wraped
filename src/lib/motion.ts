import { useEffect, useState } from 'react'

export const EASE = [0.16, 1, 0.3, 1] as const

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const fn = () => setReduced(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  return reduced
}

export const fmt = (n: number) => Math.round(n).toLocaleString('de-DE')
export const pct = (x: number) => `${Math.round(x * 100)} %`
