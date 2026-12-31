/** Isolate the split itself. Both seats pass on techniques in these positions. */
import assert from 'node:assert/strict'
import { choose } from '../src/ai.ts'
import {
  canWake,
  divide,
  drinks,
  eat,
  initial,
  meal,
  pantry,
  plate,
  splits,
  stock,
  type Cut,
  type Diner,
  type Pair,
  type Seat,
  type State,
} from '../src/rules.ts'

const sample: Pair = ['Butchers', 'Cooks']
export const other = (i: Seat): Seat => (i === 0 ? 1 : 0)
export const seats: Seat[] = [0, 1]
export const meat = (cuts: Cut[]) => cuts.reduce((n, cut) => n + cut.meat, 0)
const digits = (s: number[]) => s.map((i) => i + 1).join('')

/** Maximize final glory, with all unspent pairs cashed for 3 each.
 * The variant allows fresh bones to fund appetite on the same platter. */
export function payout(d: Diner, cuts: Cut[], instant = false) {
  const all = { ...d, bones: d.bones + cuts.reduce((n, c) => n + c.bones, 0) }
  const ready = instant ? all : d
  // Delaying glory drinks until cash-out never costs points on course six.
  const values = Array.from(
    { length: stock(ready) + 1 },
    (_, appetite) => meal(ready, cuts, { appetite, glory: 0 }).gain + 3 * (stock(all) - appetite),
  )
  return Math.max(...values)
}

function options(s: State, first = false, instant = false) {
  return splits.map((split) => {
    const state = divide(s, split)
    const allocated = (i: Seat) => {
      const my = plate(state, i)
      const rival = plate(state, other(i))
      const mine = payout(s.diners[0], my, instant)
      const theirs = payout(s.diners[1], rival, instant)
      return { mine, theirs, margin: mine - theirs, gap: meat(my) - meat(rival) }
    }
    // Labels always refer to the table player's portion, even if priority flips.
    const takeA = allocated(1),
      takeB = allocated(0)
    const bestA = first ? takeA.margin > takeB.margin : takeA.margin < takeB.margin
    return {
      split,
      gap: Math.abs(takeA.gap),
      takeA,
      takeB,
      outcome: bestA ? takeA : takeB,
      alternative: bestA ? takeB : takeA,
    }
  })
}

type Rows = ReturnType<typeof options>
const best = (rows: Rows) => Math.max(...rows.map((r) => r.outcome.margin))
function balanced(rows: Rows) {
  const minGap = Math.min(...rows.map((r) => r.gap))
  return rows.filter((r) => r.gap === minGap)
}
function forcedChange(a: Rows, b: Rows) {
  const aMax = best(a),
    bMax = best(b)
  return !a.some((r, i) => r.outcome.margin === aMax && b[i]!.outcome.margin === bMax)
}

function witness(s: State, rows: Rows) {
  const out = [
    '### Example with all ten divisions',
    '',
    'Cuts are numbered in deal order. Each triple gives meat / bones / spice.',
    '',
    ...s.cuts.map((c, i) => `${i + 1}. ${c.name}  ·  ${c.meat} / ${c.bones} / ${c.spice}`),
    '',
    'Both score columns give carver / chooser. The chooser minimizes carver margin. A has two cuts and B has three. For example, 23 means cuts 2 and 3.',
    '',
    '| A | B | Meat A / B | Chooser takes A | Chooser takes B | Pick | Carver margin |',
    '|---|---|---|---|---|---|---|',
  ]
  for (const r of rows) {
    const a = r.split,
      b = s.cuts.map((_, i) => i).filter((i) => !a.includes(i))
    const aMeat = meat(a.map((i) => s.cuts[i]!))
    const bMeat = meat(b.map((i) => s.cuts[i]!))
    const { takeA, takeB, outcome } = r
    const pick = takeA.margin === takeB.margin ? 'Tie' : outcome === takeA ? 'A' : 'B'
    out.push(
      `| ${digits(a)} | ${digits(b)} | ${aMeat} / ${bMeat} | ${takeA.mine} / ${takeA.theirs} | ${takeB.mine} / ${takeB.theirs} | ${pick} | ${outcome.margin} |`,
    )
  }
  return out
}

