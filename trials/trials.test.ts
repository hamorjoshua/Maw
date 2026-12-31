import assert from 'node:assert/strict'
import test from 'node:test'
import { choose } from '../src/ai.ts'
import {
  advance,
  actions,
  cost,
  use,
  type Hands,
  divide,
  drinks,
  eat,
  initial,
  pantry,
  plate,
  splits,
  type Pair,
  type Seat,
} from '../src/rules.ts'
import { game } from './matches.ts'
import { other, payout, seats } from './probes.ts'

const pair: [Pair, Pair] = [
  ['Butchers', 'Spicers'],
  ['Butchers', 'Cooks'],
]

test('puzzle scores equal the best legal meal and final toast for both platter sizes', () => {
  for (let seed = 0; seed < 12; seed++) {
    const s = initial(seed, pair)
    s.course = 6
    s.next = null
    const d = s.diners[0]
    d.broth = seed % 3
    d.bones = seed % 4
    for (const split of splits) {
      const state = divide(s, split)
      for (const side of seats) {
        const scores = drinks(d).map(
          (drink) => advance(eat(state, side, [drink, { appetite: 0, glory: 0 }])).diners[0].glory,
        )
        assert.equal(payout(d, plate(state, side)), Math.max(...scores))
      }
    }
  }
})

test('complete trial matches replay, alternate and terminate under both choice rules', () => {
  for (const variant of ['standard', 'carver-picks', 'empty-stock'] as const) {
    const play = () => game(4, pair, 1, 'gullet', variant)
    const result = play()
    assert.deepEqual(result, play())
    result.rounds.forEach((row, i) => assert.equal(row.carver, (i + 1) % 2))
    assert.equal(result.rounds.length === 6, result.wake === null)
    if (result.wake !== null) assert.ok(result.rounds.at(-1)!.diners[result.wake]!.stock >= 2)
  }
})

test('the Ribs and Marrow decoy flips the worked ending against the neutral planner', () => {
  const menu = (...names: string[]) => names.map((name) => pantry.find((c) => c.name === name)!)
  const s = divide(initial(1, pair), [0, 1])
  s.course = 5
  s.cuts = menu('Ribs', 'Marrow', 'Haunch', 'Shank', 'Sausage')
  s.next = s.cuts[2]!
  for (const d of s.diners) {
    d.hand = []
    d.bones = 0
  }

  function solve(side: Seat) {
    const none = { appetite: 0, glory: 0 }
    const last = advance(eat(s, other(side), [none, none]))
    last.cuts = menu('Haunch', 'Ribs', 'Chop', 'Marrow', 'Pepper')
    const [me, rival] = last.diners
    // The rival now divides to minimize my best available margin.
    return (
      me.glory -
      rival.glory +
      Math.min(
        ...splits.map((split) => {
          const final = divide(last, split)
          return Math.max(
            ...seats.map((i) => payout(me, plate(final, i)) - payout(rival, plate(final, other(i)))),
          )
        }),
      )
    )
  }

  assert.equal(choose(s).side, 0)
  assert.equal(choose(s, { strategy: 'planner' }).side, 1)
  assert.equal(solve(0), 1)
  assert.equal(solve(1), -1)
})

test('price experiments work through legal costs in both seats without changing live rules or deals', () => {
  for (const start of seats) {
    const native: Pair = ['Butchers', 'Jesters']
    const outside: Pair = ['Cooks', 'Spicers']
    const base = initial(145, [native, outside], start)
    for (const d of base.diners) d.hand = ['long-fork']
    const seat = other(start)
    for (const fee of [undefined, 'flat', 1, Infinity] as const) {
      const state = divide({ ...base, forkFee: fee }, [0, 1])
      const normal = Number(seat === 1)
      const price = fee === 'flat' ? 1 : normal + (fee ?? 0)
      assert.equal(cost(state.diners[seat], 'long-fork', fee), price)
      const plays = actions(state, seat)
      assert.equal(plays.length, fee === Infinity ? 0 : 6)
      if (plays.length) {
        const after = use(state, seat, plays[0]!)
        assert.equal(after.diners[seat].bones, state.diners[seat].bones - price)
      }
      assert.deepEqual(state.cuts, base.cuts)
    }
    assert.equal(cost(base.diners[0], 'long-fork'), 0)
    assert.equal(cost(base.diners[1], 'long-fork'), 1)
  }
})
test('the contested technique can be withheld from one seat, with all other draws on the same stream', () => {
  const pair: [Pair, Pair] = [
    ['Butchers', 'Jesters'],
    ['Butchers', 'Jesters'],
  ]
  const selected: Hands = [
    ['hush', 'long-fork'],
    ['hush', 'long-fork'],
  ]
  for (const seat of seats) {
    const normal = game(191, pair, 0, 'gullet', 'standard', { openings: selected })
    const blocked = game(191, pair, 0, 'gullet', { omit: 'long-fork', seat }, { openings: selected })
    assert.ok(blocked.cards[seat]!.includes('long-fork'))
    assert.ok(blocked.rounds.every((r) => r.diners[seat]!.card !== 'long-fork'))
    for (const s of seats) {
      const small = normal.cards[s]!,
        large = blocked.cards[s]!
      const [short, long] = small.length < large.length ? [small, large] : [large, small]
      assert.ok(short.every((id) => long.includes(id)))
    }
  }
})
