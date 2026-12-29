import { clean, type Clean } from './clean'
import { bearing, dist, mean, quantile, wrapPi } from './geo'
import { findFalls } from './falls'
import { analyzeTechnique, sliceMotion } from './technique'
import type { DayAnalysis, DayStats, Fall, Kind, MotionChunk, Point, Segment, TrackPoint } from './types'

/** Ab so vielen Metern Höhenunterschied gilt eine Richtungsänderung als echt. */
const TURNAROUND = 25
const GAP = 10 * 60_000

type Range = [number, number]

/** Zerlegt die Höhenkurve in Anstiege und Abfahrten (Extremwerte mit Hysterese). */
function extrema(p: Clean[], from: number, to: number): number[] {
  const idx = [from]
  let hi = from
  let lo = from
  let dir = 0
  for (let i = from; i <= to; i++) {
    if (p[i].alt > p[hi].alt) hi = i
    // <= : bei Stillstand am Lift zählt der letzte tiefste Punkt
    if (p[i].alt <= p[lo].alt) lo = i
    if (dir >= 0 && p[hi].alt - p[i].alt >= TURNAROUND) {
      if (hi !== idx[idx.length - 1]) idx.push(hi)
      dir = -1
      lo = i
      hi = i
    } else if (dir <= 0 && p[i].alt - p[lo].alt >= TURNAROUND) {
      if (lo !== idx[idx.length - 1]) idx.push(lo)
      dir = 1
      hi = i
      lo = i
    }
  }
  const last = dir > 0 ? hi : dir < 0 ? lo : to
  if (last !== idx[idx.length - 1]) idx.push(last)
  return idx
}

/** Schneidet Stillstand an Anfang und Ende ab. */
function trim(p: Clean[], [a, b]: Range, min: number): Range {
  const moves = (i: number) => p[i].speed >= min
  while (a < b && !(moves(a) && moves(Math.min(a + 2, b)))) a++
  while (b > a && !(moves(b) && moves(Math.max(b - 2, a)))) b--
  return [a, b]
}

function pathLength(p: Clean[], a: number, b: number): number {
  let d = 0
  // Zwischen Punkten bei Stillstand würde nur GPS-Rauschen aufsummiert.
  for (let i = a + 1; i <= b; i++) if (p[i].speed > 0.5) d += dist(p[i - 1].lat, p[i - 1].lon, p[i].lat, p[i].lon)
  return d
}

/** Zwei Lifte hintereinander: Pause mit anderer Fahrtrichtung danach. */
function splitLifts(p: Clean[], [a, b]: Range): Range[] {
  const out: Range[] = []
  let start = a
  let i = a
  while (i <= b) {
    if (p[i].speed >= 0.9) {
      i++
      continue
    }
    let j = i
    while (j < b && p[j].speed < 0.9) j++
    const before = lookup(p, i, -60_000, start)
    const after = lookup(p, j, 60_000, b)
    if (p[j].t - p[i].t >= 30_000 && before < i && after > j && p[i].alt - p[start].alt > 20 && p[b].alt - p[j].alt > 20) {
      const h1 = bearing(p[before].lat, p[before].lon, p[i].lat, p[i].lon)
      const h2 = bearing(p[j].lat, p[j].lon, p[after].lat, p[after].lon)
      if (Math.abs(wrapPi(h2 - h1)) > 0.35) {
        out.push([start, i])
        start = j
      }
    }
    i = j + 1
  }
  out.push([start, b])
  return out
}

function lookup(p: Clean[], i: number, dt: number, limit: number): number {
  let k = i
  if (dt < 0) while (k > limit && p[k].t > p[i].t + dt) k--
  else while (k < limit && p[k].t < p[i].t + dt) k++
  return k
}

/** Gefälle in Prozent über jeweils mindestens 60 m Strecke. */
function slopes(p: Clean[], a: number, b: number): number[] {
  const out: number[] = []
  let i = a
  let d = 0
  for (let k = a + 1; k <= b; k++) {
    d += dist(p[k - 1].lat, p[k - 1].lon, p[k].lat, p[k].lon)
    while (d >= 60 && i < k) {
      out.push(((p[i].alt - p[k].alt) / d) * 100)
      i++
      d -= dist(p[i - 1].lat, p[i - 1].lon, p[i].lat, p[i].lon)
    }
  }
  return out
}

