import assert from 'node:assert/strict'
import test from 'node:test'
import {
  actions,
  advance,
  canWake,
  cards,
  cost,
  deal,
  deck,
  divide,
  drinks,
  eat,
  factions,
  initial,
  meal,
  pantry,
  plate,
  splits,
  startingBones,
  stock,
  use,
  type Drink,
  type Pair,
  type Seat,
} from './rules.ts'

const pairs: [Pair, Pair] = [
  ['Butchers', 'Spicers'],
  ['Cooks', 'Jesters'],
]
const none: Drink = { appetite: 0, glory: 0 }
const noOrders: [Drink, Drink] = [none, none]
const start = () => initial(73, pairs)

// Platter A has 8 meat and 1 bone, B has 6 meat, 2 bones and 3 spice.
function laid() {
  const s = start()
  s.cuts = ['Haunch', 'Ribs', 'Chop', 'Marrow', 'Sausage'].map((name) => ({
    ...pantry.find((cut) => cut.name === name)!,
  }))
  s.diners[0].hand = s.diners[1].hand = Object.keys(cards)
  s.diners[0].bones = s.diners[1].bones = 0
  return divide(s, [0, 1])
}

test('all ten legal divisions preserve every cut exactly once, independent of order', () => {
  const s = start()
  const snapshot = structuredClone(s)
  const distinct = new Set<string>()
  for (const split of splits) {
    const divided = divide(s, split)
    assert.deepEqual(divided, divide(s, split.slice().reverse()))
    const a = plate(divided, 0),
      b = plate(divided, 1)
    assert.equal(a.length, 2)
    assert.equal(b.length, 3)
    assert.deepEqual(new Set([...a, ...b]), new Set(s.cuts))
    distinct.add(divided.split.join(','))
  }
  assert.equal(distinct.size, 10)
  assert.equal(splits.length, 10)
  for (const bad of [[0], [0, 0], [0, 2, 3], [1, 5], [-1, 4], [1, 2.5], []]) {
    assert.throws(() => divide(s, bad))
  }
  assert.deepEqual(s, snapshot)
  assert.deepEqual(actions(s, 0), [])
  assert.throws(() => eat(s, 0, noOrders))
  assert.throws(() => advance(divide(s, [0, 1])))
})

test('kitchen provisions are loose bones for either seat, independent of pair order', () => {
  const provisions: [Pair, number][] = [
    [['Butchers', 'Cooks'], 2],
    [['Butchers', 'Spicers'], 3],
    [['Butchers', 'Jesters'], 1],
    [['Cooks', 'Spicers'], 2],
    [['Cooks', 'Jesters'], 0],
    [['Spicers', 'Jesters'], 1],
  ]
  for (const [pair, bones] of provisions) {
    assert.equal(startingBones(pair), bones)
    const g = initial(3, [pair, [pair[1], pair[0]]])
    for (const diner of g.diners) {
      assert.equal(diner.bones, bones)
      assert.equal(diner.broth, 0)
      assert.equal(stock(diner), Math.floor(bones / 2))
    }
  }
})

test('all six kitchen pairs get unique, seeded decks with one free opening per role', () => {
  for (const [i, a] of factions.entries()) {
    for (const b of factions.slice(i + 1)) {
      const pair: Pair = [a, b]
      for (let seed = 0; seed < 50; seed++) {
        const hand = deck(pair, seed)
        assert.deepEqual(hand, deck([b, a], seed))
        assert.equal(hand.length, 7)
        assert.equal(new Set(hand).size, 7)
        const free = hand.map((id) => pair.includes(cards[id]!.faction))
        assert.equal(free.filter(Boolean).length, 5)
        assert.deepEqual(free.slice(0, 2), [true, true])
        assert.notEqual(cards[hand[0]!]!.role, 'table')
        assert.notEqual(cards[hand[1]!]!.role, 'knife')
        assert.ok(!hand.slice(0, 2).some((id) => id === 'stockpot' || id === 'marrow'))
      }
    }
  }
  assert.throws(() => initial(1, [['Cooks', 'Cooks'], pairs[1]]))
})

