/** Rangliste aus Tageswerten mehrerer Personen. */
export interface Person {
  id: string
  name: string
  color: string
  emoji?: string | null
  style?: string | null
  home?: string | null
  me: boolean
}
export interface FriendDay {
  user_id: string
  date: string
  vert: number
  dist: number
  top_speed: number
  runs: number
  lifts: number
  technique: number | null
  falls?: number | null
  jumps?: number | null
  turns?: number | null
  max_g?: number | null
  alt_max?: number | null
  longest_run?: number | null
  time_ski?: number | null
  time_lift?: number | null
  /** Minuten seit Mitternacht */
  first_run?: number | null
}
export type Metric = 'vert' | 'dist' | 'runs' | 'top_speed' | 'technique' | 'falls'

export interface Rank {
  rank: number
  person: Person
  value: number
  days: number
}

export function rank(people: Person[], days: FriendDay[], metric: Metric, from: string, to: string): Rank[] {
  const rows = people.flatMap((person) => {
    const own = days.filter((d) => d.user_id === person.id && d.date >= from && d.date <= to)
    const v = own.map((d) => d[metric]).filter((x): x is number => x != null)
    if (!v.length) return []
    const sum = v.reduce((a, b) => a + b, 0)
    const value = metric === 'top_speed' ? Math.max(...v) : metric === 'technique' ? Math.round(sum / v.length) : sum
    return value > 0 ? [{ person, value, days: own.length }] : []
  })
  rows.sort((a, b) => b.value - a.value || a.person.name.localeCompare(b.person.name))
  // Gleicher Wert, gleicher Platz
  return rows.map((r) => ({ ...r, rank: rows.findIndex((x) => x.value === r.value) + 1 }))
}
