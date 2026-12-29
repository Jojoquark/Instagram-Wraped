import type { FriendDay, Person } from '@/engine/board'
import { analyzeDay } from '@/engine/day'
import { nameLift } from '@/engine/lifts'
import { localDate } from '@/engine/season'
import { liftLines, rng, simulateDay, type SimOptions } from '@/engine/sim'
import * as db from './db'
import { changed } from './store'
import type { Circle, Trip } from './types'

const AGO = [0, 1, 2, 9, 10, 16]
const dateAgo = (n: number) => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 9, 4)
}
const options = (i: number): SimOptions => ({ seed: 11 + i, rounds: 6 + ((i * 5) % 7), skill: 0.62 - i * 0.08, bias: 0.2 + i * 0.03, falls: 0.16 })

/** Erzeugt erfundene Skitage. Sie landen nie auf dem Server. */
export async function startDemo() {
  const lines = liftLines()
  for (const [i, ago] of AGO.entries()) {
    const start = dateAgo(ago)
    const sim = simulateDay(start.getTime(), options(i))
    const analysis = analyzeDay(sim.points, sim.motion)
    for (const s of analysis.segments) if (s.kind === 'lift') s.name = nameLift(s, lines)
    const date = localDate(start)
    db.saveDay({ id: `demo-${date}`, date, demo: true, analysis, pass: i === 0 ? [] : sim.pass })
    await new Promise((r) => setTimeout(r, 0))
  }
  db.kvSet('demo', true)
  changed()
}

export function stopDemo() {
  db.deleteDemo()
  db.kvSet('demo', null)
  changed()
}

/** Text, wie man ihn vom Skipass-Portal kopieren könnte, passend zum heutigen Demotag */
export function demoPassText(): string {
  const { pass } = simulateDay(dateAgo(0).getTime(), options(0))
  return pass
    .filter((_, i) => i !== 3)
    .map((p) => `${new Date(p.t).toTimeString().slice(0, 5)}  ${p.lift}  ${p.vert} Hm`)
    .join('\n')
}

const FRIENDS: Person[] = [
  { id: 'lena', name: 'Lena', color: '#D6249F', emoji: '🦊', style: 'Carving', home: 'Zillertal Arena', me: false },
  { id: 'jonas', name: 'Jonas', color: '#0B8F6A', emoji: '🐻', style: 'Genuss', home: 'Skiwelt', me: false },
  { id: 'mira', name: 'Mira', color: '#7A3FF2', emoji: '🦄', style: 'Park', home: 'Flachauwinkl', me: false },
  { id: 'felix', name: 'Felix', color: '#C2570C', emoji: '🚀', style: 'Tempo', home: 'Ischgl', me: false },
]

export function demoTrip(): Trip {
  return {
    id: 'demo',
    name: 'Hüttengaudi',
    place: 'Sonnental',
    starts: localDate(dateAgo(2)),
    ends: localDate(dateAgo(0)),
    mine: false,
    joined: true,
    code: 'HUETTE27',
    members: [{ id: 'me', name: 'Du', color: '#1264D6', emoji: '⛷️', me: true }, ...FRIENDS],
    invited: [],
  }
}

export function demoCircle(): Circle {
  const trip = demoTrip()
  const days: FriendDay[] = db.listDays(true).map((d) => toFriendDay('me', d.date, d.stats))
  const r = rng(5)
  const clumsy = [0.5, 1.6, 1, 3.2]
  for (const [i, p] of FRIENDS.entries()) {
    for (const ago of AGO) {
      if (ago > 2 && r() < 0.3) continue
      const f = 0.6 + r() * 0.7
      const runs = Math.round(8 * f)
      days.push({
        user_id: p.id,
        date: localDate(dateAgo(ago)),
        vert: Math.round(4300 * f),
        dist: Math.round(18000 * f),
        top_speed: 13 + r() * 5 + (i === 3 ? 4 : 0),
        runs,
        lifts: runs,
        technique: Math.round(50 + r() * 38 - i * 4),
        falls: Math.round(r() * clumsy[i] * 1.4),
        jumps: Math.round(r() * (i === 2 ? 14 : 4)),
        turns: Math.round(520 * f),
        max_g: 1.8 + r(),
        alt_max: 2208,
        longest_run: 4300,
        time_ski: Math.round(2900 * f),
        time_lift: Math.round(3300 * f),
        first_run: 545 + Math.round(r() * 80),
      })
    }
  }
  return { me: trip.members[0], code: 'ABCD2345', people: trip.members, incoming: [], outgoing: [], days, trips: [trip] }
}

export function toFriendDay(user_id: string, date: string, s: db.DayDetail['analysis']['stats']): FriendDay {
  const first = s.firstRun ? new Date(s.firstRun) : null
  const int = (v: number) => Math.round(v)
  return {
    user_id,
    date,
    vert: int(s.vertDown),
    dist: int(s.distSki),
    top_speed: Math.round(s.topSpeed * 100) / 100,
    runs: s.runs,
    lifts: s.lifts,
    technique: s.technique,
    falls: s.falls ?? null,
    jumps: s.maxG == null ? null : s.jumps,
    turns: s.turns,
    max_g: s.maxG,
    alt_max: s.altMax,
    longest_run: int(s.longestRun),
    time_ski: int(s.timeSki),
    time_lift: int(s.timeLift),
    first_run: first ? first.getHours() * 60 + first.getMinutes() : null,
  }
}