/** Carver has no stock and therefore only one way to eat. Can the chooser
 * choose a platter, take the lead AND pay to end, all on this course? */
function threat(s: State) {
  const orders = drinks(s.diners[1])
  const failures = splits.map((split) => {
    const deal = divide(s, split)
    return seats.some((side) =>
      orders.some((order) => {
        const after = eat(deal, side, [{ appetite: 0, glory: 0 }, order])
        return after.diners[1].glory > after.diners[0].glory && canWake(after, 1)
      }),
    )
  })
  return failures.filter(Boolean).length
}

function snapshot(s: State, carverBroth: number, chooserBroth: number, lead = 0): State {
  return {
    ...s,
    course: 6,
    next: null,
    diners: [
      { ...s.diners[0], hand: [], bones: 0, broth: carverBroth, glory: 32 },
      { ...s.diners[1], hand: [], bones: 1, broth: chooserBroth, glory: 32 + lead },
    ],
  }
}

export function* groups(pool: Cut[], n: number): Generator<Cut[]> {
  if (!n) {
    yield []
    return
  }
  for (let i = 0; i <= pool.length - n; ++i) {
    for (const rest of groups(pool.slice(i + 1), n - 1)) yield [pool[i]!, ...rest]
  }
}

// Hold the forecast constant and switch only the chooser's personality.
// Then solve the final split exactly for each compatible continuation.
function habit(template: State, deals: Cut[][]) {
  const preview = pantry.find((c) => c.name === 'Haunch')!
  const endings = deals.filter((cuts) => cuts.includes(preview))
  const empty = snapshot(template, 0, 0)
  empty.diners[1].bones = 0
  const blank = { appetite: 0, glory: 0 }
  let changed = 0,
    helped = 0,
    hurt = 0,
    wins = 0,
    losses = 0
  for (const cuts of deals) {
    for (const split of splits) {
      const s = divide({ ...empty, cuts, course: 5, next: preview }, split)
      const gullet = choose(s).side
      const planner = choose(s, { strategy: 'planner' }).side
      if (gullet === planner) continue
      changed++
      const after = (side: Seat) => eat(s, other(side), [blank, blank])
      const g = after(gullet),
        p = after(planner)
      for (const state of [g, p]) {
        assert.ok(!canWake(state, 0) && !canWake(state, 1))
      }
      for (const last of endings) {
        function margin({ diners: [me, them] }: State) {
          // The rival is now the carver. The solver labels the carver seat 0.
          const final = { ...empty, cuts: last, diners: [them, me] as [Diner, Diner] }
          return me.glory - them.glory - best(options(final))
        }
        const a = margin(g),
          b = margin(p)
        if (a > b) helped++
        if (a < b) hurt++
        if (a > 0 && b < 0) wins++
        if (a < 0 && b > 0) losses++
      }
    }
  }
  return [
    '## Exploiting the hoarding habit',
    '',
    `Course five starts tied with empty stores, no techniques and a Haunch forecast. Gullet and the planner made different picks on ${changed} of ${deals.length * splits.length} offers. Neither side could wake on any of these changed picks. After swapping roles, we solved the final split and drinks for both sides on each of the ${endings.length} possible final deals with a Haunch.`,
    '',
    `Across ${changed * endings.length} continuations of those offers, Gullet’s choice raised the original carver’s margin in ${helped} and lowered it in ${hurt}. It turned ${wins} outright losses into wins and ${losses} outright wins into losses. These counts describe options within a controlled puzzle.`,
  ]
}