function build(p: Clean[], range: Range, up: boolean, motion: MotionChunk[]): Segment | null {
  const [a, b] = trim(p, range, up ? 0.8 : 1.5)
  if (b - a < 5) return null
  const vert = Math.abs(p[a].alt - p[b].alt)
  const d = pathLength(p, a, b)
  const dur = (p[b].t - p[a].t) / 1000
  if (vert < 15 || d < 40 || dur < 20) return null

  const inside = p.slice(a, b + 1)
  const moving = inside.filter((q) => q.speed > 1).map((q) => q.speed)
  let movingTime = 0
  for (let i = a + 1; i <= b; i++) if (p[i].speed > 1) movingTime += Math.min(10_000, p[i].t - p[i - 1].t) / 1000
  const avg = movingTime ? Math.min(d / movingTime, Math.max(...moving)) : 0
  const straight = dist(p[a].lat, p[a].lon, p[b].lat, p[b].lon) / Math.max(d, 1)
  const maxSpeed = Math.max(...inside.filter((q) => q.acc <= 25).map((q) => q.speed), 0)

  let kind: Kind
  if (up) {
    if (avg > 12.5) kind = 'transfer'
    else if (vert / dur < 0.4 && !(avg > 1.6 && straight > 0.95)) kind = 'hike'
    else kind = 'lift'
  } else {
    const spread = quantile(moving, 0.9) - quantile(moving, 0.1)
    if (avg > 24 || (vert / d < 0.045 && avg > 10)) kind = 'transfer'
    else if (d > 400 && straight > 0.97 && avg < 12 && spread < avg * 0.25) kind = 'liftDown'
    else kind = 'run'
  }

  const step = Math.max(1, Math.ceil(inside.length / 150))
  const seg: Segment = {
    kind,
    t0: p[a].t,
    t1: p[b].t,
    vert,
    dist: d,
    avgSpeed: avg,
    maxSpeed,
    moving: movingTime,
    slope: (vert / Math.max(d, 1)) * 100,
    maxSlope: 0,
    start: [p[a].lat, p[a].lon],
    end: [p[b].lat, p[b].lon],
    series: inside
      .filter((_, i) => i % step === 0)
      .map((q) => [Math.round((q.t - p[a].t) / 1000), round(q.speed, 1), Math.round(q.alt)]),
  }
  if (kind === 'run') {
    const s = slopes(p, a, b)
    seg.maxSlope = quantile(s, 0.97)
    const steep = quantile(s, 0.8)
    seg.difficulty = steep > 40 ? 'schwarz' : steep > 25 ? 'rot' : 'blau'
    seg.tech = analyzeTechnique(inside, motion)
    const m = sliceMotion(motion, seg.t0, seg.t1)
    Object.assign(seg, forces(m.g))
  }
  return seg
}

/** Sprünge (nahezu schwerelos) und höchste Belastung. */
export function forces(g: number[]): { jumps: number; maxG: number | null } {
  let jumps = 0
  let air = 0
  let maxG = 0
  for (let i = 0; i < g.length; i++) {
    if (g[i] < 0.35) air++
    else {
      if (air >= 3) jumps++
      air = 0
    }
    if (i >= 2) maxG = Math.max(maxG, (g[i] + g[i - 1] + g[i - 2]) / 3)
  }
  return { jumps, maxG: g.length ? round(maxG, 2) : null }
}

const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d

