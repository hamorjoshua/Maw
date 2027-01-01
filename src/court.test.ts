import test from 'node:test'
import assert from 'node:assert/strict'
import { carve, choose, order, rivals, type Rival } from './ai.ts'
import {
  afterBout,
  boutSeed,
  champion,
  court,
  openingsFor,
  preparation,
  resting,
  stages,
  victory,
  type Tour,
} from './court.ts'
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
import { canWake, cards, cost, deck, factions, starterPairs, type Pair, type Starters } from './rules.ts'
import { record, restore } from './session.ts'
import { candidate, matchFrom, prepare, selectKitchen, selectTechnique } from './preparation.ts'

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
  assert.deepEqual(s.slots, { duel, cup, kitchens: null, practice: lesson })
  assert.equal(s.completed.size, 1)
  assert.equal(s.intensity.jester, 1.5)
  assert.equal(s.intensity.glutton, undefined)
  const kitchens = startMatch(
    setup('glutton', ['Spicers', 'Jesters'], { seed: 10, wins: [], royalKitchens: [] }),
  )
  record(s, kitchens, (key, value) => storage.set(key, value))
  assert.deepEqual(load().slots, { duel, cup, practice: lesson, kitchens })
  assert.equal(load().active, 'kitchens')
  assert.equal(load().lastCup, 'kitchens')
  record(s, null, (key, value) => storage.set(key, value))
  assert.equal(load().active, 'hall')
  assert.deepEqual(load(), s)
})

test('every one of 53 winning pairs leaves at least three openings in each of six kitchens', () => {
  const kitchens = factions.flatMap((a, i) => factions.slice(i + 1).map((b): Pair => [a, b]))
  const unique = new Map(kitchens.flatMap(starterPairs).map((p) => [p.join(), p]))
  assert.equal(unique.size, 53)
  const counts: number[] = []
  for (const rest of unique.values()) {
    for (const pair of kitchens) {
      const classic = starterPairs(pair)
      const options = openingsFor(pair, rest)
      counts.push(options.length)
      assert.deepEqual(openingsFor(pair), classic)
      assert.deepEqual(
        options,
        classic.filter(([knife, table]) => !rest.includes(knife) && !rest.includes(table)),
      )
      assert.ok(options.some((p) => p.join() === preparation(pair, undefined, rest).join()))
      const tour: Tour = { seed: 1, wins: [[5, 3]], royalKitchens: [rest] }
      const base = setup('miser', pair, tour)
      const draft = prepare(restore(() => null), 'miser', tour)
      draft.pair = [...pair]
      draft.starters = preparation(pair, undefined, rest)
      // The picker calls disabled options "resting". Check that every other
      // card really has a legal partner in each of its supported roles.
      for (const role of [0, 1] as const) {
        for (const id of new Set(classic.map((p) => p[role]))) {
          const picked = candidate(draft, role, id)
          assert.equal(!picked, rest.includes(id))
          if (picked) {
            assert.equal(picked[role], id)
            assert.ok(options.some((p) => p.join() === picked.join()))
          }
        }
      }
      for (const starters of classic) {
        if (starters.some((id) => rest.includes(id))) {
          assert.throws(() => startMatch({ ...base, starters }), /Invalid tournament/)
        } else {
          const { s } = startMatch({ ...base, starters })
          assert.deepEqual(s.diners[0].hand, starters)
          assert.deepEqual(s.diners[1].hand, preparation(court.miser.pair, 'miser'))
        }
      }
    }
  }
  assert.equal(counts.length, 318)
  assert.equal(Math.min(...counts), 3)
  assert.equal(counts.filter((n) => n === 3).length, 6)
})

test('only the last winning preparation rests, even if unused, and a resting Fork can be drawn and played', () => {
  const first: Tour = { seed: 10, wins: [], royalKitchens: [] }
  const tricks: Starters = ['hush', 'long-fork']
  const staples: Starters = ['thin-slice', 'hot-sauce']
  const jesters: Pair = ['Butchers', 'Jesters']
  const glutton = finish(startMatch({ ...setup('glutton', jesters, first), starters: tricks }))
  assert.equal(resting(first), undefined)
  assert.ok(glutton.s.diners[0].hand.includes('hush'))
  const second = afterBout(glutton)
  assert.deepEqual(resting(second), tricks)
  const invitation = setup('gullet', ['Butchers', 'Spicers'], second)
  assert.deepEqual(invitation.starters, staples)
  const gullet = finish(startMatch(invitation))
  assert.equal(gullet.log[3]!.served.played[0]?.id, 'long-fork')
  assert.equal(cost(gullet.log[3]!.original.diners[0], 'long-fork'), 1)
  assert.deepEqual(loadGame(storeGame(gullet, true)).game, gullet)
  const third = afterBout(gullet)
  assert.deepEqual(second.royalKitchens, [tricks])
  assert.deepEqual(third.royalKitchens, [tricks, staples])
  assert.deepEqual(resting(third), staples)
  const final = finish(startMatch({ ...setup('chamberlain', jesters, third), starters: tricks }))
  assert.ok(champion(final))
  assert.deepEqual(loadGame(storeGame(final, false)).game, final)
  assert.throws(() => afterBout(final))
  assert.deepEqual(third.wins, [
    [22, 18],
    [54, 51],
  ])
})

