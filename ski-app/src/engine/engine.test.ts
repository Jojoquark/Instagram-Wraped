import { describe, expect, it } from 'vitest'
import { clean } from './clean'
import { analyzeDay, forces } from './day'
import { countFalls } from './falls'
import { nameLift } from './lifts'
import { simulateDay, liftLines } from './sim'
import { matchPass, parsePassText } from './skiline'
import type { Point } from './types'

const START = new Date(2026, 11, 20, 9, 0).getTime()
const path = (n: number, f: (i: number) => Partial<Point>): Point[] =>
  Array.from({ length: n }, (_, i) => ({ t: START + i * 1000, lat: 47, lon: 12, alt: 1000, speed: 0, acc: 5, ...f(i) }))
const M = 1 / 111_195

describe('Tagesauswertung', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    it(`zählt Abfahrten und Lifte richtig (Seed ${seed})`, () => {
      const d = simulateDay(START, { seed })
      const { stats } = analyzeDay(d.points, d.motion)
      expect(stats.runs).toBe(d.truth.runs)
      expect(stats.lifts).toBe(d.truth.lifts)
      expect(Math.abs(stats.vertDown - stats.vertUp)).toBeLessThan(stats.vertDown * 0.05)
      expect(stats.topSpeed).toBeGreaterThan(d.truth.topSpeed * 0.95)
      expect(stats.topSpeed).toBeLessThan(d.truth.topSpeed * 1.05)
      expect(Math.abs(stats.turns / d.truth.turns - 1)).toBeLessThan(0.1)
    })
  }

  it('kommt ohne Bewegungsdaten aus und kennzeichnet die Technik als GPS-Schätzung', () => {
    const d = simulateDay(START, { seed: 2 })
    const a = analyzeDay(d.points)
    expect(a.stats.runs).toBe(d.truth.runs)
    expect(a.stats.maxG).toBeNull()
    for (const s of a.segments) if (s.tech) expect(s.tech.source).toBe('gps')
  })

  it('verkraftet leere und winzige Aufzeichnungen', () => {
    expect(analyzeDay([]).stats.runs).toBe(0)
    const one = analyzeDay(path(1, () => ({})))
    expect(one.stats.topSpeed).toBe(0)
    expect(one.stats.altMax).toBe(1000)
    expect(JSON.stringify(one)).not.toContain('null,null')
  })

  it('zählt Stillstand mit GPS-Rauschen nicht als Fahrt', () => {
    const a = analyzeDay(path(3600, (i) => ({ alt: 1000 + 6 * Math.sin(i / 40), lat: 47 + Math.sin(i) * 3 * M })))
    expect(a.segments).toHaveLength(0)
    expect(Math.round(a.stats.timePause)).toBe(3599)
  })

  it('ignoriert einzelne Tempo-Spitzen und Positionssprünge', () => {
    const p = path(100, (i) => ({ lat: 47 + i * 10 * M, speed: i === 50 ? 55 : 10 }))
    p[70].lat += 0.05
    const c = clean(p)
    expect(Math.max(...c.map((x) => x.speed))).toBe(10)
    expect(c).toHaveLength(99)
  })

  it('wertet die Autofahrt ins Tal nicht als Abfahrt', () => {
    const a = analyzeDay(path(900, (i) => ({ lat: 47 + i * 20 * M, alt: 1400 - i * 0.5, speed: 20 })))
    expect(a.segments.map((s) => s.kind)).toEqual(['transfer'])
    expect(a.stats.topSpeed).toBe(0)
  })

  it('unterscheidet Aufstieg zu Fuß, Lift und Talfahrt mit der Gondel', () => {
    const kind = (n: number, v: number, climb: number) =>
      analyzeDay(path(n, (i) => ({ lat: 47 + i * v * M, alt: 1500 + i * climb, speed: v }))).segments[0].kind
    expect(kind(1200, 0.9, 0.12)).toBe('hike')
    expect(kind(300, 2, 0.3)).toBe('lift')
    expect(kind(400, 6, 1.5)).toBe('lift')
    expect(kind(400, 6, -1.5)).toBe('liftDown')
  })

  it('trennt zwei Lifte ohne Abfahrt dazwischen', () => {
    const p = path(860, (i) => {
      if (i < 400) return { lat: 47 + i * 5 * M, alt: 1000 + i, speed: 5 }
      if (i < 460) return { lat: 47 + 2000 * M, alt: 1400, speed: 0 }
      return { lat: 47 + 2000 * M, lon: 12 + (i - 460) * 5 * M, alt: 1400 + (i - 460), speed: 5 }
    })
    expect(analyzeDay(p).segments.map((s) => s.kind)).toEqual(['lift', 'lift'])
  })

  it('zählt einen Halt im Sessellift nicht als zweiten Lift', () => {
    const p = path(860, (i) => {
      const m = i < 400 ? i : i < 460 ? 400 : i - 60
      return { lat: 47 + m * 5 * M, alt: 1000 + m, speed: i >= 400 && i < 460 ? 0 : 5 }
    })
    expect(analyzeDay(p).segments).toHaveLength(1)
  })

  it('nutzt das Barometer für den Höhenverlauf', () => {
    const truth = (i: number) => 2000 - i
    const p = path(600, (i) => ({
      lat: 47 + i * 8 * M,
      speed: 8,
      alt: truth(i) + 15 * Math.sin(i / 20),
      p: 1013.25 * Math.pow(1 - (truth(i) - 60) / 44330, 1 / 0.1903),
    }))
    const drops = clean(p).map((x, i, a) => (i ? a[i - 1].alt - x.alt : 1))
    expect(Math.max(...drops)).toBeLessThan(1.6)
    expect(Math.min(...drops)).toBeGreaterThan(0.4)
  })
})

