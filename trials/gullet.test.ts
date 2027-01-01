import assert from 'node:assert/strict'
import test from 'node:test'
import { boutSeed, stages } from '../src/court.ts'
import { followup, gulletRoutes, gulletSeed, runGullet, schedules } from './gullet.ts'
import { evaluationBase, seasons } from './kitchen-cups.ts'
import { choices, cohorts, play, practiceBase, practiceDeals } from './kitchen-fit.ts'

const reserve = 'Save Skim and Hot Sauce'
const immediate = 'Current guest'
const reverse = 'Reverse the same two pairs'
const spend = 'Use Fork opening at Gullet'
const hold = 'Save Fork opening for final'

test('the follow-up has fresh deals, identical routes and an exact reversal control', () => {
  const previous = new Set<number>()
  for (let i = 0; i < cohorts * practiceDeals; i++) previous.add(practiceBase + i)
  function deals(seed: number) {
    return [0, 1, 2].map((n) => boutSeed({ seed, wins: Array.from({ length: n }, () => [1, 0]) }))
  }
  for (let i = 0; i < cohorts * seasons; i++)
    for (const seed of deals(evaluationBase + i)) previous.add(seed)
  for (let i = 0; i < gulletRoutes; i++) {
    const seed = gulletSeed(i)
    assert.equal(stages(seed)[1], 'gullet')
    for (const deal of deals(seed)) {
      assert.ok(!previous.has(deal))
      previous.add(deal)
    }
  }
  const [first, a, b] = schedules[reserve]
  assert.deepEqual(schedules[reverse], [first, b, a])
  assert.deepEqual(schedules['Repeat in Classic'], [first, b, b])
  const cards = (path: readonly number[]) => path.flatMap((i) => choices[i]!.cards).sort()
  assert.deepEqual(cards(schedules[spend]), cards(schedules[hold]))
  assert.deepEqual(
    schedules[spend].map((i) => choices[i]!.pair),
    schedules[hold].map((i) => choices[i]!.pair),
  )
})

test('only actual Glutton winners reach Gullet and a tied middle match cannot reach the final', () => {
  const seed = gulletSeed(0)
  const calls = new Set<string>()
  const result = runGullet(seed, (deal, guest, id) => {
    const key = [deal, guest, id].join()
    assert.ok(!calls.has(key), 'identical games should share a result')
    calls.add(key)
    if (guest === 'glutton') return id === schedules[spend][0] ? [4, 6] : [9, 5]
    if (guest === 'gullet') return id === schedules[reserve][1] ? [15, 10] : [13, 13]
    assert.equal(id, schedules[reserve][2])
    return [66, 65]
  })
  assert.equal(calls.size, 5)
  assert.equal(result[spend], 0)
  assert.equal(result[hold], 0)
  assert.equal(result[immediate], 1)
  assert.equal(result[reverse], 1)
  assert.equal(result[reserve], 3)
  assert.equal(result['Repeat in Classic'], 1)
  const denied = runGullet(gulletSeed(1), (_seed, guest) => {
    assert.equal(guest, 'glutton')
    return [2, 2]
  })
  const table = followup([result, denied])
  assert.ok(
    table.includes(
      '| Save Skim and Hot Sauce | 1/2 (50.0%) | 1/1 (100.0%) | 1/1 (100.0%) | 1/2 (50.0%) |',
    ),
  )
  assert.ok(
    table.includes('| Save Skim and Hot Sauce minus Current guest | — | — | 50.00 ± 98.00 | 1 | 0 |'),
  )
})

test('each fresh plan agrees with independent match margins on the same guest and seed', () => {
  for (let i = 0; i < 4; i++) {
    const seed = gulletSeed(i)
    const result = runGullet(seed)
    for (const [name, path] of Object.entries(schedules)) {
      let won = 0
      for (const option of path) {
        const match = boutSeed({ seed, wins: Array.from({ length: won }, () => [1, 0]) })
        if (play(match, stages(seed)[won]!, choices[option]!).diff <= 0) break
        won++
      }
      assert.equal(result[name as keyof typeof schedules], won)
    }
  }
})
