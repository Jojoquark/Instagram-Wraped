import type { Difficulty, Kind } from '@/engine/types'

export const c = {
  ink: '#0E1B2C',
  ink2: '#1B2D44',
  snow: '#EFF3F6',
  card: '#FFFFFF',
  line: '#D9E1E8',
  mute: '#55677A',
  muteDark: '#A3B5C7',
  orange: '#FF5A1F',
  blau: '#1264D6',
  rot: '#D92B2B',
  schwarz: '#15181C',
  lift: '#8FA1B3',
  good: '#0B7A5B',
}
export const DIFF: Record<Difficulty, string> = { blau: c.blau, rot: c.rot, schwarz: c.schwarz }
export const KIND: Record<Kind, string> = {
  run: 'Abfahrt',
  lift: 'Lift',
  liftDown: 'Talfahrt mit dem Lift',
  hike: 'Aufstieg',
  transfer: 'Fahrt mit dem Auto',
}
/** Langsam → schnell */
export const SPEED_RAMP = ['#7DB7F0', '#3C82E0', '#6A4BD0', '#C2378F', '#F0451C']

export const f = {
  num: 'BarlowCondensed_700Bold',
  numMid: 'BarlowCondensed_600SemiBold',
  text: 'Barlow_400Regular',
  mid: 'Barlow_500Medium',
  bold: 'Barlow_700Bold',
}
