import { openDatabaseSync } from 'expo-sqlite'
import type { DayRow } from '@/engine/season'
import type { Point } from '@/engine/types'
import type { DayDetail, MotionRow } from './dbTypes'

export type { DayDetail, MotionRow } from './dbTypes'

const db = openDatabaseSync('falllinie.db')
db.execSync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS days (id TEXT PRIMARY KEY, date TEXT NOT NULL, demo INTEGER NOT NULL, stats TEXT NOT NULL, detail TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS points (day TEXT NOT NULL, t INTEGER NOT NULL, lat REAL NOT NULL, lon REAL NOT NULL, alt REAL, speed REAL, acc REAL, PRIMARY KEY (day, t)) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS motion (day TEXT NOT NULL, t0 INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (day, t0)) WITHOUT ROWID;
`)

export function kvGet<T>(k: string): T | null {
  const row = db.getFirstSync<{ v: string }>('SELECT v FROM kv WHERE k = ?', k)
  return row ? (JSON.parse(row.v) as T) : null
}
export function kvSet(k: string, v: unknown) {
  if (v == null) db.runSync('DELETE FROM kv WHERE k = ?', k)
  else db.runSync('INSERT OR REPLACE INTO kv VALUES (?, ?)', k, JSON.stringify(v))
}

export function listDays(demo: boolean): DayRow[] {
  return db
    .getAllSync<{ id: string; date: string; stats: string }>('SELECT id, date, stats FROM days WHERE demo = ? ORDER BY date DESC', demo ? 1 : 0)
    .map((r) => ({ id: r.id, date: r.date, stats: JSON.parse(r.stats) }))
}
export function getDay(id: string): DayDetail | null {
  const r = db.getFirstSync<{ detail: string }>('SELECT detail FROM days WHERE id = ?', id)
  return r ? JSON.parse(r.detail) : null
}
export function saveDay(d: DayDetail) {
  db.runSync(
    'INSERT OR REPLACE INTO days VALUES (?, ?, ?, ?, ?)',
    d.id, d.date, d.demo ? 1 : 0, JSON.stringify(d.analysis.stats), JSON.stringify(d),
  )
}
export function deleteDay(id: string) {
  db.withTransactionSync(() => {
    for (const [table, col] of [['days', 'id'], ['points', 'day'], ['motion', 'day']]) db.runSync(`DELETE FROM ${table} WHERE ${col} = ?`, id)
  })
}
export function deleteDemo() {
  db.runSync('DELETE FROM days WHERE demo = 1')
}

export function addPoints(day: string, pts: Point[]) {
  db.withTransactionSync(() => {
    for (const p of pts)
      db.runSync('INSERT OR IGNORE INTO points VALUES (?, ?, ?, ?, ?, ?, ?)', day, Math.round(p.t), p.lat, p.lon, p.alt, p.speed, p.acc)
  })
}
export function getPoints(day: string): Point[] {
  return db.getAllSync<Point>('SELECT t, lat, lon, alt, speed, acc FROM points WHERE day = ? ORDER BY t', day)
}
export function addMotion(day: string, rows: MotionRow[]) {
  db.withTransactionSync(() => {
    for (const r of rows) db.runSync('INSERT OR IGNORE INTO motion VALUES (?, ?, ?)', day, Math.round(r.t0), JSON.stringify([r.yaw, r.g, r.p ?? null, r.up ?? null]))
  })
}
export function getMotion(day: string): MotionRow[] {
  return db.getAllSync<{ t0: number; data: string }>('SELECT t0, data FROM motion WHERE day = ? ORDER BY t0', day).map((r) => {
    const [yaw, g, p, up] = JSON.parse(r.data)
    return { t0: r.t0, yaw, g, p, up }
  })
}