test('a draw and a loss survive reload and retry without replacing the incoming restriction', () => {
  for (const seed of [10, 22]) {
    const first = { seed, wins: [], royalKitchens: [] }
    const open: Starters = ['hush', 'long-fork']
    const won = finish(startMatch({ ...setup('glutton', ['Butchers', 'Jesters'], first), starters: open }))
    const next = afterBout(won)
    const loss = seed === 10
    const pair: Pair = loss ? ['Butchers', 'Cooks'] : ['Butchers', 'Spicers']
    const starters: Starters = loss ? ['thin-slice', 'extra-helping'] : ['saffron', 'hot-sauce']
    const start = startMatch({ ...setup('gullet', pair, next), starters })
    const played = loss
      ? move(move(move(start, { type: 'serve', take: null }), { type: 'eat' }), { type: 'next' })
      : finish(start)
    assert.equal(played.step, 'end')
    assert.deepEqual(
      played.s.diners.map((d) => d.glory),
      loss ? [8, 10] : [75, 75],
    )
    const storage = new Map<string, string>()
    record(
      restore(() => null),
      played,
      (key, raw) => storage.set(key, raw),
    )
    const session = restore((key) => storage.get(key) ?? null)
    const game = session.slots.kitchens!
    assert.deepEqual(game, played)
    assert.throws(() => afterBout(game))
    const draft = prepare(session, 'gullet', game.setup.tour)
    assert.deepEqual(matchFrom(draft, 999), start.setup)
    selectKitchen(draft, 'pair', 'Jesters')
    for (const role of [0, 1] as const) {
      assert.equal(candidate(draft, role, open[role]), undefined)
      selectTechnique(draft, role, open[role])
    }
    const retry = startMatch(matchFrom(draft, 999))
    assert.deepEqual(retry.setup.tour, next)
    assert.deepEqual(resting(retry.setup.tour), open)
    assert.deepEqual(retry.s.cuts, start.s.cuts)
    assert.deepEqual(retry.s.diners[1], start.s.diners[1])
    assert.notDeepEqual(retry.s.diners[0].pair, pair)
    assert.ok(retry.s.diners[0].hand.every((id) => !open.includes(id)))
  }
})

test('a rest has no effect on the rival, provisions, or any subsequent course', () => {
  const original: Tour = { seed: 2, wins: [[12, 10]], royalKitchens: [['skim', 'extra-helping']] }
  const first = setup('gullet', ['Butchers', 'Spicers'], original)
  const retry = { ...first, starters: ['whole-roast', 'saffron'] as Starters }
  const next = startMatch(retry)
  assert.deepEqual(next.s.diners[1].hand, preparation(court.gullet.pair, 'gullet'))
  assert.ok(next.s.diners[1].hand.some((id) => resting(original)!.includes(id)))
  assert.deepEqual(loadGame(storeGame(next, true)).game, next)
  assert.throws(() => startMatch({ ...retry, starters: ['whole-roast', 'extra-helping'] }))
  const classic = { ...retry, tour: { seed: original.seed, wins: original.wins } }
  assert.deepEqual(finish(startMatch(classic)).log, finish(next).log)
  assert.doesNotThrow(() => startMatch({ ...classic, starters: ['whole-roast', 'extra-helping'] }))
  assert.equal(resting(classic.tour), undefined)
})

