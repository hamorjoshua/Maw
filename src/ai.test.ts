import { test } from 'node:test'
import assert from 'node:assert/strict'
import { carve, choose, offers, order, pick, wake, type Strategy } from './ai.ts'
import {
  actions,
  advance,
  divide,
  drinks,
  eat,
  initial,
  meal,
  plate,
  splits,
  use,
  type State,
  type Seat,
} from './rules.ts'

const start = (seed = 1) =>
  initial(seed, [
    ['Butchers', 'Cooks'],
    ['Jesters', 'Spicers'],
  ])
const other = (seat: Seat) => (seat === 0 ? 1 : 0)

// A public position with no technique swings. Platter 0 is always the first two cuts.
function table(meat: number[], bones: number[] = []): State {
  const s = divide(start(), [0, 1])
  s.diners.forEach((d) => {
    d.hand = []
    d.bones = 0
  })
  s.cuts = meat.map((amount, i) => ({ name: 'Joint', meat: amount, bones: bones[i] ?? 0, spice: 0 }))
  s.next = { name: 'Steak', meat: 4, bones: 0, spice: 0 }
  return s
}

test('the bone decoy exploits Gullet’s taste, even with equal search budgets', () => {
  const s = table([2, 2, 1, 1, 0], [0, 0, 1, 1, 0])
  assert.equal(choose(s).side, 1)
  assert.equal(choose(s, { strategy: 'planner' }).side, 0)
  assert.equal(choose(s, { strategy: 'greedy' }).side, 0)
  const served = eat(s, 0, [order(s, 0, 0), order(s, 1, 1)])
  assert.equal(served.diners[0].glory, 8)
  assert.equal(served.diners[1].glory, 4)
  assert.equal(served.diners[1].bones, 2)
})

test('the last bone and a guaranteed wake outrank an edible six-meat platter', () => {
  const s = table([3, 3, 2, 1, 1], [0, 0, 1])
  Object.assign(s.diners[1], { glory: 1, bones: 1, broth: 1 })
  assert.equal(choose(s).side, 1)
  assert.equal(choose(s, { strategy: 'greedy' }).side, 0)
  const drinks = order(s, 1, 1)
  assert.deepEqual(drinks, { glory: 0, appetite: 0 })
  const after = eat(s, 0, [order(s, 0, 0), drinks])
  assert.equal(wake(after, 1), true)
  assert.equal(advance(after, 1).over, true)
})

test('Gullet drinks defensively when holding a bowl lets the carver wake ahead', () => {
  const s = table([2, 2, 1, 1, 2])
  Object.assign(s.diners[0], { glory: 2, broth: 2 })
  s.diners[1].broth = 1
  assert.deepEqual(order(s, 1, 1), { appetite: 0, glory: 1 })
  const after = eat(s, 0, [{ appetite: 0, glory: 0 }, order(s, 1, 1)])
  assert.equal(wake(after, 0), false)
  after.diners[0].glory = after.diners[1].glory
  assert.equal(wake(after, 0), false)
})

test('a heavy platter is only worth an appetite bowl for two extra bites', () => {
  const s = table([2, 2, 2, 2, 2])
  s.course = 6
  s.next = null
  s.diners[1].broth = 2
  assert.deepEqual(order(s, 1, 1), { appetite: 1, glory: 1 })
  s.cuts[2]!.meat--
  assert.deepEqual(order(s, 1, 1), { appetite: 0, glory: 2 })
})

test('the right to choose changes the best offer on exactly the same deal', () => {
  const s = table([4, 3, 1, 0, 0])
  s.course = 6
  s.next = null
  const offered = offers(s)
  assert.deepEqual(
    offered.map((o) => o.split),
    splits,
  )
  assert.equal(carve(s).value, Math.max(...offered.map((o) => o.value)))
  function take(firstPick: boolean) {
    const { split } = carve(s, { firstPick })
    const state = divide(s, split)
    const side = pick(state, { firstPick })
    const mine = firstPick ? side : other(side)
    return [meal(s.diners[0], plate(state, mine)).eat, meal(s.diners[1], plate(state, other(mine))).eat]
  }
  assert.deepEqual(take(false), [4, 4])
  assert.deepEqual(take(true), [4, 0])
})

