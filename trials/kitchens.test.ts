import assert from 'node:assert/strict'
import test from 'node:test'
import { rivals, type Rival } from '../src/ai.ts'
import { afterBout, boutSeed, champion, court, stages, wager, type Tour } from '../src/court.ts'
import { move, startMatch } from '../src/game.ts'
import { choices, play, pool, type Fit, type Opening } from './kitchen-fit.ts'
import { arms, classic, current, cycle, findOpening, rank, simulate } from './kitchen-cups.ts'

function practiceTable() {
  const fit = {} as Fit
  for (const [r, guest] of rivals.entries()) {
    fit[guest] = choices.map((_, i) => ({ wins: (i * (r + 7) + r) % 31, margin: 75 - i }))
  }
  return fit
}
const compatible = (a: number, b: number) =>
  choices[a]!.cards.every((card) => !choices[b]!.cards.includes(card))

test('the planner matches an exhaustive search over three tables with the same practice data', () => {
  const fit = practiceTable()
  const path = stages(2)
  assert.equal(choices.length, 75)
  assert.equal(new Set(choices.map((x) => x.cards.join())).size, 53)
  assert.equal(new Set(choices.map((x) => x.pair.join())).size, 6)
  const probabilityWeight = (guest: Rival, i: number) => fit[guest][i]!.wins + 1
  const score = (a: number, b: number, c: number) =>
    probabilityWeight('glutton', a) * probabilityWeight('gullet', b) * probabilityWeight('chamberlain', c)
  let best = 0
  for (const a of choices.keys())
    for (const b of choices.keys()) {
      if (!compatible(a, b)) continue
      for (const c of choices.keys()) if (compatible(b, c)) best = Math.max(best, score(a, b, c))
    }
  const plan = rank(fit, path, 'Plan', false)
  const a = plan(0)[0]!
  const b = plan(1, a)[0]!
  const c = plan(2, b)[0]!
  assert.equal(score(a, b, c), best)
  const [one, two, three] = cycle(fit)
  assert.equal(one, three)
  assert.ok(compatible(one!, two!))
  assert.ok(plan(2, two).includes(one!))
  const combined = pool([fit, fit])
  for (const guest of rivals)
    assert.deepEqual(
      combined[guest],
      fit[guest].map(({ wins, margin }) => ({ wins: 2 * wins, margin: 2 * margin })),
    )
})

test('a useful reservation has to beat both spending now and playing a weaker final', () => {
  const fit = practiceTable()
  const path = stages(2)
  const first = findOpening('BS', 'thin-slice', 'hot-sauce')
  const spend = findOpening('BJ', 'hush', 'long-fork')
  const hold = findOpening('BJ', 'hush', 'sleight')
  const saved = findOpening('CJ', 'skim', 'long-fork')
  fit.gullet[spend]!.wins = 75
  fit.gullet[hold]!.wins = 60
  fit.chamberlain[saved]!.wins = 90
  const now = rank(fit, path, 'Rest', false)
  const plan = rank(fit, path, 'Plan', false)
  assert.equal(now(1, first)[0], spend)
  assert.equal(plan(1, first)[0], hold)
  assert.equal(plan(2, hold)[0], saved)
  assert.ok(!plan(2, spend).includes(saved))
  assert.ok(rank(fit, path, 'Classic', false)(2, spend).includes(saved))
  fit.gullet[hold]!.wins = 1
  fit.chamberlain[saved]!.wins = 1
  assert.equal(rank(fit, path, 'Plan', false)(1, first)[0], spend)
})

