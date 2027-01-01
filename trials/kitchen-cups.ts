import assert from 'node:assert/strict'
import type { Rival } from '../src/ai.ts'
import { boutSeed, openingsFor, stages, type Tour } from '../src/court.ts'
import type { Starters } from '../src/rules.ts'
import { choices, play, type Fit } from './kitchen-fit.ts'
import { name } from './matches.ts'

export const evaluationBase = 620000
export const seasons = 1024 // per practice cohort
export const fork = 'long-fork'
export const middle = [0, 1, 2, 3].map((seed) => stages(seed)[1]!)
const regimes = ['Classic', 'Rest', 'Plan'] as const
type Regime = (typeof regimes)[number]
export const arms = [false, true].flatMap((jesters) =>
  regimes.map((regime) => ({ jesters, regime, label: (jesters ? 'Jesters · ' : '') + regime })),
)
export const classic = 0,
  current = 1,
  ahead = 2
const holds = (i: number, id: string) => choices[i]!.cards.includes(id)
const disjoint = choices.map((a) => choices.map((b) => !b.cards.some((id) => a.cards.includes(id))))
const allowed = (a: number | undefined, b: number) => a === undefined || disjoint[a]![b]!

// Backwards induction. Everyone has the same table of practice outcomes.
// For each possible winning pair, find the best compatible continuation.
// Rank by the product of smoothed win probabilities (the common denominator
// cancels), then immediate wins, total margin, and finally stable deck order.
export function rank(fit: Fit, path: Rival[], regime: Regime, jesters: boolean) {
  const ranks: number[][] = []
  let future: number[] = []
  for (const guest of path.slice().reverse()) {
    const current = fit[guest]
    const score = current.map(({ wins }, i) => {
      const next = regime === 'Plan' ? ranks[0]?.find((j) => allowed(i, j)) : undefined
      return (wins + 1) * (next === undefined ? 1 : future[next]!)
    })
    const all = choices.map((_, i) => i).filter((i) => !jesters || choices[i]!.pair.includes('Jesters'))
    ranks.unshift(
      all.sort(
        (a, b) =>
          score[b]! - score[a]! ||
          current[b]!.wins - current[a]!.wins ||
          current[b]!.margin - current[a]!.margin,
      ),
    )
    future = score
  }
  return (table: number, incoming?: number) =>
    ranks[table]!.filter((i) => regime === 'Classic' || allowed(incoming, i))
}

export function findOpening(kitchen: string, a: string, b: string) {
  const i = choices.findIndex(({ pair, cards }) => name(pair) === kitchen && cards[0] === a && cards[1] === b)
  assert.ok(i >= 0)
  return i
}
const first = findOpening('BS', 'thin-slice', 'hot-sauce')
const spend = findOpening('BJ', 'hush', fork)
const hold = findOpening('BJ', 'hush', 'sleight')
const saved = findOpening('CJ', 'skim', fork)
const spent = findOpening('CJ', 'skim', 'sleight')

export type Attempt = {
  table: number
  retry: number
  option: number
  win: boolean
  used: string[]
  drawn: string[]
  rested: Starters | undefined
  without: boolean[]
}
export type Run = { attempts: Attempt[]; won: number[]; open: boolean; tempted: boolean; reserved: boolean }
// Learn the strongest fixed A–B–A script by averaging equally over the four
// possible middle guests. No adaptation or second chance in this control.
export function cycle(fit: Fit) {
  let best = -1
  let order: number[] = []
  for (const [i, a] of fit.glutton.entries()) {
    for (const j of choices.keys()) {
      if (!allowed(i, j)) continue
      const center = middle.reduce((s, id) => s + fit[id][j]!.wins + 1, 0)
      const score = (a.wins + 1) * center * (fit.chamberlain[i]!.wins + 1)
      if (score > best) {
        order = [i, j, i]
        best = score
      }
    }
  }
  return order
}