export function probes(): string[] {
  const deals = [...groups(pantry, 5)]
  const n = deals.length
  assert.equal(new Set(splits.map(digits)).size, 10)
  const output = [
    '## Final course with no techniques',
    '',
    `Used all ${n} distinct five-cut combinations in the pantry as controlled final-course puzzles. Glory starts tied. The carver has one broth, the chooser has one bone. Both pick and drink to maximize their final margin. Counted all ten divisions per deal, giving any tie among the most meat-balanced splits to the carver.`,
    '',
  ]
  let worse = 0,
    cost = 0,
    bait = 0,
    equal = 0,
    instantEqual = 0
  let firstChange = 0,
    change = 0,
    reverseChange = 0,
    bone = 0,
    reverseBone = 0
  let sampleRows: string[] = []
  let strictSample = false
  const pressures = [-2, 0, 2].map((lead) => ({
    lead,
    held: 0,
    cashed: 0,
    avoid: 0,
    avoidCashed: 0,
    all: 0,
    allCashed: 0,
  }))
  const template = initial(1, [sample, sample])
  for (const cuts of deals) {
    const s = { ...template, cuts }
    const final = snapshot(s, 1, 0)
    const rows = options(final),
      score = best(rows),
      base = best(balanced(rows))
    const early = options(final, false, true)
    const first = options(final, true)
    const extra = snapshot(s, 1, 1)
    const empty = snapshot(s, 1, 0)
    empty.diners[1].bones = 0
    const same = (rs: Rows) => rs.every((r) => r.outcome.margin === rs[0]!.outcome.margin)
    if (same(rows)) equal++
    if (same(early)) instantEqual++
    if (forcedChange(rows, first)) firstChange++
    if (forcedChange(rows, options(extra))) change++
    if (forcedChange(first, options(extra, true))) reverseChange++
    if (forcedChange(rows, options(empty))) bone++
    if (forcedChange(first, options(empty, true))) reverseBone++
    if (score > base) {
      worse++
      cost += score - base
      const lure = rows.find(
        ({ outcome: x, alternative: y }) =>
          x.margin === score && x.gap < 0 && x.margin < y.margin && x.theirs > y.theirs,
      )
      if (lure) {
        bait++
        const strict = lure.outcome.mine > lure.alternative.mine && score > 0 && base <= 0
        if (!sampleRows.length || (strict && !strictSample)) {
          strictSample = strict
          sampleRows = witness(final, rows)
        }
      }
    }
    for (const p of pressures) {
      const held = threat({ ...snapshot(s, 0, 1, p.lead), course: 5, next: s.next })
      const cashed = threat({ ...snapshot(s, 0, 0, p.lead + 3), course: 5, next: s.next })
      p.held += held
      p.cashed += cashed
      if (held === 10) p.all++
      else if (held > 0) p.avoid++
      if (cashed === 10) p.allCashed++
      else if (cashed > 0) p.avoidCashed++
    }
  }
  output.push(
    `- The best balanced split attained the optimum in ${n - worse}/${n} deals. In the other ${worse}, balancing cost ${(cost / worse).toFixed(2)} points of margin on average.`,
    `- In ${bait}/${n}, an optimal split beat every balanced split while giving the carver less raw meat. The chooser strictly preferred the bigger portion by both personal points and margin.`,
    `- All ten divisions gave the same margin in ${equal}/${n} deals. Allowing instant use of fresh bones for appetite gave ${instantEqual}/${n}.`,
    `- Switching who picks first left no common optimal division in ${firstChange}/${n} deals.`,
    `- Giving the chooser one extra broth left no common optimal division in ${change}/${n} deals under ordinary rules and ${reverseChange}/${n} with the carver picking first.`,
    `- Removing the chooser’s loose bone left no common optimal division in ${bone}/${n} deals under ordinary rules and ${reverseBone}/${n} with the carver picking first.`,
    '',
    ...sampleRows,
    '',
    '## Can the chooser force an immediate win?',
    '',
    'Same deals, now on course five. The carver has no reserves. The chooser has one bone plus either a held broth or the three points for drinking it earlier. For each split we try both choices and every legal drink. A threat requires a strict lead after eating and enough stock to wake the king. “Avoidable” counts deals with some safe and some losing splits. “Forced” counts deals where every split loses.',
    '',
    '| Initial chooser lead before cash | Reserve | Threats / ' +
      10 * n +
      ' splits | Avoidable / ' +
      n +
      ' deals | Forced / ' +
      n +
      ' deals |',
    '|---|---|---|---|---|',
  )
  for (const p of pressures) {
    output.push(
      `| ${p.lead} | Held | ${p.held} | ${p.avoid} | ${p.all} |`,
      `| ${p.lead} | Cashed | ${p.cashed} | ${p.avoidCashed} | ${p.allCashed} |`,
    )
  }
  return output.concat('', habit(template, deals))
}