export function analyzeDay(raw: Point[], motion: MotionChunk[] = []): DayAnalysis {
  const p = clean(raw)
  const segments: Segment[] = []
  const falls: Fall[] = []
  let from = 0
  let recorded = 0
  for (let i = 1; i <= p.length; i++) {
    if (i < p.length && p[i].t - p[i - 1].t < GAP) continue
    recorded += (p[i - 1].t - p[from].t) / 1000
    const ex = extrema(p, from, i - 1)
    for (let k = 1; k < ex.length; k++) {
      const range: Range = [ex[k - 1], ex[k]]
      const up = p[range[1]].alt > p[range[0]].alt
      for (const r of up ? splitLifts(p, range) : [range]) {
        const s = build(p, r, up, motion)
        if (!s) continue
        segments.push(s)
        if (s.kind === 'run') {
          // Bis 30 s nach dem Ende: Ein Sturz kann die Abfahrt beenden.
          falls.push(...findFalls(p.filter((q) => q.t >= s.t0 && q.t <= s.t1 + 30_000), motion))
        }
      }
    }
    from = i
  }
  return {
    start: p[0]?.t ?? 0,
    end: p[p.length - 1]?.t ?? 0,
    stats: { ...dayStats(p, segments, recorded), falls: motion.length ? falls.length : null },
    segments,
    track: buildTrack(p, segments),
    falls,
  }
}

function dayStats(p: Clean[], segments: Segment[], duration: number): DayStats {
  const of = (...k: Kind[]) => segments.filter((s) => k.includes(s.kind))
  const sum = (a: Segment[], f: (s: Segment) => number) => a.reduce((n, s) => n + f(s), 0)
  const max = (a: Segment[], f: (s: Segment) => number) => a.reduce((n, s) => Math.max(n, f(s)), 0)
  const runs = of('run')
  const lifts = of('lift', 'liftDown')
  const timeSki = sum(runs, (s) => s.moving)
  const timeLift = sum(lifts, (s) => (s.t1 - s.t0) / 1000)
  const other = sum(of('hike', 'transfer'), (s) => (s.t1 - s.t0) / 1000)
  const scored = runs.filter((r) => r.tech)
  // Autofahrten zählen weder für Höhen noch für das Tempo.
  const onMountain = segments.filter((s) => s.kind !== 'transfer')
  const alts = onMountain.flatMap((s) => s.series.map((x) => x[2]))
  if (!alts.length) for (const q of p) alts.push(q.alt)
  const gs = runs.map((r) => r.maxG).filter((g): g is number => g != null)
  return {
    topSpeed: max(runs, (s) => s.maxSpeed),
    avgSpeed: timeSki ? sum(runs, (s) => s.dist) / timeSki : 0,
    vertDown: Math.round(sum(runs, (s) => s.vert)),
    vertUp: Math.round(sum(of('lift'), (s) => s.vert)),
    distSki: sum(runs, (s) => s.dist),
    distLift: sum(lifts, (s) => s.dist),
    runs: runs.length,
    lifts: lifts.length,
    timeSki,
    timeLift,
    timePause: Math.max(0, duration - timeSki - timeLift - other),
    duration,
    altMax: Math.round(alts.reduce((a, b) => Math.max(a, b), -Infinity)) || 0,
    altMin: Math.round(alts.reduce((a, b) => Math.min(a, b), Infinity)) || 0,
    longestRun: max(runs, (s) => s.dist),
    biggestDrop: Math.round(max(runs, (s) => s.vert)),
    steepest: max(runs, (s) => s.maxSlope),
    turns: sum(runs, (s) => s.tech?.turns ?? 0),
    jumps: sum(runs, (s) => s.jumps ?? 0),
    maxG: gs.length ? Math.max(...gs) : null,
    technique: scored.length ? Math.round(mean(scored.map((r) => r.tech!.score))) : null,
    firstRun: runs[0]?.t0 ?? null,
  }
}

function buildTrack(p: Clean[], segments: Segment[]): TrackPoint[] {
  const step = Math.max(1, Math.ceil(p.length / 2500))
  const out: TrackPoint[] = []
  let s = 0
  for (let i = 0; i < p.length; i += step) {
    const q = p[i]
    while (s < segments.length && segments[s].t1 < q.t) s++
    const inside = s < segments.length && segments[s].t0 <= q.t
    out.push([round(q.lat, 6), round(q.lon, 6), Math.round(q.alt), round(q.speed, 1), q.t, inside ? s : -1])
  }
  return out
}
