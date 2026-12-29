import { parseDate } from '@/engine/season'

const DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

export function num(v: number, digits = 0): string {
  const [int, dec] = Math.abs(v).toFixed(digits).split('.')
  const s = int.replace(/\B(?=(\d{3})+$)/g, '.') + (dec ? `,${dec}` : '')
  return v < 0 && Number(v.toFixed(digits)) !== 0 ? `−${s}` : s
}
export const kmh = (ms: number, digits = 0) => num(ms * 3.6, digits)
export const km = (m: number, digits = 1) => num(m / 1000, digits)
export function dur(s: number): string {
  const m = Math.round(s / 60)
  if (s < 90) return `${Math.round(s)} s`
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`
}
export const clock = (t: number) => {
  const d = new Date(t)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
export const longDate = (s: string) => {
  const d = parseDate(s)
  return `${DAYS[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}`
}
export const shortDate = (s: string) => {
  const d = parseDate(s)
  return `${d.getDate()}.${d.getMonth() + 1}.`
}
export const tripDates = (a: string, b: string) => {
  const [x, y] = [parseDate(a), parseDate(b)]
  if (a === b) return `${x.getDate()}. ${MONTHS[x.getMonth()]}`
  return `${x.getDate()}.${x.getMonth() === y.getMonth() ? '' : ` ${MONTHS[x.getMonth()]}`} bis ${y.getDate()}. ${MONTHS[y.getMonth()]}`
}
export const count = (n: number, one: string, many: string) => `${num(n)} ${n === 1 ? one : many}`
