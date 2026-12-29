import type { FriendDay, Person } from '@/engine/board'
import { analyzeDay } from '@/engine/day'
import { nameLift } from '@/engine/lifts'
import { localDate } from '@/engine/season'
import { liftLines, rng, simulateDay } from '@/engine/sim'
import * as db from './db'
import { changed } from './store'

const AGO = [0, 1, 2, 9, 10, 16]
const dateAgo = (n: number) => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 9, 4)
}

/** Erzeugt erfundene Skitage. Sie landen nie in der Rangliste auf dem Server. */
export async function startDemo() {
  const lines = liftLines()
  for (const [i, ago] of AGO.entries()) {
    const start = dateAgo(ago)
    const sim = simulateDay(start.getTime(), { seed: 11 + i, rounds: 6 + ((i * 5) % 7), skill: 0.62 - i * 0.08, bias: 0.2 + i * 0.03 })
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
  const { pass } = simulateDay(dateAgo(0).getTime(), { seed: 11, rounds: 6, skill: 0.62, bias: 0.2 })
  return pass
    .filter((_, i) => i !== 3)
    .map((p) => `${new Date(p.t).toTimeString().slice(0, 5)}  ${p.lift}  ${p.vert} Hm`)
    .join('\n')
}

export function demoBoard(): { people: Person[]; days: FriendDay[] } {
  const people: Person[] = [
    { id: 'me', name: 'Du', color: '#1264D6', me: true },
    { id: 'lena', name: 'Lena', color: '#D6249F', me: false },
    { id: 'jonas', name: 'Jonas', color: '#0B8F6A', me: false },
    { id: 'mira', name: 'Mira', color: '#7A3FF2', me: false },
    { id: 'felix', name: 'Felix', color: '#C2570C', me: false },
  ]
  const days: FriendDay[] = db.listDays(true).map((d) => toFriendDay('me', d.date, d.stats))
  const r = rng(5)
  for (const p of people.slice(1)) {
    for (const ago of AGO) {
      if (ago && r() < 0.3) continue
      const f = 0.6 + r() * 0.7
      const runs = Math.round(8 * f)
      days.push({
        user_id: p.id,
        date: localDate(dateAgo(ago)),
        vert: Math.round(4300 * f),
        dist: Math.round(25000 * f),
        top_speed: 14 + r() * 9,
        runs,
        lifts: runs,
        technique: Math.round(50 + r() * 38),
      })
    }
  }
  return { people, days }
}

export function toFriendDay(user_id: string, date: string, s: db.DayDetail['analysis']['stats']): FriendDay {
  return {
    user_id,
    date,
    vert: Math.round(s.vertDown),
    dist: Math.round(s.distSki),
    top_speed: Math.round(s.topSpeed * 100) / 100,
    runs: s.runs,
    lifts: s.lifts,
    technique: s.technique,
  }
}