export function simulate(fit: Fit, cohort: number, count = seasons, pooled = fit) {
  // Rankings are fixed before a single evaluation seed is dealt.
  const prepare = (data: Fit) =>
    middle.map((guest) =>
      arms.map(({ regime, jesters }) => rank(data, ['glutton', guest, 'chamberlain'], regime, jesters)),
    )
  const schedules = prepare(fit)
  const familiar = prepare(pooled)
  const fixed = cycle(pooled)
  const seats = middle.map((guest, k) => {
    const planned = schedules[k]![ahead]!
    return { guest, first: planned(0)[0]!, middle: planned(1, first)[0]! }
  })
  const results = []
  for (let i = 0; i < count; i++) {
    const seed = evaluationBase + cohort * seasons + i
    const guests = stages(seed)
    const tableIndex = middle.indexOf(guests[1]!)
    const cache = new Map<string, ReturnType<typeof play>>()
    function resolve(table: number, option: number, omit?: string) {
      const key = [table, option, omit].join()
      if (!cache.has(key)) {
        const tour: Tour = { seed, wins: Array.from({ length: table }, () => [1, 0]) }
        cache.set(key, play(boutSeed(tour), guests[table]!, choices[option]!, omit))
      }
      return cache.get(key)!
    }
    const tournament = (schedule: (typeof schedules)[number], arm: number, measureUse = false) => {
      const { regime, jesters } = arms[arm]!
      const plan = schedule[arm]!
      const now = schedule[current + (jesters ? regimes.length : 0)]!
      const run: Run = { attempts: [], won: [], open: false, tempted: false, reserved: false }
      for (let table = 0; table < 3; table++) {
        const last = run.won.at(-1)
        const blocked = regime === 'Classic' ? undefined : last
        const rested = blocked === undefined ? undefined : choices[blocked]!.cards
        const ranked = plan(table, blocked)
        if (table === 1 && regime !== 'Classic') {
          run.open = ranked.some((c) => holds(c, fork))
          run.tempted = holds(now(table, blocked)[0]!, fork)
          run.reserved = run.tempted && !holds(ranked[0]!, fork) && holds(plan(2, ranked[0]!)[0]!, fork)
        }
        // Two retries on the same deal. A failed attempt never updates blocked.
        for (let retry = 0; retry <= 2; retry++) {
          const option = ranked[retry]!
          const { pair, cards } = choices[option]!
          assert.ok(openingsFor(pair, rested).some((p) => p.join() === cards.join()))
          const game = resolve(table, option)
          const used = game.rounds.flatMap((r) => r.diners[0]!.card ?? [])
          const drawn = game.cards[0]!.filter((id) => rested?.includes(id))
          // Passing on a guaranteed card keeps the deck and deal unchanged.
          // These counterfactuals never inform the tournament or its retries.
          const without = measureUse
            ? cards.map((id) => (used.includes(id) ? resolve(table, option, id).diff > 0 : game.diff > 0))
            : []
          run.attempts.push({ table, retry, option, win: game.diff > 0, used, drawn, rested, without })
          if (game.diff > 0) {
            run.won.push(option)
            break
          }
        }
        if (run.won.length === table) break
      }
      return run
    }
    const runs = arms.map((_, arm) => tournament(schedules[tableIndex]!, arm, arm === ahead))
    // A matched two-table crossover. Exactly the same four techniques and
    // kitchens on both paths. Only the table receiving the Fork changes.
    const wins = (table: number, option: number) => resolve(table, option).diff > 0
    const crossover = {
      first: wins(0, first),
      spend: wins(1, spend),
      hold: wins(1, hold),
      saved: wins(2, saved),
      spent: wins(2, spent),
    }
    const menu = familiar[tableIndex]!
    const experienced = regimes.map((_, arm) => tournament(menu, arm))
    // Enter the middle with Hush and Long Fork resting. Resolve the final
    // even on a middle loss to measure the trade separately at both tables.
    const exercise = [current, ahead].map((arm) => {
      const choose = menu[arm]!
      const a = choose(1, spend)[0]!
      const b = choose(2, a)[0]!
      return { a, b, middle: wins(1, a), final: wins(2, b) }
    })
    const repeated = fixed.every((option, table) => wins(table, option))
    results.push({ seed, middle: guests[1]!, runs, crossover, experienced, exercise, repeated })
  }
  return { seats, results, fixed }
}
export type Panel = ReturnType<typeof simulate>
