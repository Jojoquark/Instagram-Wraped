import type { Clean } from './clean'
import { bearing, clamp, dist, mean, quantile, smoothByTime, std, wrapPi } from './geo'
import { MOTION_DT, type MotionChunk, type Technique, type Turn } from './types'

const G = 9.80665
const MIN_TURNS = 6

interface YawSeries {
  t: number[]
  yaw: number[]
  source: 'sensor' | 'gps'
}

/** Bewegungsdaten eines Zeitraums als flache Reihe. */
export function sliceMotion(motion: MotionChunk[], t0: number, t1: number) {
  const t: number[] = []
  const yaw: number[] = []
  const g: number[] = []
  for (const c of motion) {
    if (c.t0 > t1 || c.t0 + c.yaw.length * MOTION_DT < t0) continue
    for (let i = 0; i < c.yaw.length; i++) {
      const ti = c.t0 + i * MOTION_DT
      if (ti < t0 || ti > t1) continue
      t.push(ti)
      yaw.push(c.yaw[i])
      g.push(c.g[i])
    }
  }
  return { t, yaw, g }
}

function yawSeries(pts: Clean[], motion: MotionChunk[]): YawSeries {
  const t0 = pts[0].t
  const t1 = pts[pts.length - 1].t
  const m = sliceMotion(motion, t0, t1)
  if (m.t.length * MOTION_DT > (t1 - t0) * 0.7) {
    return { t: m.t, yaw: smoothByTime(m.t, m.yaw, 250), source: 'sensor' }
  }

  // Nur GPS: Drehrate aus der Änderung des Kurses, auf 10 Hz interpoliert.
  const t: number[] = []
  const yaw: number[] = []
  const tc: number[] = []
  const rate: number[] = []
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]]
    const moving = dist(a.lat, a.lon, b.lat, b.lon) > 1.5 && dist(b.lat, b.lon, c.lat, c.lon) > 1.5
    const d = moving ? wrapPi(bearing(b.lat, b.lon, c.lat, c.lon) - bearing(a.lat, a.lon, b.lat, b.lon)) : 0
    tc.push(b.t)
    rate.push(-d / ((c.t - a.t) / 2000))
  }
  for (let i = 0; i + 1 < tc.length; i++) {
    for (let x = tc[i]; x < tc[i + 1]; x += MOTION_DT) {
      t.push(x)
      yaw.push(rate[i] + ((rate[i + 1] - rate[i]) * (x - tc[i])) / (tc[i + 1] - tc[i]))
    }
  }
  return { t, yaw, source: 'gps' }
}

/** Ein Schwung = zusammenhängende Drehung in eine Richtung. */
export function findTurns(pts: Clean[], series: YawSeries): Turn[] {
  const { t, yaw } = series
  const turns: Turn[] = []
  let k = 0
  let i = 0
  while (i < yaw.length) {
    const sign = Math.sign(yaw[i])
    let j = i
    let angle = 0
    let peak = 0
    while (j < yaw.length && Math.sign(yaw[j]) === sign && (j === i || t[j] - t[j - 1] < 500)) {
      angle += yaw[j] * (MOTION_DT / 1000)
      peak = Math.max(peak, Math.abs(yaw[j]))
      j++
    }
    const dur = ((j - i) * MOTION_DT) / 1000
    const abs = Math.abs(angle)
    if (sign && dur >= 0.5 && dur <= 8 && abs > 0.35 && peak > 0.25) {
      const mid = (t[i] + t[j - 1]) / 2
      while (k < pts.length - 1 && pts[k].t < mid) k++
      const v = pts[k].speed
      if (v > 2.5) {
        turns.push({
          t: t[i],
          dur,
          dir: sign > 0 ? 'L' : 'R',
          angle: (abs * 180) / Math.PI,
          radius: (v * dur) / abs,
          // Schräglage, die Fliehkraft und Gewicht ausgleicht: tan(φ) = v·ω / g
          edge: (Math.atan((v * peak) / G) * 180) / Math.PI,
        })
      }
    }
    i = Math.max(j, i + 1)
  }
  return turns
}

