// Follow up on the two Gullet comparisons using fresh tournaments. Freeze
// the plans before the first deal. Match one must actually be won. The two
// first-table openings define different populations at the second table.
import assert from 'node:assert/strict'
import type { Rival } from '../src/ai.ts'
import { boutSeed, openingsFor, stages } from '../src/court.ts'
import type { Starters } from '../src/rules.ts'
import { choices, play } from './kitchen-fit.ts'
import { findOpening } from './kitchen-cups.ts'
import { fraction, points } from './kitchen-report.ts'

export const gulletSeed = (i: number) => 820002 + 4 * i
export const gulletRoutes = 8192

const first = findOpening('BJ', 'hush', 'long-fork')
const skim = findOpening('CS', 'skim', 'hot-sauce')
const roast = findOpening('BS', 'whole-roast', 'extra-helping')
const saffron = findOpening('BS', 'saffron', 'extra-helping')
const wager = findOpening('BS', 'thin-slice', 'hot-sauce')
const sleight = findOpening('BJ', 'hush', 'sleight')
const forkFinal = findOpening('CJ', 'skim', 'long-fork')
const sleightFinal = findOpening('CJ', 'skim', 'sleight')

export const schedules = {
  'Current guest': [first, skim, saffron],
  'Save Skim and Hot Sauce': [first, roast, skim],
  'Reverse the same two pairs': [first, skim, roast],
  'Repeat in Classic': [first, skim, skim],
  'Use Fork opening at Gullet': [wager, first, sleightFinal],
  'Save Fork opening for final': [wager, sleight, forkFinal],
} as const
type Route = keyof typeof schedules
const routes = Object.keys(schedules) as Route[]
type Outcome = Record<Route, number>
type Score = [number, number]

function score(seed: number, guest: Rival, option: number): Score {
  const result = play(seed, guest, choices[option]!)
  const [a, b] = result.rounds.at(-1)!.score
  return [a!, b!]
}

// Each value records the number of consecutive wins. Never play a final on
// a lost route. Identical matches are deterministic and can be shared.
export function runGullet(seed: number, deal = score) {
  const guests = stages(seed)
  assert.equal(guests[1], 'gullet')
  const cache = new Map<string, Score>()
  const result = {} as Outcome
  for (const name of routes) {
    const wins: Score[] = []
    let previous: Starters | undefined
    for (const option of schedules[name]) {
      const opening = choices[option]!
      const incoming = name === 'Repeat in Classic' ? undefined : previous
      assert.ok(openingsFor(opening.pair, incoming).some((p) => p.join() === opening.cards.join()))
      const table = wins.length
      const key = table + ',' + option
      if (!cache.has(key)) cache.set(key, deal(boutSeed({ seed, wins }), guests[table]!, option))
      const outcome = cache.get(key)!
      if (outcome[0] <= outcome[1]) break
      wins.push(outcome)
      previous = opening.cards
    }
    result[name] = wins.length
  }
  return result
}

export function followup(rows: Outcome[]) {
  const lines = [
    '# A second test at Gullet’s table',
    '',
    'Play ' +
      rows.length +
      ' new tournaments per plan. Start at seed ' +
      gulletSeed(0) +
      ' and add four through ' +
      gulletSeed(rows.length - 1) +
      ' so the middle guest is always Gullet. A draw or defeat ends the run. There are no retries.',
    '',
    'The first four plans open with Hush and Long Fork. The last two start with Thin Slice and Hot Sauce. Compare plans within the same group. Only the Classic control can repeat consecutive openings.',
    '',
    '| Plan | Reached Gullet | Beat Gullet among arrivals | Won both remaining matches among arrivals | Won all three per start |',
    '|---|---|---|---|---|',
  ]
  for (const name of routes) {
    const pass = (stage: number) => rows.filter((r) => r[name] >= stage).length
    const arrived = pass(1)
    const beaten = pass(2)
    const cleared = pass(3)
    const cells = [
      name,
      fraction(arrived, rows.length),
      fraction(beaten, arrived),
      fraction(cleared, arrived),
      fraction(cleared, rows.length),
    ]
    lines.push('| ' + cells.join(' | ') + ' |')
  }
  lines.push(
    '',
    'Paired differences use percentage points with approximate 95% half-widths. Gains and losses count seeds where only one of the two plans earned the crown.',
    '',
    '| Change | Beat Gullet among arrivals | Win both among arrivals | Win all three per start | Gains | Losses |',
    '|---|---|---|---|---|---|',
  )
  const compare = (a: Route, b: Route) => {
    assert.equal(schedules[a][0], schedules[b][0])
    const arrived = rows.filter((r) => r[a] > 0)
    const delta = (sample: Outcome[], stage: number) =>
      sample.map((r) => Number(r[a] >= stage) - Number(r[b] >= stage))
    const diffs = delta(rows, 3)
    lines.push(
      '| ' +
        [
          a + ' minus ' + b,
          points(delta(arrived, 2)),
          points(delta(arrived, 3)),
          points(diffs),
          diffs.filter((x) => x === 1).length,
          diffs.filter((x) => x === -1).length,
        ].join(' | ') +
        ' |',
    )
  }
  compare('Save Skim and Hot Sauce', 'Current guest')
  compare('Save Skim and Hot Sauce', 'Reverse the same two pairs')
  compare('Save Skim and Hot Sauce', 'Repeat in Classic')
  compare('Save Fork opening for final', 'Use Fork opening at Gullet')
  return lines.join('\n')
}

if (import.meta.main) {
  const rows = []
  for (let i = 0; i < gulletRoutes; i++) {
    rows.push(runGullet(gulletSeed(i)))
    if ((i + 1) % 1024 === 0) console.error('Scored', i + 1, 'Gullet routes of', gulletRoutes)
  }
  console.log(followup(rows))
}
