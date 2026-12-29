import type { LiftLine } from './lifts'
import type { PassEntry } from './skiline'
import type { MotionChunk, Point } from './types'

/** Erfundenes Skigebiet für Demo und Tests. */
interface Way {
  name: string
  from: [number, number, number]
  to: [number, number, number]
}
const LAT = 47.2
const LON = 12.3
const M_LAT = 1 / 111_195
const M_LON = M_LAT / Math.cos((LAT * Math.PI) / 180)

/** x/y in Metern, Höhe in m */
export const LIFTS: Way[] = [
  { name: 'Talbahn', from: [0, 0, 980], to: [600, 2100, 1640] },
  { name: 'Sonnenlift', from: [900, 1500, 1420], to: [1900, 2700, 1890] },
  { name: 'Gipfelbahn', from: [700, 2200, 1620], to: [1100, 4000, 2210] },
]

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let x = Math.imul(a ^ (a >>> 15), 1 | a)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

export interface SimOptions {
  seed?: number
  rounds?: number
  /** Können von 0 bis 1 */
  skill?: number
  /** Links schwächer als rechts, 0 = gleich */
  bias?: number
  noise?: number
  /** Stürze pro Abfahrt, Mittelwert */
  falls?: number
}

export interface SimDay {
  points: Point[]
  motion: MotionChunk[]
  pass: PassEntry[]
  truth: { runs: number; lifts: number; turns: number; topSpeed: number; falls: number }
}

export const liftLines = (): LiftLine[] =>
  LIFTS.map((l) => ({
    name: l.name,
    a: [LAT + l.from[1] * M_LAT, LON + l.from[0] * M_LON],
    b: [LAT + l.to[1] * M_LAT, LON + l.to[0] * M_LON],
  }))

export function simulateDay(start: number, o: SimOptions = {}): SimDay {
  const { seed = 1, rounds = 9, skill = 0.7, bias = 0.08, noise = 1, falls = 0 } = o
  const r = rng(seed)
  const gauss = () => (r() + r() + r() + r() - 2) * 1.7
  const points: Point[] = []
  const motion: MotionChunk[] = []
  const pass: PassEntry[] = []
  const truth = { runs: 0, lifts: 0, turns: 0, topSpeed: 0, falls: 0 }
  let t = start
  let pos: [number, number, number] = [...LIFTS[0].from]
  let drift = 0
  let up: [number, number, number] = [0.1, 0.99, 0.1]

  const second = (speed: number, yaw: number[], g: number[]) => {
    drift = drift * 0.98 + gauss() * 0.25 * noise
    points.push({
      t,
      lat: LAT + (pos[1] + gauss() * 0.8 * noise) * M_LAT,
      lon: LON + (pos[0] + gauss() * 0.8 * noise) * M_LON,
      alt: pos[2] + drift + gauss() * 1.2 * noise,
      speed: Math.max(0, speed + gauss() * 0.15 * noise),
      acc: 5 + r() * 5,
    })
    motion.push({ t0: t, yaw, g, up })
    t += 1000
  }
  const still = (sec: number) => {
    for (let i = 0; i < sec; i++) {
      second(0, Array.from({ length: 10 }, () => gauss() * 0.03), Array.from({ length: 10 }, () => 1 + gauss() * 0.02))
    }
  }

  const ride = (l: Way) => {
    pass.push({ t, lift: l.name, vert: l.to[2] - l.from[2] })
    still(40 + Math.floor(r() * 200))
    const len = Math.hypot(l.to[0] - l.from[0], l.to[1] - l.from[1])
    const n = Math.ceil(len / 5)
    for (let i = 1; i <= n; i++) {
      const f = i / n
      pos = [0, 1, 2].map((k) => l.from[k] + (l.to[k] - l.from[k]) * f) as typeof pos
      second(len / n, Array.from({ length: 10 }, () => gauss() * 0.03), Array.from({ length: 10 }, () => 1 + gauss() * 0.03))
    }
    truth.lifts++
  }

  const ski = (to: [number, number, number]) => {
    const from = [...pos] as typeof pos
    const direct = Math.hypot(to[0] - from[0], to[1] - from[1])
    const axis = Math.atan2(to[1] - from[1], to[0] - from[0])
    const cruise = 6 + skill * 4 + r() * 3
    const swing = 0.75
    const bend = (r() - 0.5) * 500
    let along = 0
    let side = 0
    let v = 0
    let phase = 0
    let half = 2.2
    let dir = 1
    let theta = -swing
    let stop = r() < 0.4 ? direct * (0.3 + r() * 0.4) : Infinity
    const crash = r() < falls ? direct * (0.25 + r() * 0.5) : Infinity
    let crashed = false
    while (along < direct) {
      if (!crashed && along > crash && v > 5) {
        crashed = true
        truth.falls++
        const ten = (f: () => number) => Array.from({ length: 10 }, f)
        second(v * 0.6, ten(() => 3 + r() * 3), [2.1, 4.6 + r(), 3.4, 1.8, 2.9, 1.2, 1.5, 1.1, 0.9, 1])
        up = [0.9, 0.2, 0.39]
        second(v * 0.2, ten(() => gauss() * 0.8), ten(() => 1 + gauss() * 0.3))
        still(9 + Math.floor(r() * 12))
        up = [0.1, 0.99, 0.1]
        still(6)
        v = 0
      }
      if (along > stop) {
        still(30 + Math.floor(r() * 60))
        stop = Infinity
        v = 0
      }
      const yaw: number[] = []
      const g: number[] = []
      for (let k = 0; k < 10; k++) {
        const target = cruise * (1 + 0.45 * Math.sin((along / direct) * Math.PI * 3 + seed))
        v += (target - v) * 0.03
        if (phase >= 1) {
          phase = 0
          dir = -dir
          half = (2 + (1 - skill) * 0.8) * (1 + gauss() * 0.35 * (1 - skill))
          if (dir > 0) half *= 1 + bias
          half = Math.max(0.9, half)
          truth.turns++
        }
        // Drehrate als Sinusbogen, Fläche = Schwungwinkel
        const amp = swing * 2
        const w = ((dir * amp * Math.PI) / (2 * half)) * Math.sin(Math.PI * phase)
        phase += 0.1 / half
        theta += w * 0.1
        theta *= 0.995
        const h = theta
        along += v * Math.cos(h * 0.7) * 0.1
        side += v * Math.sin(h * 0.7) * 0.1
        yaw.push(w + gauss() * 0.12)
        g.push(Math.sqrt(1 + ((v * w) / 9.81) ** 2) + gauss() * 0.08)
      }
      const f = Math.min(1, along / direct)
      const s = side * (1 - f) + bend * Math.sin(Math.PI * f)
      pos = [
        from[0] + Math.cos(axis) * direct * f - Math.sin(axis) * s,
        from[1] + Math.sin(axis) * direct * f + Math.cos(axis) * s,
        from[2] + (to[2] - from[2]) * (f - Math.sin(2 * Math.PI * f) * 0.05),
      ]
      if (r() < 0.003 * skill) g.splice(3, 4, 0.1, 0.12, 0.1, 0.15)
      truth.topSpeed = Math.max(truth.topSpeed, v)
      second(v, yaw, g)
    }
    truth.runs++
  }

  still(60)
  ride(LIFTS[0])
  for (let i = 0; i < rounds; i++) {
    const next = i ? LIFTS[1 + Math.floor(r() * 2)] : LIFTS[1]
    ski(next.from)
    if (i === Math.floor(rounds / 2)) still(35 * 60)
    ride(next)
  }
  ski(LIFTS[0].from)
  still(60)
  return { points, motion, pass, truth }
}
