/** Ein GPS-Punkt, wie er vom Handy kommt. Einheiten: ms, Grad, m, m/s, hPa. */
export interface Point {
  t: number
  lat: number
  lon: number
  alt: number | null
  speed: number | null
  acc: number | null
  /** Luftdruck, nur Android mit Barometer. iOS verrechnet ihn bereits in `alt`. */
  p?: number | null
}

/** Bewegungsdaten, unabhängig von der Lage des Handys. 10 Werte pro Sekunde. */
export interface MotionChunk {
  t0: number
  /** Drehrate um die Senkrechte in rad/s, positiv = Linkskurve */
  yaw: number[]
  /** Gesamtbeschleunigung in g (Stillstand = 1) */
  g: number[]
  /** Richtung nach oben aus Sicht des Handys, Länge 1 */
  up?: [number, number, number] | null
}
export const MOTION_DT = 100

export type Kind = 'run' | 'lift' | 'liftDown' | 'hike' | 'transfer'
export type Difficulty = 'blau' | 'rot' | 'schwarz'

export interface Turn {
  t: number
  dur: number
  dir: 'L' | 'R'
  angle: number
  radius: number
  edge: number
}

export interface Technique {
  /** Bewegungssensor = zuverlässig, GPS = grobe Schätzung */
  source: 'sensor' | 'gps'
  score: number
  rhythm: number
  symmetry: number
  edging: number
  flow: number
  turns: number
  left: number
  right: number
  turnsPerMin: number
  avgRadius: number
  edgeAngle: number
  tips: string[]
  turnList: Turn[]
}

export interface Segment {
  kind: Kind
  t0: number
  t1: number
  /** Höhenmeter, immer positiv */
  vert: number
  dist: number
  avgSpeed: number
  maxSpeed: number
  moving: number
  slope: number
  maxSlope: number
  start: [number, number]
  end: [number, number]
  difficulty?: Difficulty
  tech?: Technique | null
  jumps?: number
  maxG?: number | null
  name?: string
  /** [Sekunden ab Start, m/s, Höhe] */
  series: [number, number, number][]
}

export interface Fall {
  t: number
  lat: number
  lon: number
  /** Tempo kurz vorher in m/s */
  speed: number
  g: number
}

export interface DayStats {
  topSpeed: number
  avgSpeed: number
  vertDown: number
  vertUp: number
  distSki: number
  distLift: number
  runs: number
  lifts: number
  timeSki: number
  timeLift: number
  timePause: number
  duration: number
  altMax: number
  altMin: number
  longestRun: number
  biggestDrop: number
  steepest: number
  turns: number
  jumps: number
  maxG: number | null
  technique: number | null
  /** `null`: ohne Bewegungssensor nicht erkennbar. Fehlt bei alten Aufzeichnungen. */
  falls?: number | null
  /** Beginn der ersten Abfahrt */
  firstRun?: number | null
}

/** [lat, lon, Höhe, m/s, Zeit, Segment-Index oder -1] */
export type TrackPoint = [number, number, number, number, number, number]

export interface DayAnalysis {
  start: number
  end: number
  stats: DayStats
  segments: Segment[]
  track: TrackPoint[]
  falls?: Fall[]
}