test('six predictable deals, alternating roles, next heaviest preview and automatic closing toast', () => {
  let s = initial(73, pairs, 1)
  assert.deepEqual(s.cuts, initial(73, [pairs[1], pairs[0]], 0).cuts)
  assert.deepEqual(s, initial(73, pairs, 1))
  for (let course = 1; course <= 6; course++) {
    assert.equal(s.course, course)
    assert.equal(s.carver, course % 2)
    assert.deepEqual(s.split, [])
    assert.deepEqual(s.played, [null, null])
    assert.equal(s.eaten || s.over || canWake(s, 0), false)
    assert.deepEqual(s.cuts, deal(73, course))
    assert.equal(new Set(s.cuts.map((cut) => cut.name)).size, 5)
    for (const diner of s.diners) {
      assert.equal(diner.hand.length, course + 1)
      assert.equal(new Set(diner.hand).size, diner.hand.length)
    }
    const after = eat(divide(s, [0, 2]), 1, noOrders)
    const next = advance(after)
    if (course === 6) {
      assert.equal(s.next, null)
      assert.equal(canWake(after, 0), false)
      assert.throws(() => advance(after, 0))
      assert.equal(next.wake, null)
      assert.equal(next.over, true)
      for (const seat of [0, 1] as const) {
        const d = after.diners[seat]
        assert.equal(next.diners[seat].glory, d.glory + 3 * stock(d))
        assert.equal(stock(next.diners[seat]), 0)
        assert.equal(next.diners[seat].bones, d.bones % 2)
      }
      assert.throws(() => advance(next))
      assert.throws(() => eat(next, 0, noOrders))
    } else {
      assert.deepEqual(
        s.next,
        next.cuts.reduce((a, b) => (a.meat >= b.meat ? a : b)),
      )
    }
    s = next
  }
})

test('the same roast is worth more to a diner who saved broth, and spoil never destroys bones', () => {
  const s = laid()
  const a = plate(s, 0),
    b = plate(s, 1)
  const [rich, poor] = s.diners
  rich.broth = 1
  rich.bones = 3
  assert.equal(stock(rich), 2)
  assert.deepEqual(meal(poor, a), { eat: 4, spoil: 4, capacity: 4, gain: 8, meat: 8, spice: 0, bones: 1 })
  assert.deepEqual(meal(poor, b), { eat: 6, spoil: 0, capacity: 7, gain: 12, meat: 6, spice: 3, bones: 2 })
  for (const drink of [
    { appetite: -1, glory: 0 },
    { appetite: 0.5, glory: 0 },
    { appetite: 2, glory: 1 },
  ]) {
    assert.throws(() => meal(rich, a, drink))
  }
  assert.equal(drinks(rich).length, 6)
  assert.deepEqual(drinks(poor), [none])
  const feast = eat(s, 0, [{ appetite: 2, glory: 0 }, none])
  assert.equal(feast.diners[0].glory, 16)
  assert.equal(feast.diners[0].bones, 2)
  assert.equal(feast.diners[0].broth, 0)
  const toast = eat(s, 0, [{ appetite: 0, glory: 1 }, none])
  assert.equal(toast.diners[0].glory, 11)
  assert.equal(toast.diners[0].bones, 4)
  assert.equal(toast.diners[0].broth, 0)
  assert.equal(toast.diners[1].glory, 12)
  assert.throws(() => eat(s, 0, [none, { appetite: 1, glory: 0 }]))
})

test('fresh bones can wake the king immediately but cannot pay for the current meal', () => {
  const s = laid()
  s.diners[0].bones = 3
  s.diners[1].broth = 1
  assert.throws(() => eat(s, 0, [{ appetite: 2, glory: 0 }, none]))
  assert.equal(canWake(s, 0), false)
  const after = eat(s, 0, noOrders)
  assert.deepEqual(after.diners.map(stock), [2, 2])
  assert.throws(() => divide(after, [1, 2]))
  assert.throws(() => eat(after, 1, noOrders))
  assert.deepEqual(actions(after, 0), [])
  for (const seat of [0, 1] as const) {
    assert.ok(canWake(after, seat))
    const end = advance(after, seat)
    assert.equal(end.wake, seat)
    assert.equal(end.course, 1)
    assert.equal(end.over, true)
    assert.equal(canWake(end, seat), false)
    assert.deepEqual(
      end.diners.map((d) => d.glory),
      [8, 12],
    )
    assert.equal(stock(end.diners[seat]), 0)
    assert.equal(stock(end.diners[1 - seat]!), 2)
  }
  assert.equal(advance(after).course, 2)
  assert.throws(() => advance(eat(laid(), 0, noOrders), 0))
})

