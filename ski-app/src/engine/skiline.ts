import type { Segment } from './types'

/** Eine Liftfahrt laut Skipass. `t` ist der Moment am Drehkreuz. */
export interface PassEntry {
  t: number
  lift: string
  vert: number | null
}

export interface MatchedRide {
  status: 'bestätigt' | 'nur Skipass' | 'nur GPS'
  t: number
  name: string
  vert: number | null
  /** Index in `segments` */
  seg: number | null
  /** Sekunden zwischen Drehkreuz und Abfahrt des Lifts */
  wait: number | null
}

const TIME = /(?<![\d.:])([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?(?![\d:])/
const VERT = /([+-]?\d{1,2}[.’']\d{3}|[+-]?\d{1,4})\s*(?:hm|höhenmeter|m)(?![a-zäöü/²])/i

/**
 * Liest aus Skiline kopierten Text. Skiline veröffentlicht kein Format, deshalb
 * wird nur vorausgesetzt: Uhrzeit und Liftname stehen in einer Zeile oder direkt untereinander.
 */
export function parsePassText(text: string, dayStart: Date): PassEntry[] {
  const out: PassEntry[] = []
  let pendingName = ''
  let open: PassEntry | null = null
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const time = line.match(TIME)
    const vert = line.match(VERT)
    const name = line
      .replace(new RegExp(TIME, 'g'), ' ')
      .replace(new RegExp(VERT, 'gi'), ' ')
      .replace(/\b\d{1,2}\.\d{1,2}\.(\d{2,4})?/g, ' ')
      .replace(/\b(uhr|bergfahrt)\b/gi, ' ')
      .replace(/^(?:[\s.,;:|()#–-]|\d+(?![\da-zäöü]))+/i, '')
      .replace(/[\s,;:|–-]+$/, '')
      .replace(/[;|\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    const hasName = /[a-zäöüß]{2}/i.test(name)
    const v = vert ? Math.abs(parseInt(vert[1].replace(/[.’']/g, ''), 10)) : null

    if (time) {
      const d = new Date(dayStart)
      d.setHours(+time[1], +time[2], +(time[3] ?? 0), 0)
      const entry: PassEntry = { t: d.getTime(), lift: hasName ? name : pendingName, vert: v }
      out.push(entry)
      open = entry
      pendingName = ''
    } else if (hasName) {
      if (open && !open.lift) open.lift = name
      else pendingName = name
    } else if (v != null && open && open.vert == null) open.vert = v
  }
  const seen = new Set<string>()
  return out
    .map((e) => ({ ...e, lift: e.lift || 'Unbekannter Lift' }))
    .filter((e) => !seen.has(e.t + e.lift) && seen.add(e.t + e.lift))
    .sort((a, b) => a.t - b.t)
}

const EARLY = 3 * 60_000
const LATE = 25 * 60_000

/** Ordnet jede Drehkreuz-Zeit der nächsten passenden GPS-Liftfahrt zu, in zeitlicher Reihenfolge. */
export function matchPass(entries: PassEntry[], segments: Segment[]): MatchedRide[] {
  const lifts = segments.map((s, i) => ({ s, i })).filter(({ s }) => s.kind === 'lift' || s.kind === 'liftDown')
  const pass = [...entries].sort((a, b) => a.t - b.t)
  const used = new Set<number>()
  const out: MatchedRide[] = []
  pass.forEach((e, n) => {
    const next = pass[n + 1]?.t ?? Infinity
    const hit = lifts.find(
      ({ s, i }) =>
        !used.has(i) &&
        s.t0 >= e.t - EARLY &&
        s.t0 <= e.t + LATE &&
        // Gehört die Fahrt schon zum nächsten Drehkreuz, hat GPS diese hier verpasst.
        s.t0 < next + EARLY / 3,
    )
    if (hit) used.add(hit.i)
    out.push({
      status: hit ? 'bestätigt' : 'nur Skipass',
      t: e.t,
      name: e.lift,
      vert: e.vert ?? (hit ? Math.round(hit.s.vert) : null),
      seg: hit?.i ?? null,
      wait: hit ? Math.max(0, Math.round((hit.s.t0 - e.t) / 1000)) : null,
    })
  })
  for (const { s, i } of lifts) {
    if (!used.has(i))
      out.push({ status: 'nur GPS', t: s.t0, name: s.name ?? 'Lift', vert: Math.round(s.vert), seg: i, wait: null })
  }
  return out.sort((a, b) => a.t - b.t)
}
