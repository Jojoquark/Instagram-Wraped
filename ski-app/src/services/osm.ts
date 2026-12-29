import type { LiftLine } from '@/engine/lifts'
import type { DayAnalysis } from '@/engine/types'

const TYPES = 'cable_car|gondola|mixed_lift|chair_lift|drag_lift|t-bar|j-bar|platter|rope_tow|magic_carpet'

interface Way {
  tags?: Record<string, string>
  geometry?: { lat: number; lon: number }[]
}

/** Lädt die Lifte rund um die Tagesspur aus OpenStreetMap. */
export async function fetchLifts(track: DayAnalysis['track']): Promise<LiftLine[]> {
  const lat = track.map((p) => p[0])
  const lon = track.map((p) => p[1])
  // Auf 0,01° (rund 1 km) gerundet: Der Dienst erfährt das Skigebiet, nicht die Spur.
  const lo = (a: number[]) => (Math.floor(a.reduce((x, y) => Math.min(x, y)) * 100) / 100).toFixed(2)
  const hi = (a: number[]) => (Math.ceil(a.reduce((x, y) => Math.max(x, y)) * 100) / 100).toFixed(2)
  const box = `${lo(lat)},${lo(lon)},${hi(lat)},${hi(lon)}`
  const query = `[out:json][timeout:25];(way["aerialway"~"^(${TYPES})$"](${box});way["railway"="funicular"](${box}););out tags geom;`
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(query)}`,
  })
  if (!res.ok) throw new Error(`OpenStreetMap antwortet gerade nicht (${res.status}).`)
  return parseLifts(await res.json())
}

export function parseLifts(json: { elements?: Way[] }): LiftLine[] {
  return (json.elements ?? []).flatMap((w) => {
    const name = w.tags?.name ?? w.tags?.ref
    const g = w.geometry
    if (!name || !g || g.length < 2) return []
    const end = g[g.length - 1]
    return [{ name, a: [g[0].lat, g[0].lon] as [number, number], b: [end.lat, end.lon] as [number, number] }]
  })
}