test('previewing a kitchen never changes the current preparation or a past victory', () => {
  const first = { seed: 10, wins: [], royalKitchens: [] }
  const won = finish(
    startMatch({ ...setup('glutton', ['Butchers', 'Jesters'], first), starters: ['hush', 'long-fork'] }),
  )
  const session = restore(() => null)
  record(session, won, () => {})
  const tour = afterBout(won)
  const draft = prepare(session, 'gullet', tour)
  assert.deepEqual(draft.starters, ['thin-slice', 'extra-helping'])
  const before = matchFrom(draft, 0)
  selectKitchen(draft, 'preview', 'Cooks')
  assert.deepEqual(draft.preview, ['Jesters', 'Cooks'])
  assert.deepEqual(matchFrom(draft, 0), before)
  assert.deepEqual(won.setup.starters, ['hush', 'long-fork'])
  assert.deepEqual(won.setup.pairs[0], ['Butchers', 'Jesters'])
  selectKitchen(draft, 'pair', 'Butchers')
  assert.equal(candidate(draft, 0, 'sleight'), undefined)
  selectKitchen(draft, 'pair', 'Cooks')
  selectTechnique(draft, 1, 'sleight')
  const swap = candidate(draft, 0, 'sleight')!
  assert.equal(swap[0], 'sleight')
  assert.notEqual(swap[1], 'sleight')
  selectTechnique(draft, 0, 'sleight')
  assert.deepEqual(draft.starters, swap)
  assert.deepEqual(startMatch(matchFrom(draft, 0)).s.diners[0].hand, swap)
  assert.deepEqual(resting(tour), ['hush', 'long-fork'])
})

test('a marked card is only a reminder and survives the correct match, not another save', () => {
  const storage = new Map<string, string>()
  const load = () => restore((k) => storage.get(k) ?? null)
  const session = load()
  const first = { seed: 10, wins: [], royalKitchens: [] }
  const draft = prepare(session, 'glutton', first)
  const original = matchFrom(draft, 5)
  draft.marked = draft.starters[1]
  assert.deepEqual(matchFrom(draft, 5), original)
  assert.doesNotThrow(() => startMatch(original))
  const won = finish(
    startMatch({ ...setup('glutton', ['Butchers', 'Jesters'], first), starters: ['hush', 'long-fork'] }),
  )
  session.marked = 'long-fork'
  record(session, won, (k, raw) => storage.set(k, raw))
  const restored = load()
  const retry = prepare(restored, 'glutton', restored.slots.kitchens!.setup.tour)
  assert.equal(retry.marked, 'long-fork')
  assert.equal(retry.reminder, undefined)
  const next = prepare(restored, 'gullet', afterBout(restored.slots.kitchens!))
  assert.equal(next.marked, undefined)
  assert.equal(next.reminder, 'long-fork')
  assert.equal(candidate(next, 1, 'long-fork'), undefined)
  assert.equal(prepare(restored, 'glutton', { ...first }).marked, undefined)
  assert.equal(prepare(restored, 'glutton', { seed: 10, wins: [] }).marked, undefined)
  const settings = [...storage.keys()].find((k) => k.endsWith(':court'))!
  for (const nextGuest of [
    { seed: 8, card: 'long-fork' },
    { seed: 10, card: '__proto__' },
    { seed: 10, card: '<img>' },
  ]) {
    storage.set(settings, JSON.stringify({ nextGuest }))
    assert.equal(load().marked, undefined)
    assert.deepEqual(load().slots.kitchens, won)
  }
})

test('malformed histories and a forbidden technique in either role cannot be loaded', () => {
  const tour: Tour = {
    seed: 42,
    wins: [
      [5, 3],
      [21, 16],
    ],
    royalKitchens: [
      ['hush', 'long-fork'],
      ['stockpot', 'saffron'],
    ],
  }
  const current = setup('chamberlain', ['Butchers', 'Spicers'], tour)
  assert.doesNotThrow(() => startMatch(current))
  for (const invalid of [
    null,
    {},
    true,
    [],
    [['hush', 'long-fork']],
    ...[
      null,
      'marrow',
      ['<img>', 'marrow'],
      ['__proto__', 'marrow'],
      ['sleight', 'sleight'],
      ['marrow', 'skim'],
      ['hush', 'extra-helping'],
      ['skim', 'long-fork'],
      ['saffron', 'marrow', 'hot-sauce'],
    ].map((p) => [['hush', 'long-fork'], p]),
  ]) {
    const setup = { ...current, tour: { ...tour, royalKitchens: invalid as Starters[] } }
    assert.throws(() => startMatch(setup), /Invalid tournament/)
    assert.equal(loadGame(JSON.stringify({ setup, moves: [] })).game.setup.tour, undefined)
  }
  for (const starters of [
    ['saffron', 'extra-helping'],
    ['thin-slice', 'saffron'],
  ] as Starters[])
    assert.throws(() => startMatch({ ...current, starters }), /Invalid tournament/)
})
