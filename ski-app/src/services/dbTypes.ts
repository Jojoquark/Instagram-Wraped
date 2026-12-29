import type { PassEntry } from '@/engine/skiline'
import type { DayAnalysis, MotionChunk } from '@/engine/types'

export interface MotionRow extends MotionChunk {
  p?: number | null
}
export interface DayDetail {
  id: string
  date: string
  demo: boolean
  analysis: DayAnalysis
  /** Liftfahrten laut Skipass */
  pass: PassEntry[]
  /** Deine Korrekturen an der Sturzerkennung: Zeitpunkte ohne Sturz und selbst eingetragene */
  fallFix?: { no: number[]; extra: number }
}