test('the last chooser finds the best final margin over every target, pick and drink', () => {
  // Independent oracle. No heuristic score, equivalent-target pruning or fast
  // broth calculation here. Both sides explicitly maximize the final toast.
  function total(s: State, seat: Seat, side: Seat) {
    return Math.max(
      ...drinks(s.diners[seat]).map((drink) => {
        const none = { appetite: 0, glory: 0 }
        const orders: [typeof none, typeof none] = [none, none]
        orders[seat] = drink
        return advance(eat(s, seat ? other(side) : side, orders)).diners[seat].glory
      }),
    )
  }
  for (const split of splits) {
    const s = divide(start(23), split)
    s.course = 6
    s.next = null
    s.diners[0].bones = 3
    Object.assign(s.diners[1], {
      bones: 2,
      broth: 1,
      hand: ['marrow', 'long-fork', 'sleight', 'saffron', 'extra-helping', 'hot-sauce', 'stockpot'],
    })
    let best = -Infinity
    for (const action of [null, ...actions(s, 1)]) {
      const trial = action ? use(s, 1, action) : s
      for (const side of [0, 1] as const) {
        best = Math.max(best, total(trial, 1, side) - total(trial, 0, other(side)))
      }
    }
    const { action, side } = choose(s)
    const chosen = action ? use(s, 1, action) : s
    const orders = [order(chosen, 0, other(side)), order(chosen, 1, side)] as const
    const result = advance(eat(chosen, other(side), [...orders]))
    assert.equal(result.diners[1].glory - result.diners[0].glory, best)
  }
})

test('neither rival decisions nor search values depend on hidden technique identities or the pantry seed', () => {
  const original = start(321)
  const masked = structuredClone(original)
  masked.seed = 999
  const secret = (seat: Seat) =>
    new Proxy(original.diners[seat].hand, {
      get(target, key) {
        assert.equal(key, 'length', 'only the rival’s hand count is visible')
        return Reflect.get(target, key)
      },
    })
  masked.diners[1].hand = secret(1)
  assert.deepEqual(offers(masked), offers(original))
  masked.diners[1].hand = original.diners[1].hand
  masked.diners[0].hand = secret(0)
  const s = divide(masked, [1, 4])
  assert.deepEqual(choose(s), choose(divide(original, s.split)))
  assert.deepEqual(order(s, 1, 1), order(divide(original, s.split), 1, 1))
  assert.deepEqual(original, start(321))
})

test('each rival can play both roles through an entire deterministic feast', () => {
  const rivals: Strategy[] = ['random', 'greedy', 'balanced', 'reader', 'planner', 'gullet']
  for (const strategy of rivals) {
    for (const firstPick of [false, true]) {
      const options = { strategy, firstPick }
      let s = start(123)
      while (!s.over) {
        const carver = s.carver
        const table = other(carver)
        const offer = carve(s, options)
        assert.deepEqual(offer, carve(s, options))
        s = divide(s, offer.split)
        if (offer.action) s = use(s, carver, offer.action)
        const choice = choose(s, options)
        if (choice.action) s = use(s, table, choice.action)
        const side = firstPick ? pick(s, options) : choice.side
        const mine = (firstPick ? carver : table) === 0 ? side : other(side)
        s = eat(s, mine, [order(s, 0, mine, options), order(s, 1, other(mine), options)])
        s = advance(s, wake(s, carver, options) ? carver : wake(s, table, options) ? table : null)
        assert.ok(s.course <= 6)
      }
      assert.ok(s.course === 6 || s.wake !== null)
    }
  }
})
