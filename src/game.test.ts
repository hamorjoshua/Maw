import assert from 'node:assert/strict'
import test from 'node:test'
import { carve, choose, order } from './ai.ts'
import {
  alternatives,
  finalToast,
  key,
  loadGame,
  move,
  none,
  other,
  startMatch,
  storeGame,
  type Game,
  type Round,
  type Setup,
} from './game.ts'
import { actions, canWake, eat, factions, meal, plate, splits, stock, type Pair } from './rules.ts'

const pairs = factions.flatMap((a, i) => factions.slice(i + 1).map((b): Pair => [a, b]))
const setup: Setup = {
  seed: 10,
  pairs: [
    ['Butchers', 'Spicers'],
    ['Butchers', 'Jesters'],
  ],
}

function checkSave(g: Game, sound = true) {
  const raw = storeGame(g, sound)
  assert.deepEqual(JSON.parse(raw), { setup: g.setup, moves: g.moves, sound })
  assert.deepEqual(loadGame(raw), { game: g, sound })
}

test('invalid or missing saves restart safely and the saved score is never trusted', () => {
  assert.notEqual(key, 'maw:edition-v')
  const fallback = { game: startMatch(), sound: true }
  for (const raw of [
    null,
    '{',
    '[]',
    JSON.stringify({ setup, moves: 'next' }),
    JSON.stringify({ setup, moves: [{ type: 'eat' }] }),
    JSON.stringify({ setup, moves: [{ type: 'swap', split: [4, 4] }] }),
    JSON.stringify({ setup: { ...setup, seed: -1 }, moves: [] }),
    JSON.stringify({ setup: { ...setup, pairs: [['Cooks', 'Cooks'], pairs[0]] }, moves: [] }),
  ])
    assert.deepEqual(loadGame(raw), fallback)
  const raw = JSON.stringify({ setup, moves: [], s: { over: true, diners: [{ glory: 800 }] }, sound: false })
  assert.deepEqual(loadGame(raw), { game: startMatch(setup), sound: false })
})

test('changing the proposed split and technique replaces provisional effects and saves the last plan', () => {
  const g = startMatch(setup)
  const options = actions(g.s, 0)
  assert.ok(options.length >= 2)
  let plan = move(g, { type: 'swap', split: [2, 3] })
  plan = move(plan, { type: 'swap', split: [0, 1] })
  assert.equal(plan.moves.length, 1)
  assert.deepEqual(plan.s, g.s)
  for (const action of options) {
    plan = move(plan, { type: 'tech', action })
    assert.equal(plan.moves.length, 2)
    assert.deepEqual(plan.s, move(g, { type: 'tech', action }).s)
    assert.equal(plan.s.diners[0].hand.length, 1)
    assert.deepEqual(plan.s.diners[0].spent, [action.id])
    assert.deepEqual(plan.base, g.s)
  }
  checkSave(plan, false)
  plan = move(plan, { type: 'tech', action: null })
  assert.deepEqual(plan.s, g.s)
  checkSave(plan)
})

test('only legal decisions for the current role and stage can be committed', () => {
  const offer = startMatch(setup)
  assert.throws(() => move(offer, { type: 'eat' }))
  assert.throws(() => move(offer, { type: 'serve', take: 1 }))
  const served = move(offer, { type: 'serve', take: null })
  assert.equal(served.step, 'meal')
  assert.throws(() => move(served, { type: 'swap', split: [0, 2] }))
  assert.throws(() => move(served, { type: 'tech', action: null }))
  const excess = stock(served.s.diners[0]) + 1
  assert.throws(() => move(served, { type: 'drink', drink: { glory: excess, appetite: 0 } }))
  checkSave(served, false)
  const drinking = move(served, { type: 'drink', drink: { glory: 1, appetite: 0 } })
  checkSave(drinking)
  const result = move(drinking, { type: 'eat' })
  assert.equal(result.step, 'result')
  assert.throws(() => move(result, { type: 'eat' }))
  assert.throws(() => move(result, { type: 'wake' }))
  checkSave(result)
  const choosing = move(result, { type: 'next' })
  assert.equal(choosing.s.carver, 1)
  assert.throws(() => move(choosing, { type: 'serve', take: null }))
  assert.throws(() => move(choosing, { type: 'swap', split: [0, 2] }))
  for (const side of [0, 1] as const) assert.equal(move(choosing, { type: 'serve', take: side }).side, side)
})

