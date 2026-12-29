const R = 6371000
const rad = Math.PI / 180

export function dist(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const x = (bLon - aLon) * rad * Math.cos(((aLat + bLat) / 2) * rad)
  const y = (bLat - aLat) * rad
  return Math.hypot(x, y) * R
}

/** Kurs in rad, 0 = Nord, im Uhrzeigersinn */
export function bearing(aLat: number, aLon: number, bLat: number, bLon: number): number {
  return Math.atan2((bLon - aLon) * Math.cos(((aLat + bLat) / 2) * rad), bLat - aLat)
}

export function wrapPi(a: number): number {
  while (a > Math.PI) a -= 2 * Math.PI
  while (a < -Math.PI) a += 2 * Math.PI
  return a
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const mean = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0)

export function std(a: number[]): number {
  const m = mean(a)
  return Math.sqrt(mean(a.map((v) => (v - m) ** 2)))
}

export function quantile(a: number[], q: number): number {
  if (!a.length) return 0
  const s = [...a].sort((x, y) => x - y)
  return s[Math.round((s.length - 1) * q)]
}

/** Gleitender Mittelwert über ein Zeitfenster von ±half ms. `t` muss aufsteigend sein. */
export function smoothByTime(t: number[], v: number[], half: number): number[] {
  const out = new Array<number>(v.length)
  let lo = 0
  let hi = 0
  let sum = 0
  for (let i = 0; i < v.length; i++) {
    while (hi < v.length && t[hi] <= t[i] + half) sum += v[hi++]
    while (t[lo] < t[i] - half) sum -= v[lo++]
    out[i] = sum / (hi - lo)
  }
  return out
}
