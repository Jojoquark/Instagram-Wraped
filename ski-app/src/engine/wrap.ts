import { rank, type FriendDay, type Metric, type Person, type Rank } from './board'

export interface Award {
  title: string
  text: string
  person: Person
}
export interface Sums {
  days: number
  vert: number
  dist: number
  runs: number
  lifts: number
  turns: number
  jumps: number
  falls: number | null
  timeSki: number
  timeLift: number
  topSpeed: number
  altMax: number
  longestRun: number
  maxG: number | null
  technique: number | null
}
export interface SkiType {
  name: string
  text: string
}
export interface Wrap {
  mine: Sums | null
  group: Sums
  people: Person[]
  bestDay: FriendDay | null
  podium: Rank[]
  falls: Rank[]
  speed: Rank[]
  awards: Award[]
  type: SkiType | null
}

const nums = (d: FriendDay[], k: keyof FriendDay) => d.map((x) => x[k]).filter((x): x is number => typeof x === 'number')
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
const max = (a: number[]) => a.reduce((x, y) => Math.max(x, y), 0)

export function sums(d: FriendDay[]): Sums {
  const falls = nums(d, 'falls')
  const g = nums(d, 'max_g')
  const tech = nums(d, 'technique')
  return {
    days: new Set(d.map((x) => x.date)).size,
    vert: sum(nums(d, 'vert')),
    dist: sum(nums(d, 'dist')),
    runs: sum(nums(d, 'runs')),
    lifts: sum(nums(d, 'lifts')),
    turns: sum(nums(d, 'turns')),
    jumps: sum(nums(d, 'jumps')),
    falls: falls.length ? sum(falls) : null,
    timeSki: sum(nums(d, 'time_ski')),
    timeLift: sum(nums(d, 'time_lift')),
    topSpeed: max(nums(d, 'top_speed')),
    altMax: max(nums(d, 'alt_max')),
    longestRun: max(nums(d, 'longest_run')),
    maxG: g.length ? max(g) : null,
    technique: tech.length ? Math.round(sum(tech) / tech.length) : null,
  }
}

export function wrap(people: Person[], all: FriendDay[], from: string, to: string): Wrap {
  const ids = new Set(people.map((p) => p.id))
  const days = all.filter((d) => ids.has(d.user_id) && d.date >= from && d.date <= to)
  const active = people.filter((p) => days.some((d) => d.user_id === p.id))
  const me = active.find((p) => p.me)
  const own = me ? days.filter((d) => d.user_id === me.id) : []
  const by = (m: Metric) => rank(active, days, m, from, to)
  const mine = own.length ? sums(own) : null
  return {
    mine,
    group: sums(days),
    people: active,
    bestDay: own.reduce<FriendDay | null>((b, d) => (d.vert > (b?.vert ?? 0) ? d : b), null),
    podium: by('vert'),
    falls: by('falls'),
    speed: by('top_speed'),
    awards: active.length > 1 ? awards(active, days) : [],
    type: mine ? skiType(mine) : null,
  }
}

function awards(people: Person[], days: FriendDay[]): Award[] {
  const rows = people.map((person) => ({ person, own: days.filter((d) => d.user_id === person.id) })).map((r) => ({ ...r, s: sums(r.own) }))
  const earliest = (r: (typeof rows)[number]) => nums(r.own, 'first_run').reduce((a, b) => Math.min(a, b), Infinity)
  const pick = (title: string, value: (r: (typeof rows)[number]) => number | null, text: (v: number) => string, low = false): Award[] => {
    const v = rows.flatMap((r) => {
      const x = value(r)
      return x == null || !Number.isFinite(x) || x <= 0 ? [] : [{ r, x }]
    })
    if (!v.length) return []
    const best = v.reduce((a, b) => ((low ? b.x < a.x : b.x > a.x) ? b : a))
    return [{ title, text: text(best.x), person: best.r.person }]
  }
  const n = (v: number, one: string, many: string) => `${String(v).replace(/\B(?=(\d{3})+$)/g, '.')} ${v === 1 ? one : many}`
  // Ohne Stürze gewinnt nur, wer überhaupt gemessen wurde.
  const clean = rows.filter((r) => r.s.falls === 0).sort((a, b) => b.s.vert - a.s.vert)[0]
  return [
    ...pick('Bruchpilot', (r) => r.s.falls, (v) => n(v, 'Sturz', 'Stürze')),
    ...(clean ? [{ title: 'Fels in der Brandung', text: 'kein einziger Sturz', person: clean.person }] : []),
    ...pick('Tiefflieger', (r) => r.s.topSpeed, (v) => `${Math.round(v * 3.6)} km/h`),
    ...pick('Kantenkönig', (r) => r.s.technique, (v) => `Technik ${v} von 100`),
    ...pick('Frühaufsteher', earliest, (v) => `erste Abfahrt um ${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')} Uhr`, true),
    ...pick('Känguru', (r) => r.s.jumps, (v) => n(v, 'Sprung', 'Sprünge')),
    ...pick('Sesselkleber', (r) => r.s.timeLift, (v) => `${Math.floor(v / 3600)}:${String(Math.floor((v % 3600) / 60)).padStart(2, '0')} h im Lift`),
    ...pick('Kurvenkratzer', (r) => r.s.turns, (v) => n(v, 'Schwung', 'Schwünge')),
  ]
}

/** Skityp aus dem auffälligsten Wert */
export function skiType(s: Sums): SkiType {
  const perDay = s.vert / Math.max(1, s.days)
  const list: [number, SkiType][] = [
    [(s.topSpeed * 3.6) / 80, { name: 'Tiefflieger', text: 'Bremsen ist für dich eher ein Vorschlag.' }],
    [(s.technique ?? 0) / 82, { name: 'Kantenkünstler', text: 'Saubere Schwünge sind dir wichtiger als der Tacho.' }],
    [perDay / 7000, { name: 'Höhenmeterjäger', text: 'Eine geht noch. Immer.' }],
    [s.jumps / Math.max(1, s.days) / 6, { name: 'Luftikus', text: 'Beide Ski am Boden ist dir zu langweilig.' }],
    [(s.falls ?? 0) / Math.max(1, s.days) / 2.5, { name: 'Schneeforscher', text: 'Niemand kennt den Schnee aus der Nähe so gut wie du.' }],
  ]
  const [score, best] = list.reduce((a, b) => (b[0] > a[0] ? b : a))
  return score >= 0.8 ? best : { name: 'Genussfahrer', text: 'Schöne Abfahrt, gute Aussicht, dann erst mal einkehren.' }
}
