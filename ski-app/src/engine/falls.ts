import type { Clean } from './clean'
import { mean, quantile } from './geo'
import { sliceMotion } from './technique'
import type { Fall, MotionChunk } from './types'

/**
 * Ein Sturz ist ein plötzlicher Halt mit Aufprall oder Überschlag, meist liegt man danach anders als vorher.
 * Ein normaler Bremsschwung hat nur den Halt, Hinsetzen nur die andere Lage. Beides allein zählt nicht.
 */
export function findFalls(p: Clean[], motion: MotionChunk[]): Fall[] {
  const out: Fall[] = []
  for (let i = 1; i < p.length; i++) {
    if (!(p[i].speed < 1.2 && p[i - 1].speed >= 1.2)) continue
    const t = p[i].t
    if (out.length && t - out[out.length - 1].t < 20_000) continue

    // Mindestens 4 Sekunden Stillstand danach
    let j = i
    while (j < p.length && p[j].speed < 1.5) j++
    if (p[Math.min(j, p.length - 1)].t - t < 4000) continue

    // Vorher in Fahrt, höchstens 8 Sekunden bis zum Halt
    let fast = i
    while (fast > 0 && p[fast].speed < 3 && t - p[fast].t < 8000) fast--
    if (p[fast].speed < 3) continue
    let top = fast
    while (top > 0 && t - p[top - 1].t <= 8000 && p[top - 1].speed >= p[top].speed) top--
    const speed = p[top].speed

    const near = sliceMotion(motion, p[fast].t - 3000, t + 2000)
    if (near.g.length < 20) continue
    const impact = near.g.reduce((a, b) => Math.max(a, b), 0)
    const spin = near.yaw.reduce((a, b) => Math.max(a, Math.abs(b)), 0)
    const hit = (impact >= 4 ? 2 : impact >= 2.8 ? 1 : 0) + (spin >= 4.5 ? 1 : 0)
    if (!hit) continue

    const tilt = tiltChange(motion, p[fast].t, t)
    const braking = (speed - p[i].speed) / Math.max(1, (t - p[top].t) / 1000)
    const score = hit + (tilt != null && tilt >= 45 ? 2 : 0) + (braking >= 3 ? 1 : 0)
    if (score >= 3) out.push({ t, lat: p[i].lat, lon: p[i].lon, speed, g: Math.round(impact * 10) / 10 })
  }
  return out
}

/** Winkel in Grad zwischen der Handylage in den 25 s vorher und den 10 s nachher */
function tiltChange(motion: MotionChunk[], before: number, after: number): number | null {
  const pick = (a: number, b: number) => motion.filter((m) => m.up && m.t0 >= a && m.t0 <= b).map((m) => m.up!)
  const u = pick(before - 25_000, before - 1000)
  const v = pick(after + 1000, after + 10_000)
  if (!u.length || !v.length) return null
  const axis = (a: [number, number, number][]) => {
    const m = [0, 1, 2].map((k) => mean(a.map((x) => x[k])))
    const n = Math.hypot(...m) || 1
    return m.map((x) => x / n)
  }
  const ref = axis(u)
  const angles = v.map((x) => (Math.acos(Math.max(-1, Math.min(1, x[0] * ref[0] + x[1] * ref[1] + x[2] * ref[2]))) * 180) / Math.PI)
  return quantile(angles, 0.5)
}

/** Gezählte Stürze nach deinen Korrekturen, `null` ohne Sensordaten */
export function countFalls(falls: Fall[] | undefined, fix: { no: number[]; extra: number } | undefined, sensors: boolean): number | null {
  const extra = fix?.extra ?? 0
  if (!sensors && !extra) return null
  return (falls ?? []).filter((f) => !isDismissed(f, fix?.no)).length + extra
}
export const isDismissed = (f: Fall, no: number[] | undefined) => (no ?? []).some((t) => Math.abs(t - f.t) < 5000)
