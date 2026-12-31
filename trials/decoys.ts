// A deliberately small information set. Everybody passes on techniques.
// Carver and chooser start level on course five. A Haunch is forecast, but
// the other four cuts of the final deal are still hidden.
import { choose, order, wake, type Rival } from '../src/ai.ts'
import { divide, eat, initial, pantry, plate, splits, type Diner, type State } from '../src/rules.ts'
import { groups, other, payout } from './probes.ts'

const menus = [...groups(pantry, 5)]
const haunch = pantry.find((c) => c.name === 'Haunch')!
const endings = menus.filter((cuts) => cuts.includes(haunch))
const template = initial(1, [
  ['Butchers', 'Cooks'],
  ['Butchers', 'Cooks'],
])
const cache = new Map<string, number[]>()

// Now the rival carves. For each possible menu minimize the player's best
// available margin. All final meal orders are resolved optimally. No other
// cards or cash remain, so this depends only on the two bone totals.
function finish([me, rival]: [Diner, Diner]) {
  const key = [me.bones, rival.bones].join('/')
  const prior = cache.get(key)
  if (prior) return prior
  const scores = endings.map((cuts) =>
    Math.min(
      ...splits.map((split) => {
        const s = divide({ ...template, cuts }, split)
        const a = plate(s, 0),
          b = plate(s, 1)
        return Math.max(payout(me, a) - payout(rival, b), payout(me, b) - payout(rival, a))
      }),
    ),
  )
  cache.set(key, scores)
  return scores
}

function response(s: State, strategy: Rival, habit: number) {
  const options = { strategy, habit }
  const { side } = choose(s, options)
  const mine = other(side)
  const drink = order(s, 1, side, options)
  const after = eat(s, mine, [order(s, 0, mine, { strategy: 'planner' }), drink])
  const gap = after.diners[0].glory - after.diners[1].glory
  const closed = wake(after, 0) || wake(after, 1, options)
  // Use integers throughout: two for a win, one for a draw.
  const points = closed
    ? (1 + Math.sign(gap)) * endings.length
    : finish(after.diners).reduce((total, n) => total + Math.sign(gap + n) + 1, 0)
  return { side, points, drink }
}

function best<T extends { points: number }>(rows: T[]) {
  const high = Math.max(...rows.map((r) => r.points))
  return rows.filter((r) => r.points === high)
}

// Break every tie between the neutral optimums in favor of the player who
// ignores personality. A benefit therefore requires disjoint optimal sets.
export function decoys(strategy: Rival) {
  const scale = 2 * endings.length
  let changed = 0,
    half = 0,
    improved = 0,
    gain = 0
  const examples = []
  for (const bones of [0, 1, 2, 3]) {
    for (const cuts of menus) {
      const rows = splits.map((split) => {
        const s = divide({ ...template, cuts, next: haunch, course: 5 }, split)
        s.diners = [
          { ...s.diners[0], bones, hand: [] },
          { ...s.diners[1], bones, hand: [] },
        ]
        const off = response(s, strategy, 0)
        const on = response(s, strategy, 1)
        if (response(s, strategy, 0.5).side !== off.side) half++
        if (on.side !== off.side) changed++
        return { s, on, off, points: off.points }
      })
      const guide = best(rows.map((r) => ({ ...r, points: r.on.points })))
      const blind = best(best(rows).map((r) => ({ ...r, points: r.on.points })))[0]!
      const difference = guide[0]!.points - blind.points
      if (!difference) continue
      improved++
      gain += difference
      const example = guide.find((r) => r.on.side !== r.off.side && r.on.points > r.off.points)
      if (!example) continue
      const plates = (s: State) =>
        [plate(s, 0), plate(s, 1)].map((cuts) => cuts.map((c) => c.name).join(' + '))
      examples.push({
        bones,
        split: plates(example.s),
        on: example.on,
        off: example.off,
        blind: plates(blind.s)[0],
        got: blind.on,
        difference,
      })
    }
  }
  const count = menus.length * 4
  return {
    strategy,
    half,
    changed,
    improved,
    count,
    scale,
    meanGain: gain / (count * scale),
    examples: examples.sort((a, b) => b.difference - a.difference),
  }
}
