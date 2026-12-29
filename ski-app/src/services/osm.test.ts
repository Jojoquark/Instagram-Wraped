import { expect, it } from 'vitest'
import { parseLifts } from './osm'

it('liest Lifte aus der Overpass-Antwort und überspringt namenlose', () => {
  const geometry = [{ lat: 47.1, lon: 12.1 }, { lat: 47.15, lon: 12.1 }, { lat: 47.2, lon: 12.2 }]
  expect(parseLifts({ elements: [{ tags: { aerialway: 'gondola', name: 'Talbahn' }, geometry }, { tags: { aerialway: 'platter' }, geometry }, {}] })).toEqual([
    { name: 'Talbahn', a: [47.1, 12.1], b: [47.2, 12.2] },
  ])
  expect(parseLifts({})).toEqual([])
})