const map = (v: number, zero: number, full: number) => clamp(((v - zero) / (full - zero)) * 100, 0, 100)

export function analyzeTechnique(pts: Clean[], motion: MotionChunk[]): Technique | null {
  if (pts.length < 15) return null
  const series = yawSeries(pts, motion)
  const turns = findTurns(pts, series)
  const L = turns.filter((x) => x.dir === 'L')
  const R = turns.filter((x) => x.dir === 'R')
  if (turns.length < MIN_TURNS || L.length < 2 || R.length < 2) return null

  const durs = turns.map((x) => x.dur)
  const rhythm = map(std(durs) / mean(durs), 0.7, 0.1)

  const ratio = (a: number, b: number) => Math.min(a, b) / Math.max(a, b)
  const by = (f: (x: Turn) => number) => ratio(mean(L.map(f)), mean(R.map(f)))
  // Der Schwungwinkel taugt nicht zum Vergleich: Er gleicht sich zwischen links und rechts immer aus.
  const symmetry = map((by((x) => x.dur) + by((x) => x.edge)) / 2, 0.5, 0.97)

  const edgeAngle = quantile(turns.map((x) => x.edge), 0.75)
  const edging = map(edgeAngle, 5, 50)

  // Fluss: Wie gleichmäßig bleibt das Tempo innerhalb eines Schwungpaars?
  const losses: number[] = []
  let k = 0
  for (const x of turns) {
    while (k < pts.length - 1 && pts[k].t < x.t) k++
    const win: number[] = []
    for (let n = k; n < pts.length && pts[n].t <= x.t + x.dur * 2000; n++) win.push(pts[n].speed)
    if (win.length > 1) losses.push((Math.max(...win) - Math.min(...win)) / mean(win))
  }
  const flow = map(mean(losses), 0.5, 0.05)

  const minutes = (pts[pts.length - 1].t - pts[0].t) / 60000
  const parts = { rhythm, symmetry, edging, flow }
  return {
    source: series.source,
    score: Math.round(rhythm * 0.25 + symmetry * 0.25 + edging * 0.3 + flow * 0.2),
    rhythm: Math.round(rhythm),
    symmetry: Math.round(symmetry),
    edging: Math.round(edging),
    flow: Math.round(flow),
    turns: turns.length,
    left: L.length,
    right: R.length,
    turnsPerMin: turns.length / minutes,
    avgRadius: quantile(turns.map((x) => x.radius), 0.5),
    edgeAngle,
    tips: tips(parts, L, R),
    turnList: turns.map((x) => ({
      t: x.t,
      dir: x.dir,
      dur: Math.round(x.dur * 10) / 10,
      angle: Math.round(x.angle),
      radius: Math.round(x.radius),
      edge: Math.round(x.edge),
    })),
  }
}

function tips(p: { rhythm: number; symmetry: number; edging: number; flow: number }, L: Turn[], R: Turn[]): string[] {
  const weaker = mean(L.map((x) => x.edge)) < mean(R.map((x) => x.edge)) ? 'Linksschwünge' : 'Rechtsschwünge'
  const all: [number, string][] = [
    [p.symmetry, `Deine ${weaker} sind schwächer. Fahr ein paar Schwünge bewusst mit vollem Druck auf dem Außenski dieser Seite.`],
    [p.rhythm, 'Deine Schwünge sind unterschiedlich lang. Zähl beim Fahren gleichmäßig mit, zum Beispiel „eins, zwei“ pro Schwung.'],
    [p.edging, 'Du kantest wenig auf. Kipp die Knie früher zur Hangseite und lass den Ski den Bogen ziehen, statt ihn zu drehen.'],
    [p.flow, 'Dein Tempo schwankt stark. Fahr die Kurve runder aus, statt am Ende zu bremsen.'],
  ]
  const weak = all.filter(([v]) => v < 65).sort((a, b) => a[0] - b[0])
  return weak.length ? weak.slice(0, 2).map(([, s]) => s) : ['Sehr ausgeglichen. Nimm als Nächstes engere Radien oder steileres Gelände dazu.']
}
