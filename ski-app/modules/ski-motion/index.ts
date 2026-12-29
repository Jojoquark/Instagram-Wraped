import { requireOptionalNativeModule, type NativeModule } from 'expo'

export interface MotionEvent {
  t0: number
  yaw: number[]
  g: number[]
  /** Luftdruck in hPa, nur Android mit Barometer */
  p?: number | null
}

declare class SkiMotionModule extends NativeModule<{ motion: (e: MotionEvent) => void }> {
  start(): boolean
  stop(): void
}

/** `null` in Expo Go und im Web. Die App läuft dann nur mit GPS. */
export default requireOptionalNativeModule<SkiMotionModule>('SkiMotion')
