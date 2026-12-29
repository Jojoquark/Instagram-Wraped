import { expect, it } from 'vitest'
import { rank, type FriendDay } from './board'
import { seasonLabel, seasonOf, weekStart } from './season'

it('ordnet Tage der richtigen Saison zu', () => {
  expect(seasonLabel(seasonOf('2026-12-29'))).toBe('2026/27')
  expect(seasonLabel(seasonOf('2027-04-01'))).toBe('2026/27')
  expect(seasonLabel(seasonOf('2099-08-01'))).toBe('2099/00')
})
it('beginnt die Woche am Montag', () => {
  expect(weekStart(new Date(2027, 0, 3))).toBe('2026-12-28')
  expect(weekStart(new Date(2026, 11, 28))).toBe('2026-12-28')
})
it('bildet die Rangliste mit geteilten Plätzen', () => {
  const p = (id: string) => ({ id, name: id, color: '', me: false })
  const d = (user_id: string, date: string, vert: number, top_speed: number): FriendDay =>
    ({ user_id, date, vert, top_speed, dist: 0, runs: 0, lifts: 0, technique: null })
  const days = [d('a', '2026-12-28', 1000, 20), d('a', '2026-12-29', 1000, 15), d('b', '2026-12-29', 2000, 18), d('c', '2026-12-29', 500, 9)]
  const people = [p('a'), p('b'), p('c'), p('leer')]
  expect(rank(people, days, 'vert', '2026-12-28', '2026-12-29').map((r) => [r.person.id, r.rank])).toEqual([['a', 1], ['b', 1], ['c', 3]])
  expect(rank(people, days, 'vert', '2026-12-29', '2026-12-29')[0].person.id).toBe('b')
  expect(rank(people, days, 'top_speed', '2026-12-28', '2026-12-29')[0].value).toBe(20)
  expect(rank(people, days, 'technique', '2026-12-28', '2026-12-29')).toEqual([])
})