function checkRound(round: Round) {
  const snapshot = structuredClone(round)
  const { served, side, orders, original } = round
  assert.deepEqual(eat(served, side, orders), round.result)
  assert.ok(round.reason.length)
  const options = alternatives(round)
  if (original.carver === 1) {
    assert.deepEqual(options, [])
    return
  }
  assert.deepEqual(
    options.map((o) => o.split),
    splits,
  )
  const actual = options.find((o) => o.split.join() === original.split.join())
  assert.ok(actual?.valid)
  assert.deepEqual(actual.served, served)
  assert.equal(actual.answer.side, other(side))
  assert.equal(actual.answer.reason, round.reason)
  assert.deepEqual(actual.you, meal(served.diners[0], plate(served, side)))
  assert.deepEqual(actual.rival, meal(served.diners[1], plate(served, other(side))))
  assert.deepEqual(round, snapshot)
}

test('Pepper Mill alternatives flag divisions without an opposite source, preserving the actual reply', () => {
  const g = startMatch(setup)
  const action = actions(g.s, 0).find((a) => a.id === 'pepper-mill')
  assert.ok(action)
  const plan = move(g, { type: 'tech', action })
  const meal = move(plan, { type: 'serve', take: null })
  const round = move(meal, { type: 'eat' }).log[0]!
  checkRound(round)
  const rows = alternatives(round)
  assert.ok(rows.some((o) => !o.valid))
  for (const row of rows) {
    const targetsA = row.split.includes(action.targets[0]!)
    const valid = g.base.cuts.some((cut, i) => cut.spice > 0 && row.split.includes(i) !== targetsA)
    assert.equal(row.valid, valid)
  }
})

// Drive the human seat through the public controls. No scores or phase flags
// are injected. The rival still takes its actual turn every time.
function playMatch(setup: Setup, hoard = false) {
  let g = startMatch(setup)
  while (g.step !== 'end') {
    assert.equal(g.step, 'offer')
    assert.equal(g.s.carver, g.log.length % 2)
    assert.equal(g.s.course, g.log.length + 1)
    assert.deepEqual(g.drink, none())
    if (g.s.carver === 0) {
      const offer = carve(g.s, { strategy: 'reader' })
      g = move(g, { type: 'swap', split: offer.split })
      if (offer.action) g = move(g, { type: 'tech', action: offer.action })
      g = move(g, { type: 'serve', take: null })
    } else {
      const reply = choose(g.s, { strategy: 'reader' })
      if (reply.action) g = move(g, { type: 'tech', action: reply.action })
      g = move(g, { type: 'serve', take: reply.side })
    }
    assert.equal(g.step, 'meal')
    const drink = hoard ? none() : order(g.s, 0, g.side!, { strategy: 'greedy' })
    const count = g.moves.length
    g = move(g, { type: 'drink', drink: none() })
    g = move(g, { type: 'drink', drink })
    assert.equal(g.moves.length, count + 1)
    g = move(g, { type: 'eat' })
    if (g.step === 'result') {
      const close = hoard && canWake(g.s, 0)
      g = move(g, { type: close ? 'wake' : 'next' })
    }
  }
  assert.equal(g.s.over, true)
  assert.equal(g.log.length, g.s.course)
  assert.equal(g.s.course === 6, g.s.wake === null)
  for (const seat of [0, 1] as const) {
    const before = g.log.at(-1)!.result.diners[seat]
    const bonus = g.s.wake === null ? 3 * stock(before) : 0
    assert.equal(finalToast(g, seat), bonus)
    assert.equal(g.s.diners[seat].glory, before.glory + bonus)
  }
  assert.throws(() => move(g, { type: 'next' }))
  assert.throws(() => move(g, { type: 'wake' }))
  checkSave(g, false)
  g.log.forEach(checkRound)
  return g
}

