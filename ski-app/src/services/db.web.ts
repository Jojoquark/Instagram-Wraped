/** Vorschau im Browser: hält alles nur im Arbeitsspeicher. */
import type { DayRow } from '@/engine/season'
import type { Point } from '@/engine/types'
import type { DayDetail, MotionRow } from './dbTypes'

export type { DayDetail, MotionRow } from './dbTypes'

const kv = new Map<string, unknown>()
const days = new Map<string, DayDetail>()
const points = new Map<string, Point[]>()
const motion = new Map<string, MotionRow[]>()

export const kvGet = <T>(k: string): T | null => (kv.get(k) as T) ?? null
export const kvSet = (k: string, v: unknown) => void (v == null ? kv.delete(k) : kv.set(k, v))
export const listDays = (demo: boolean): DayRow[] =>
  [...days.values()]
    .filter((d) => d.demo === demo)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((d) => ({ id: d.id, date: d.date, stats: d.analysis.stats }))
export const getDay = (id: string): DayDetail | null => days.get(id) ?? null
export const saveDay = (d: DayDetail) => void days.set(d.id, d)
export const deleteDay = (id: string) => void (days.delete(id), points.delete(id), motion.delete(id))
export const deleteDemo = () => days.forEach((d) => d.demo && days.delete(d.id))
export const addPoints = (day: string, p: Point[]) => void points.set(day, [...(points.get(day) ?? []), ...p])
export const getPoints = (day: string): Point[] => points.get(day) ?? []
export const addMotion = (day: string, m: MotionRow[]) => void motion.set(day, [...(motion.get(day) ?? []), ...m])
export const getMotion = (day: string): MotionRow[] => motion.get(day) ?? []
