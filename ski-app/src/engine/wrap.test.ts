import { expect, it } from 'vitest'
import type { FriendDay } from './board'
import { wrap } from './wrap'

const day = (user_id: string, date: string, x: Partial<FriendDay>): FriendDay => ({ user_id, date, vert: 1000, dist: 5000, top_speed: 12, runs: 4, lifts: 4, technique: null, ...x })
const p = (id: string, me = false) => ({ id, name: id, color: '#000', me })
const days = [
  day('ich', '2027-01-02', { vert: 3000, falls: 1, first_run: 545 }),
  day('ich', '2027-01-03', { vert: 5000, falls: 0 }),
  day('ben', '2027-01-02', { vert: 9000, falls: 4, top_speed: 25, first_run: 540 }),
  day('cem', '2027-01-02', { vert: 2000, falls: 0 }),
  day('ich', '2027-01-20', { vert: 9999, falls: 9 }),
  day('fremd', '2027-01-02', { vert: 9999, falls: 9 }),
]

it('zählt nur Mitglieder und nur Tage des Urlaubs', () => {
  const w = wrap([p('ich', true), p('ben'), p('cem'), p('ohne')], days, '2027-01-01', '2027-01-07')
  expect(w.mine).toMatchObject({ days: 2, vert: 8000, falls: 1 })
  expect(w.group.vert).toBe(19000)
  expect(w.people.map((x) => x.id)).toEqual(['ich', 'ben', 'cem'])
  expect(w.bestDay?.date).toBe('2027-01-03')
  expect(w.podium.map((r) => r.person.id)).toEqual(['ben', 'ich', 'cem'])
  const who = Object.fromEntries(w.awards.map((a) => [a.title, a.person.id]))
  expect(who).toMatchObject({ Bruchpilot: 'ben', 'Fels in der Brandung': 'cem', Tiefflieger: 'ben', Frühaufsteher: 'ben' })
  expect(w.awards.find((a) => a.title === 'Frühaufsteher')!.text).toContain('09:00')
})
it('funktioniert allein und ohne eigene Tage', () => {
  expect(wrap([p('ich', true)], days, '2027-01-01', '2027-01-07').awards).toEqual([])
  const w = wrap([p('ich', true), p('ben')], [], '2027-01-01', '2027-01-07')
  expect(w.mine).toBeNull()
  expect(w.type).toBeNull()
})
