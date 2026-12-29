import type { DayStats } from './types'

export interface DayRow {
  id: string
  date: string
  stats: DayStats
}

/** Saison läuft vom 1. Juli bis 30. Juni. Ergebnis ist das Startjahr. */
export function seasonOf(date: string): number {
  const [y, m] = date.split('-').map(Number)
  return m >= 7 ? y : y - 1
}
export const seasonLabel = (y: number) => `${y}/${String((y + 1) % 100).padStart(2, '0')}`

export function localDate(t: number | Date = Date.now()): string {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const parseDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function weekStart(now = new Date()): string {
  return localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)))
}

export interface SeasonStats {
  days: number
  vert: number
  dist: number
  runs: number
  lifts: number
  turns: number
  timeSki: number
  topSpeed: number
  records: { key: keyof DayStats; value: number; day: DayRow }[]
}

const RECORDS: (keyof DayStats)[] = ['topSpeed', 'vertDown', 'distSki', 'runs', 'longestRun', 'biggestDrop', 'steepest', 'altMax', 'technique']

export function seasonStats(days: DayRow[]): SeasonStats {
  const sum = (k: keyof DayStats) => days.reduce((n, d) => n + (d.stats[k] ?? 0), 0)
  return {
    days: new Set(days.map((d) => d.date)).size,
    vert: sum('vertDown'),
    dist: sum('distSki'),
    runs: sum('runs'),
    lifts: sum('lifts'),
    turns: sum('turns'),
    timeSki: sum('timeSki'),
    topSpeed: days.reduce((n, d) => Math.max(n, d.stats.topSpeed), 0),
    records: RECORDS.flatMap((key) => {
      const day = days.reduce<DayRow | null>((b, d) => ((d.stats[key] ?? 0) > (b?.stats[key] ?? 0) ? d : b), null)
      return day ? [{ key, value: day.stats[key] as number, day }] : []
    }),
  }
}