test('matched cups replay on four routes with equal retries and no restriction from a failed attempt', () => {
  const fit = practiceTable()
  const panel = simulate(fit, 0, 4)
  assert.deepEqual(simulate(fit, 0, 4), panel)
  assert.equal(new Set(panel.results.map((run) => run.middle)).size, 4)
  let retryCount = 0
  for (const { seed, middle, runs } of panel.results) {
    assert.equal(middle, stages(seed)[1])
    assert.deepEqual(runs[classic]!.attempts[0], runs[current]!.attempts[0])
    for (const [index, run] of runs.entries()) {
      const { jesters, regime } = arms[index]!
      const wins: number[] = []
      let tried: number[] = []
      for (const attempt of run.attempts) {
        assert.equal(attempt.table, wins.length)
        assert.equal(attempt.retry, tried.length)
        assert.ok(attempt.retry <= 2)
        if (attempt.retry) retryCount++
        const prior = wins.at(-1)
        const blocked = regime !== 'Classic' && prior !== undefined ? choices[prior]!.cards : undefined
        assert.deepEqual(attempt.rested, blocked)
        const opening = choices[attempt.option]!
        if (jesters) assert.ok(opening.pair.includes('Jesters'))
        assert.ok(!opening.cards.some((id) => blocked?.includes(id)))
        assert.ok(!tried.includes(attempt.option))
        assert.ok(attempt.drawn.every((id) => blocked?.includes(id)))
        if (attempt.win) {
          wins.push(attempt.option)
          tried = []
        } else tried.push(attempt.option)
      }
      assert.deepEqual(wins, run.won)
      assert.ok(wins.length === 3 || tried.length === 3)
    }
  }
  assert.ok(retryCount > 0)
})

test('both lines of the Long Fork wager replay through the phone game and ordinary draws', () => {
  // Translate the simulated reader's decisions into the same inputs as taps on
  // the phone. The actual rival, drinks, wake and draw code run independently.
  function replay(tour: Tour, opening: Opening) {
    const rival = stages(tour.seed)[tour.wins.length]!
    const seed = boutSeed(tour)
    let g = startMatch({
      seed,
      tour,
      rival,
      habit: 1,
      pairs: [opening.pair, court[rival].pair],
      starters: opening.cards,
    })
    for (const r of play(seed, rival, opening).rounds) {
      const me = r.diners[0]!
      if (r.carver === 0) {
        const a = r.split.split(' + ')
        const split = g.s.cuts.flatMap((c, i) => (a.includes(c.name) ? [i] : []))
        g = move(g, { type: 'swap', split })
      }
      if (me.card) g = move(g, { type: 'tech', action: { id: me.card, targets: me.targets! } })
      g = move(g, { type: 'serve', take: r.carver === 0 ? null : r.firstSide === 'A' ? 0 : 1 })
      g = move(g, { type: 'drink', drink: { appetite: me.appetite, glory: me.cash } })
      g = move(g, { type: 'eat' })
      if (g.step === 'result') g = move(g, { type: r.wake === 0 ? 'wake' : 'next' })
      assert.deepEqual(
        g.s.diners.map((d) => d.glory),
        r.score,
      )
    }
    assert.equal(g.step, 'end')
    return g
  }
  const first = replay(
    { seed: wager.seed, wins: [], royalKitchens: [] },
    { pair: wager.pair, cards: wager.starters },
  )
  assert.deepEqual(
    first.s.diners.map((d) => d.glory),
    [12, 10],
  )
  assert.equal(first.s.wake, 0)
  const start = first.log[0]!
  assert.deepEqual(
    start.original.split.map((i) => start.original.cuts[i]!.name),
    ['Wing', 'Shank'],
  )
  assert.equal(start.orders[0].appetite, 1)
  for (const save of [true, false]) {
    const middle = replay(afterBout(first), {
      pair: ['Butchers', 'Jesters'],
      cards: ['hush', save ? 'sleight' : 'long-fork'],
    })
    assert.deepEqual(
      middle.s.diners.map((d) => d.glory),
      save ? [79, 76] : [79, 72],
    )
    if (save) assert.equal(middle.log[5]!.served.played[0]?.id, 'long-fork')
    const final = replay(afterBout(middle), {
      pair: ['Cooks', 'Jesters'],
      cards: ['skim', save ? 'long-fork' : 'sleight'],
    })
    assert.deepEqual(
      final.s.diners.map((d) => d.glory),
      save ? [66, 65] : [40, 42],
    )
    assert.equal(champion(final), save)
  }
})