test('all six kitchen pairs reach a replayable ending, including royal wakes and final toasts', () => {
  const games = pairs.map((pair, i) => playMatch({ seed: i + 1, pairs: [pair, pairs[5 - i]!] }))
  assert.ok(games.some((g) => g.s.wake === 1))
  assert.ok(games.some((g) => g.log.length === 6 && finalToast(g, 0) + finalToast(g, 1) > 0))
  const early = playMatch({ seed: 1, pairs: [pairs[2]!, pairs[3]!] }, true)
  assert.equal(early.s.wake, 0)
  assert.equal(stock(early.s.diners[0]), stock(early.log.at(-1)!.result.diners[0]) - 2)
})

test('if both can close, a human carver can serve or pass priority to Gullet', () => {
  // This policy result is independent of the quality of the earlier choices.
  const g = move(startMatch(setup), { type: 'serve', take: null })
  for (const d of g.s.diners) d.bones = 4
  g.s.diners[1].glory = 20
  const result = move(g, { type: 'eat' })
  assert.equal(result.step, 'result')
  assert.ok(canWake(result.s, 0) && canWake(result.s, 1))
  assert.equal(move(result, { type: 'wake' }).s.wake, 0)
  assert.equal(move(result, { type: 'next' }).s.wake, 1)
})

test('a bony lure can buy the lead, but giving away one more bite can cost the whole match', () => {
  const g = startMatch({
    seed: 90,
    pairs: [
      ['Butchers', 'Spicers'],
      ['Cooks', 'Butchers'],
    ],
  })
  function offer(partner: string) {
    const split = ['Haunch', partner].map((name) => g.s.cuts.findIndex((cut) => cut.name === name))
    return move(move(g, { type: 'swap', split }), { type: 'serve', take: null })
  }
  const safe = move(offer('Sausage'), { type: 'eat' })
  assert.equal(safe.side, 0)
  assert.equal(safe.step, 'result')
  assert.deepEqual(
    safe.s.diners.map((d) => d.glory),
    [12, 10],
  )
  assert.ok(canWake(safe.s, 1))

  const risk = offer('Chop')
  const lost = move(risk, { type: 'eat' })
  assert.equal(lost.s.wake, 1)
  assert.deepEqual(
    lost.s.diners.map((d) => d.glory),
    [10, 12],
  )
  const drink = move(risk, { type: 'drink', drink: { appetite: 1, glory: 0 } })
  const saved = move(drink, { type: 'eat' })
  assert.equal(saved.step, 'result')
  assert.deepEqual(
    saved.s.diners.map((d) => d.glory),
    [14, 12],
  )
})

test('the opening lure flips the pick and leads to a six-course win with no techniques', () => {
  let g = startMatch()
  const original = move(g, { type: 'serve', take: null })
  assert.equal(original.side, 0)
  const bait = move(g, { type: 'swap', split: [0, 3] })
  assert.deepEqual(
    plate(bait.s, 0).map((c) => c.name),
    ['Shank', 'Ribs'],
  )
  assert.equal(choose(bait.s, { strategy: 'planner' }).side, 1)
  const served = move(bait, { type: 'serve', take: null })
  assert.equal(served.side, 1)
  assert.deepEqual(
    move(served, { type: 'eat' }).s.diners.map((d) => d.glory),
    [12, 8],
  )
  for (const choice of [[0, 3], 1, [1, 2], 0, [1, 4], 0] as const) {
    if (typeof choice !== 'number') g = move(g, { type: 'swap', split: [...choice] })
    g = move(g, { type: 'serve', take: typeof choice === 'number' ? choice : null })
    const drink = order(g.s, 0, g.side!, { strategy: 'greedy' })
    g = move(g, { type: 'drink', drink })
    g = move(g, { type: 'eat' })
    if (g.step === 'result') g = move(g, { type: 'next' })
  }
  assert.equal(g.step, 'end')
  assert.equal(g.s.wake, null)
  assert.ok(g.s.diners[0].glory > g.s.diners[1].glory)
})
