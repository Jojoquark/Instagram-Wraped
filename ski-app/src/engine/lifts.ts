import { dist } from './geo'
import type { Segment } from './types'

export interface LiftLine {
  name: string
  a: [number, number]
  b: [number, number]
}

/** Findet zur Liftfahrt die Anlage, deren Stationen am besten passen (höchstens 150 m daneben). */
export function nameLift(s: Segment, lines: LiftLine[]): string | undefined {
  let best: string | undefined
  let bestD = 150
  const gap = (p: [number, number], q: [number, number]) => dist(p[0], p[1], q[0], q[1])
  for (const l of lines) {
    const d = Math.min(
      Math.max(gap(s.start, l.a), gap(s.end, l.b)),
      Math.max(gap(s.start, l.b), gap(s.end, l.a)),
    )
    if (d < bestD) {
      bestD = d
      best = l.name
    }
  }
  return best
}