test('one optional technique each, knife before table, drawn card required, and Hush blocks the reply', () => {
  const s = laid()
  const roast = { id: 'whole-roast', targets: [0] }
  const fork = { id: 'long-fork', targets: [1, 4] }
  assert.throws(() => use(s, 0, fork))
  assert.throws(() => use(s, 1, roast))
  assert.throws(() => use(s, 0, { ...roast, targets: [] }))
  assert.throws(() => use(s, 0, { ...roast, targets: [5] }))
  assert.throws(() => use(s, 1, { ...fork, targets: [0, 1] }))
  const cooked = use(s, 0, roast)
  assert.equal(cooked.cuts[0]!.meat, 10)
  assert.deepEqual(cooked.diners[0].spent, [roast.id])
  assert.equal(cooked.diners[0].hand.includes(roast.id), false)
  assert.throws(() => use(cooked, 0, { id: 'saffron', targets: [2] }))
  assert.throws(() => divide(cooked, [0, 2]))
  const swapped = use(cooked, 1, fork)
  assert.deepEqual(swapped.split, [0, 4])
  assert.equal(swapped.cuts[0]!.meat, 10)
  assert.equal(actions(cooked, 1).filter((a) => a.id === fork.id).length, 6)
  assert.deepEqual(use(cooked, 1, { ...fork, targets: [4, 1] }).split, swapped.split)
  assert.deepEqual(actions(swapped, 1), [])
  assert.throws(() => use(use(s, 1, fork), 0, roast))
  s.diners[0].bones = 1
  const hush = use(s, 0, { id: 'hush', targets: [] })
  assert.deepEqual(actions(hush, 1), [])
  assert.throws(() => use(hush, 1, fork))
  assert.equal(hush.diners[0].bones, 0)
  s.diners[0].hand = []
  assert.throws(() => use(s, 0, roast))
})

test('Stockpot, Skim and Marrow charge fuel before conversion and keep loose bones usable', () => {
  const s = laid()
  const pot = { id: 'stockpot', targets: [] }
  const marrow = { id: 'marrow', targets: [0] }
  assert.equal(cost(s.diners[0], 'stockpot'), 1)
  assert.equal(cost(s.diners[1], 'stockpot'), 0)
  s.diners[0].bones = 1
  s.diners[1].bones = 1
  assert.throws(() => use(s, 0, pot))
  assert.throws(() => use(s, 1, marrow))
  s.diners[0].bones++
  for (const seat of [0, 1] as const) {
    const d = use(s, seat, pot).diners[seat]
    assert.equal(d.bones, 0)
    assert.equal(d.broth, 1)
  }
  s.diners[0].pair = ['Cooks', 'Butchers']
  const skim = use(s, 0, { id: 'skim', targets: [3] })
  assert.equal(skim.diners[0].bones, 3)
  assert.equal(skim.cuts[3]!.bones, 1)
  s.diners[1].bones++
  const bones = use(s, 1, marrow)
  assert.equal(bones.diners[1].bones, 2)
  assert.equal(bones.cuts[0]!.bones, 1)
  s.diners[1].pair = ['Spicers', 'Jesters']
  assert.throws(() => use(s, 1, marrow))
  s.diners[1].broth = 1
  const broth = use(s, 1, marrow)
  assert.equal(broth.diners[1].broth, 0)
  assert.equal(broth.diners[1].bones, 3)
})

test('moving meat, spice or bones preserves totals, adding to a cut respects its role', () => {
  const s = laid()
  const perform = (seat: Seat, id: string, ...targets: number[]) => use(s, seat, { id, targets }).cuts
  s.diners[1].bones = 1
  assert.deepEqual(
    perform(0, 'thin-slice', 1, 3).map((c) => c.meat),
    [5, 2, 3, 2, 2],
  )
  assert.deepEqual(
    perform(1, 'sleight', 3, 1).map((c) => c.bones),
    [0, 3, 0, 0, 0],
  )
  assert.deepEqual(
    perform(0, 'pepper-mill', 0).map((c) => c.spice),
    [3, 0, 0, 0, 0],
  )
  assert.equal(perform(1, 'extra-helping', 3)[3]!.meat, 3)
  assert.equal(perform(0, 'saffron', 3)[3]!.spice, 1)
  assert.equal(perform(1, 'hot-sauce', 4)[4]!.spice, 4)
  assert.throws(() => perform(0, 'thin-slice', 0, 0))
  assert.throws(() => perform(1, 'sleight', 0, 1))
  assert.throws(() => perform(0, 'pepper-mill', 2))
})

test('every generated technique can be played without mutating the input in all ten divisions', () => {
  const open = laid()
  open.diners[0].bones = open.diners[1].bones = 5
  const seen = new Set<string>()
  for (const split of splits) {
    const s = divide(open, split)
    const snapshot = structuredClone(s)
    for (const seat of [0, 1] as const) {
      for (const action of actions(s, seat)) {
        seen.add(action.id)
        const next = use(s, seat, action)
        assert.deepEqual(next.played[seat], action)
        assert.ok(next.cuts.every((c) => c.meat >= 0 && c.spice >= 0 && c.bones >= 0))
        assert.ok(next.diners.every((d) => d.bones >= 0 && d.broth >= 0))
      }
    }
    assert.deepEqual(s, snapshot)
  }
  assert.deepEqual(seen, new Set(Object.keys(cards)))
})
