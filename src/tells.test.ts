import test from 'node:test'
import assert from 'node:assert/strict'
import { carve, choose, order, pick, readTable, rivals, type Rival } from './ai.ts'
import { court, preparation } from './court.ts'
import { initial, divide, splits, use, type State } from './rules.ts'
import { appraisal, patience } from './tells.ts'
import { lessons, practiceFor } from './lessons.ts'

const deal = (id: Rival, seed: number) =>
  initial(seed, [['Butchers', 'Spicers'], court[id].pair], 0, [
    ['thin-slice', 'hot-sauce'],
    preparation(court[id].pair, id),
  ])

for (const id of rivals) {
  test(id + ' reads public plates, not identities of the other hand, its starters or the next deal', () => {
    const original = deal(id, 42)
    function privateState(state: State, hidden: 0 | 1) {
      const s = structuredClone(state)
      s.seed = 19
      s.openings = new Proxy(original.openings!, {
        get() {
          throw new Error('Secret preparation')
        },
      })
      s.diners[hidden].hand = new Proxy(s.diners[hidden].hand, {
        get(target, key) {
          assert.equal(key, 'length')
          return Reflect.get(target, key)
        },
      })
      return s
    }
    for (const habit of [0, 0.5, 1, 1.5]) {
      const options = { strategy: id, habit }
      const s = divide(original, [0, 1])
      const blind = privateState(s, 0)
      assert.deepEqual(choose(s, options), choose(blind, options))
      assert.deepEqual(order(s, 1, 0, options), order(blind, 1, 0, options))
      assert.deepEqual(readTable(s, id, habit), readTable(blind, id, habit))
      assert.deepEqual(carve(original, options), carve(privateState(original, 1), options))
    }
    assert.deepEqual(original, deal(id, 42))
  })
  test(id + ' signals useful but incomplete evidence across all ten offers', () => {
    const options = { strategy: id }
    let seen = 0,
      hit = 0,
      missed = 0,
      n = 0
    for (let i = 0; i < 24; i++) {
      const s = deal(id, 392000 + i)
      for (const split of splits) {
        const offer = divide(s, split)
        const { values, pull } = readTable(offer, id)
        assert.equal(pick(offer, options), values[0] >= values[1] ? 0 : 1)
        assert.equal(pull.length, 5)
        assert.ok(pull.every((v) => Number.isFinite(v) && v >= 0))
        const clue = appraisal(offer, id)
        const reply = choose(offer, options)
        const final = reply.action ? use(offer, 1, reply.action) : offer
        assert.equal(clue.close, Math.abs(values[0] - values[1]) < 2.5)
        for (let j = 0; j < 5; j++) {
          const reacts = clue.interest(j) !== 'idle'
          const got = (reply.side === 0) === final.split.includes(j)
          if (reacts) {
            seen++
            if (got) hit++
          } else if (got) missed++
          n++
        }
      }
    }
    assert.ok(hit < seen && missed > 0)
    assert.ok(hit / seen > missed / (n - seen))
    for (let c = 2; c <= 6; c++) assert.ok(patience(c, id) < patience(c - 1, id))
  })
}

test('appraisal distinguishes bone interest, a seasoned bite, suspicious generosity and a hard choice', () => {
  const poses = new Set<string>()
  let closeDelay = 0,
    quickDelay = Infinity
  for (const id of rivals) {
    const base = lessons[practiceFor(id)]!.start()
    for (const split of splits) {
      const s = divide(base, split)
      const clue = appraisal(s, id)
      poses.add(clue.offer)
      if (clue.close) closeDelay = Math.max(closeDelay, clue.delay)
      else quickDelay = Math.min(quickDelay, clue.delay)
      s.cuts.forEach((cut, index) => {
        const p = clue.interest(index)
        if (p === 'stock') assert.ok(cut.bones > 0)
        if (p === 'lick' && id === 'gourmand') assert.ok(cut.spice > 0)
      })
    }
  }
  for (const pose of ['stock', 'lick', 'doubt', 'pause', 'watch']) assert.ok(poses.has(pose), pose)
  assert.ok(closeDelay > quickDelay)
})

test('a held card can overturn the apparent preference', () => {
  const s = divide(deal('jester', 191001), [0, 2])
  const { values } = readTable(s, 'jester')
  const choice = choose(s, { strategy: 'jester' })
  assert.ok(values[0] > values[1])
  assert.equal(choice.action?.id, 'long-fork')
  assert.equal(choice.side, 1)
})
