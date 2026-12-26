import assert from 'node:assert/strict'
import { test } from 'node:test'
import { guide, line } from './content.ts'
import { initial, apply, legal, encounter } from './rules.ts'
test('weakness, armor and neutral power differ on the same visitor', () => {
  const s = initial(guide)
  assert.deepEqual(
    legal(s).map((i) => encounter(s, i).bonus),
    [0, 2, -1],
  )
  assert.deepEqual(apply(s, 2).power, [6, 5, 3])
})
test('champions double both essence and the cost of escaping', () => {
  const s = line.slice(0, 3).reduce(apply, initial(guide))
  assert.equal(encounter(s, 1).gain, 4)
  const u = apply({ ...s, power: [1, 1, 1] }, 0)
  assert.equal(u.heart, s.heart - 8)
  assert.equal(u.status, 'lost')
  assert.equal(u.power[0], 1)
})
test('surviving without enough essence is a loss', () => {
  const s = line.reduce(apply, initial({ ...guide, quota: 32 }))
  assert.equal(s.heart, 1)
  assert.equal(s.essence, 31)
  assert.equal(s.status, 'lost')
})
