import { dist, quantile, smoothByTime } from './geo'
import type { Point } from './types'

export interface Clean {
  t: number
  lat: number
  lon: number
  alt: number
  speed: number
  acc: number
}

const MAX_ACC = 40
/** Schneller als das ist auf Ski ein GPS-Fehler (Weltrekord: rund 71 m/s). */
const MAX_JUMP = 60

/** Entfernt GPS-Ausreißer und glättet Höhe und Tempo. */
export function clean(raw: Point[]): Clean[] {
  const pts: Point[] = []
  for (const p of [...raw].sort((a, b) => a.t - b.t)) {
    if ((p.acc ?? 0) > MAX_ACC || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) continue
    const prev = pts[pts.length - 1]
    if (prev) {
      const dt = (p.t - prev.t) / 1000
      if (dt < 0.3) continue
      if (dt < 20 && dist(prev.lat, prev.lon, p.lat, p.lon) / dt > MAX_JUMP) continue
    }
    pts.push(p)
  }
  if (!pts.length) return []

  const t = pts.map((p) => p.t)
  const alt = smoothByTime(t, altitudes(pts, t), 7000)

  const speed = pts.map((p, i) => {
    if (p.speed != null && p.speed >= 0) return Math.min(p.speed, MAX_JUMP)
    const q = pts[i - 1]
    return q ? dist(q.lat, q.lon, p.lat, p.lon) / ((p.t - q.t) / 1000) : 0
  })
  // Median aus drei Werten: Einzelne Tempo-Spitzen zählen nicht.
  const med = speed.map((v, i) =>
    i && i < speed.length - 1 ? quantile([speed[i - 1], v, speed[i + 1]], 0.5) : v,
  )

  return pts.map((p, i) => ({ t: p.t, lat: p.lat, lon: p.lon, alt: alt[i], speed: med[i], acc: p.acc ?? 10 }))
}

/** Barometer liefert den Verlauf, GPS die absolute Höhe. */
function altitudes(pts: Point[], t: number[]): number[] {
  let last = pts.find((p) => p.alt != null)?.alt ?? 0
  const gps = pts.map((p) => (last = p.alt ?? last))
  if (pts.filter((p) => p.p).length < pts.length * 0.8) return gps

  let lastP = pts.find((p) => p.p)!.p!
  const baro = pts.map((p) => 44330 * (1 - Math.pow((lastP = p.p || lastP) / 1013.25, 0.1903)))
  const offset = smoothByTime(t, gps.map((g, i) => g - baro[i]), 10 * 60_000)
  return baro.map((b, i) => b + offset[i])
}
