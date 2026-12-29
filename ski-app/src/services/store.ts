import { useMemo, useSyncExternalStore } from 'react'
import { localDate, type DayRow } from '@/engine/season'
import { countFalls } from '@/engine/falls'
import * as db from './db'

let version = 0
const listeners = new Set<() => void>()
export function changed() {
  version++
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}

/** Liest aus der Datenbank und rendert neu, sobald sich etwas ändert. */
export function useDb<T>(read: () => T, key: unknown = null): T {
  const v = useSyncExternalStore(subscribe, () => version, () => version)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(read, [v, key])
}

export interface Settings {
  name: string
  color: string
  emoji: string
  /** Fahrstil */
  style: string
  /** Lieblingsskigebiet */
  home: string
  weight: number
  /** Nummer auf dem Skipass, bleibt auf dem Gerät */
  pass: string
  /** Tageswerte mit Freunden teilen */
  share: boolean
}
const DEFAULTS: Settings = { name: '', color: '#1264D6', emoji: '⛷️', style: '', home: '', weight: 75, pass: '', share: false }

export const getSettings = (): Settings => ({ ...DEFAULTS, ...db.kvGet<Partial<Settings>>('settings') })
export function setSettings(patch: Partial<Settings>) {
  db.kvSet('settings', { ...getSettings(), ...patch })
  changed()
}
export const useSettings = () => useDb(getSettings)

export const isDemo = () => db.kvGet<boolean>('demo') === true
export const useDemo = () => useDb(isDemo)
export const useDays = (): DayRow[] => useDb(() => db.listDays(isDemo()))
export const useDay = (id: string) => useDb(() => db.getDay(id), id)

export function setPass(id: string, pass: db.DayDetail['pass']) {
  const d = db.getDay(id)
  if (!d) return
  db.saveDay({ ...d, pass })
  changed()
}

/** Rechnet deine Korrekturen in die Tageswerte ein. */
export function withFallFix(d: db.DayDetail): db.DayDetail {
  const a = d.analysis
  const sensors = a.stats.falls != null || Boolean(a.falls?.length)
  return { ...d, analysis: { ...a, stats: { ...a.stats, falls: countFalls(a.falls, d.fallFix, sensors) } } }
}
export function setFallFix(id: string, fallFix: NonNullable<db.DayDetail['fallFix']>) {
  const d = db.getDay(id)
  if (!d) return
  db.saveDay(withFallFix({ ...d, fallFix }))
  changed()
}

/** Ergänzt Liftnamen an den Liftfahrten eines Tages. */
export function setLiftNames(id: string, names: (string | undefined)[]) {
  const d = db.getDay(id)
  if (!d) return
  const segments = d.analysis.segments.map((s, i) => (names[i] ? { ...s, name: names[i] } : s))
  db.saveDay({ ...d, analysis: { ...d.analysis, segments } })
  changed()
}

export const today = () => localDate()
