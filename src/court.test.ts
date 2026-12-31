import test from 'node:test'
import assert from 'node:assert/strict'
import { carve, choose, order, rivals, type Rival } from './ai.ts'
import { afterBout, boutSeed, champion, court, preparation, stages, victory, type Tour } from './court.ts'
import {
  alternatives,
  loadGame,
  move,
  opening,
  startLesson,
  startMatch,
  storeGame,
  type Game,
  type Setup,
} from './game.ts'
import { canWake, cards, cost, deck, factions, starterPairs, type Pair } from './rules.ts'
import { record, restore } from './session.ts'

test('legal prepared hands keep the same seven-card economy and unique draws in both seats', () => {
  for (const a of factions)
    for (const b of factions) {
      if (a === b) continue
      const p: Pair = [a, b]
      for (const rival of [...rivals, undefined]) {
        const pair = preparation(p, rival)
        assert.ok(starterPairs(p).find((x) => x.join() === pair.join()))
      }
      for (const start of starterPairs(p)) {
        const cardsInOrder = deck(p, 563, start)
        assert.deepEqual(cardsInOrder.slice(0, 2), start)
        assert.ok(cards[start[0]]!.role !== 'table' && cards[start[1]]!.role !== 'knife')
        assert.equal(cardsInOrder.length, 7)
        assert.equal(new Set(cardsInOrder).size, 7)
        assert.equal(cardsInOrder.filter((id) => p.includes(cards[id]!.faction)).length, 5)
      }
    }
  const p: Pair = ['Cooks', 'Jesters']
  assert.throws(() => deck(p, 1, ['stockpot', 'stockpot']))
  assert.throws(() => deck(p, 1, ['long-fork', 'hush']))
  assert.throws(() => deck(p, 1, ['thin-slice', 'long-fork']))
})

function finish(g: Game) {
  const planner = { strategy: 'planner' } as const
  while (g.step !== 'end') {
    const { s } = g
    if (g.step === 'offer') {
      if (s.carver === 0) {
        const o = carve(s, planner)
        g = move(g, { type: 'swap', split: o.split })
        if (o.action) g = move(g, { type: 'tech', action: o.action })
        g = move(g, { type: 'serve', take: null })
      } else {
        const o = choose(s, planner)
        if (o.action) g = move(g, { type: 'tech', action: o.action })
        g = move(g, { type: 'serve', take: o.side })
      }
    } else if (g.step === 'meal') {
      g = move(g, { type: 'drink', drink: order(s, 0, g.side!, planner) })
      g = move(g, { type: 'eat' })
    } else g = move(g, { type: canWake(s, 0) && s.diners[0].glory > s.diners[1].glory ? 'wake' : 'next' })
  }
  return g
}
function setup(rival: Rival, pair: Pair, tour?: Tour): Setup {
  return {
    seed: tour ? boutSeed(tour) : 553,
    rival,
    habit: 1,
    starters: preparation(pair),
    pairs: [pair, court[rival].pair],
    ...(tour ? { tour } : {}),
  }
}
test('a whole royal tournament with new kitchens and cards at each table survives replay', () => {
  let tour: Tour = { seed: 8, wins: [] }
  const path = stages(tour.seed)
  const pairs: Pair[] = [
    ['Butchers', 'Spicers'],
    ['Butchers', 'Jesters'],
    ['Cooks', 'Jesters'],
  ]
  assert.deepEqual(path, ['glutton', 'gourmand', 'chamberlain'])
  for (const [i, rival] of path.entries()) {
    const initial = startMatch(setup(rival, pairs[i]!, tour))
    assert.throws(() => afterBout(initial))
    assert.deepEqual(initial.s.diners[0].hand, preparation(pairs[i]!))
    assert.deepEqual(initial.s.diners[1].hand, preparation(court[rival].pair, rival))
    const game = finish(initial)
    assert.ok(victory(game))
    assert.deepEqual(loadGame(storeGame(game, true)).game, game)
    assert.equal(champion(game), i === 2)
    if (i < 2) tour = afterBout(game)
    else assert.throws(() => afterBout(game))
  }
  assert.deepEqual(tour.wins, [
    [86, 76],
    [80, 76],
  ])
})

test('all four middle seats rotate and neither a loss nor a tie advances a tournament', () => {
  assert.equal(new Set([0, 1, 2, 3].map((i) => stages(i)[1])).size, 4)
  for (const i of [0, 1, 2, 3]) {
    const path = stages(i)
    assert.equal(new Set(path).size, 3)
    assert.equal(path[0], 'glutton')
    assert.equal(path[2], 'chamberlain')
  }
  const tour = { seed: 7, wins: [] }
  const start = setup('glutton', opening.pairs[0], tour)
  const g = startMatch(start)
  g.step = 'end'
  for (const value of [0, 4]) {
    g.s.diners[1].glory = value
    assert.equal(victory(g), false)
    assert.throws(() => afterBout(g))
  }
  const retry = startMatch(setup('glutton', ['Cooks', 'Jesters'], tour))
  assert.deepEqual(retry.s.cuts, g.s.cuts)
  assert.notDeepEqual(retry.s.diners[0].hand, g.s.diners[0].hand)
  const invalid: Partial<Setup>[] = [
    { habit: 5 },
    { rival: 'chef' as Rival },
    { rival: 'jester' },
    { seed: 10 },
    { tour: { seed: 7, wins: [[1, 1]] } },
    { starters: undefined },
    { pairs: opening.pairs },
  ]
  for (const override of invalid) assert.throws(() => startMatch({ ...start, ...override }))
})

test('every rival and intensity replays its real decisions in the ten-split review', () => {
  for (const id of rivals) {
    for (const habit of [0.5, 1, 1.5]) {
      const start = startMatch({ ...setup(id, ['Cooks', 'Jesters']), habit })
      assert.equal(cost(start.s.diners[0], 'long-fork'), 0)
      const game = finish(start)
      assert.deepEqual(loadGame(storeGame(game, false)).game, game)
      for (const round of game.log.filter((r) => r.original.carver === 0)) {
        assert.equal(round.rival, id)
        const answers = alternatives(round)
        assert.equal(answers.length, 10)
        const actual = answers.find((v) => v.split.join() === round.original.split.join())
        assert.ok(actual?.valid)
        assert.deepEqual(actual.served, round.served)
        assert.deepEqual(actual.result, round.result)
        assert.deepEqual(actual.drink, round.orders[1])
        assert.notEqual(actual.answer.side, round.side)
      }
    }
  }
})

test('a duel, a tournament and practice use independent save slots and preferences', () => {
  const storage = new Map<string, string>()
  const load = () => restore((key) => storage.get(key) ?? null)
  const s = load()
  assert.equal(s.active, 'hall')
  s.sound = false
  const duel = move(startMatch({ ...setup('jester', opening.pairs[0]), habit: 1.5 }), {
    type: 'swap',
    split: [3, 4],
  })
  const cup = startMatch(setup('glutton', ['Spicers', 'Jesters'], { seed: 9, wins: [] }))
  const lesson = move(move(startLesson(0), { type: 'serve', take: 0 }), { type: 'eat' })
  for (const game of [duel, cup, lesson]) {
    record(s, game, (key, value) => storage.set(key, value))
    assert.deepEqual(load(), s)
  }
  assert.deepEqual(s.slots, { duel, cup, practice: lesson })
  assert.equal(s.completed.size, 1)
  assert.equal(s.intensity.jester, 1.5)
  assert.equal(s.intensity.glutton, undefined)
  record(s, null, (key, value) => storage.set(key, value))
  assert.equal(load().active, 'hall')
  assert.deepEqual(load(), s)
})