describe('Technik', () => {
  const score = (o: object) => analyzeDay(...([simulateDay(START, { seed: 3, ...o })].map((d) => [d.points, d.motion])[0] as [Point[], never]))
  it('bewertet gute Technik besser als schwache', () => {
    expect(score({ skill: 0.95 }).stats.technique!).toBeGreaterThan(score({ skill: 0.1 }).stats.technique! + 8)
  })
  it('erkennt ungleiche Seiten und nennt die richtige', () => {
    const run = score({ skill: 0.9, bias: 0.4 }).segments.find((s) => s.tech)!
    const fair = score({ skill: 0.9, bias: 0 }).segments.find((s) => s.tech)!
    expect(run.tech!.symmetry).toBeLessThan(fair.tech!.symmetry - 20)
    expect(run.tech!.tips.join()).toContain('Linksschwünge')
  })
  it('zählt Sprünge erst ab 0,3 Sekunden', () => {
    expect(forces([1, 1, 0.1, 0.1, 1, 1]).jumps).toBe(0)
    expect(forces([1, 1, 0.1, 0.1, 0.1, 1, 1.5]).jumps).toBe(1)
  })
})

describe('Stürze', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    it(`findet Stürze und verwechselt sie nicht mit Pausen (Seed ${seed})`, () => {
      const d = simulateDay(START, { seed, falls: 0.4 })
      expect(d.truth.falls).toBeGreaterThan(0)
      expect(analyzeDay(d.points, d.motion).falls).toHaveLength(d.truth.falls)
      const calm = simulateDay(START, { seed })
      expect(analyzeDay(calm.points, calm.motion).stats.falls).toBe(0)
    })
  }
  it('zählt Bremsschwung mit Hinsetzen nicht als Sturz', () => {
    const p = path(200, (i) => ({ lat: 47 + Math.min(i, 100) * 9 * M, alt: 1500 - Math.min(i, 100) * 2, speed: i < 100 ? 9 : 0 }))
    const motion = p.map((q, i) => ({
      t0: q.t,
      yaw: Array(10).fill(i === 99 ? 2 : 0),
      g: Array(10).fill(i === 99 ? 1.9 : 1),
      up: (i < 103 ? [0, 1, 0] : [1, 0, 0]) as [number, number, number],
    }))
    expect(analyzeDay(p, motion).falls).toEqual([])
  })
  it('kennt ohne Sensoren keine Stürze und übernimmt Korrekturen', () => {
    const d = simulateDay(START, { seed: 1, falls: 1 })
    expect(analyzeDay(d.points).stats.falls).toBeNull()
    const { falls } = analyzeDay(d.points, d.motion)
    expect(countFalls(falls, { no: [falls![0].t], extra: 2 }, true)).toBe(falls!.length + 1)
    expect(countFalls([], undefined, false)).toBeNull()
    expect(countFalls([], { no: [], extra: 1 }, false)).toBe(1)
  })
})

describe('Skiline-Abgleich', () => {
  const day = new Date(2026, 11, 20)
  it('liest Uhrzeit, Liftname und Höhenmeter in verschiedenen Schreibweisen', () => {
    const rows = parsePassText(
      `Skitag 20.12.2026
       1  09:02  Talbahn  660 Hm
       09:31 Uhr - 8er Sonnenbahn | 1.070 m
       Gipfelbahn II
       10:15:30
       590 hm
       11:00
       Sonnenlift`,
      day,
    )
    expect(rows.map((x) => [new Date(x.t).toTimeString().slice(0, 5), x.lift, x.vert])).toEqual([
      ['09:02', 'Talbahn', 660],
      ['09:31', '8er Sonnenbahn', 1070],
      ['10:15', 'Gipfelbahn II', 590],
      ['11:00', 'Sonnenlift', null],
    ])
  })
  it('liefert bei Text ohne Uhrzeit nichts', () => expect(parsePassText('Hallo Welt\n20.12.2026', day)).toEqual([]))

  it('bestätigt alle Fahrten eines vollständigen Tages', () => {
    const d = simulateDay(START, { seed: 4 })
    const { segments } = analyzeDay(d.points)
    const m = matchPass(d.pass, segments)
    expect(m.every((x) => x.status === 'bestätigt')).toBe(true)
    const lines = liftLines()
    for (const x of m) expect(nameLift(segments[x.seg!], lines)).toBe(x.name)
  })
  it('meldet Fahrten, die nur eine Seite kennt', () => {
    const d = simulateDay(START, { seed: 4 })
    const { segments } = analyzeDay(d.points)
    const lifts = segments.filter((s) => s.kind === 'lift')
    const withoutThird = segments.filter((s) => s !== lifts[2])
    const m = matchPass(d.pass.filter((_, i) => i !== 5), withoutThird)
    expect(m.filter((x) => x.status === 'nur Skipass').map((x) => x.t)).toEqual([d.pass[2].t])
    expect(m.filter((x) => x.status === 'nur GPS')).toHaveLength(1)
  })
})
