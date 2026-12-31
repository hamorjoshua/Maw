// Each decision uses the current deal, public ledgers and the acting hand only.
// A split belongs to the carver. A side always identifies a platter, not a player.
import {
  actions,
  canWake,
  deck,
  divide,
  drinks,
  meal,
  plate,
  splits,
  stock,
  use,
  type Action,
  type Diner,
  type Drink,
  type Meal,
  type Seat,
  type State,
} from './rules.ts'

export type Strategy = 'random' | 'balanced' | 'greedy' | 'reader' | 'planner' | 'gullet'
export type Options = {
  strategy?: Strategy
  /** Research variant. The table player still acts, but the carver gets first pick. */
  firstPick?: boolean
}
export type Offer = { split: number[]; action: Action | null; expected: Seat; value: number; reason: string }
export type Choice = { action: Action | null; side: Seat; value: number; reason: string }

const other = (i: Seat): Seat => (i === 0 ? 1 : 0)
const immediate = (strategy: Strategy) => strategy === 'greedy' || strategy === 'balanced'
const first = (s: State, options: Options) => (options.firstPick ? s.carver : other(s.carver))

// No seed or future pantry access. Share the same hidden-hand samples across
// all ten splits. The random baseline gets a fresh stream at each decision.
function stream(s: State, seat: Seat, phase: 'sample' | 'split' | 'reply' | 'pick' | 'drink' | 'wake') {
  const salt = { sample: 0, split: 1, reply: 2, pick: 3, drink: 4, wake: 5 }[phase]
  let x = (s.course * 13 + seat + 1 + salt * 2) * 31
  for (const c of s.cuts) x = (Math.imul(x, 16777619) ^ (c.meat * 64 + c.spice * 8 + c.bones)) >>> 0
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0
    return x / 4294967296
  }
}

function sampleHands(s: State): string[][] {
  const d = s.diners[other(s.carver)]
  const n = d.spent.length + d.hand.length
  const random = stream(s, s.carver, 'sample')
  const hands: string[][] = []
  // Reject draws that could not have supported the visible plays. The i-th
  // technique needed to be available by the time it was spent. Exact earlier
  // turn numbers aren't stored, so use its latest possible course.
  for (let i = 0; i < 128 && hands.length < 2 && d.hand.length; i++) {
    const drawn = deck(d.pair, Math.floor(random() * 4294967296)).slice(0, n)
    if (d.spent.every((id, j) => drawn.slice(0, n - d.spent.length + j + 1).includes(id))) {
      hands.push(drawn.filter((id) => !d.spent.includes(id)))
    }
  }
  return hands
}

// Two bounds on a diner's glory after this course. Spending a bowl on TWO
// extra bites scores four, a one-point improvement over drinking for three.
// Fresh bones count toward waking but can never increase this meal's capacity.
function dinner(d: Diner, state: State, m: Meal) {
  const bowls = stock(d)
  const bones = (d.bones % 2) + m.bones
  const fresh = Math.floor(bones / 2)
  const full = Math.min(bowls, Math.floor(m.spoil / 2))
  const raw = d.glory + m.gain + 3 * bowls
  const cash = raw + full
  const reserve = Math.max(0, 2 - fresh)
  const close =
    state.course === 6 || bowls < reserve ? -Infinity : raw + Math.min(full, bowls - reserve) - 3 * reserve
  return { m, bowls, bones, fresh, full, cash, reserve, close }
}
type Dinner = ReturnType<typeof dinner>

function serving(s: State, seat: Seat, side: Seat) {
  return dinner(s.diners[seat], s, meal(s.diners[seat], plate(s, side)))
}

function plan(a: Dinner, b: Dinner, strategy: Strategy, state: State): Drink {
  let hold = 0
  if (!immediate(strategy) && state.course < 6) {
    if (a.close > b.cash) hold = a.reserve
    else {
      // A guaranteed closing win takes precedence over any personality trait.
      // Otherwise keep room to stretch the next course, unless that lets the
      // rival serve the king while ahead. Gullet saves a second bowl too.
      const large = state.next && state.next.meat - state.next.spice >= 4
      const safe = Math.floor((a.cash - b.close) / 3)
      const target = strategy === 'gullet' ? 2 : Number(large)
      hold = Math.max(0, Math.min(a.bowls, safe, target - a.fresh))
      if (strategy !== 'gullet') hold = Math.min(hold, a.bowls - a.full)
      while (hold && a.cash - 3 * hold - Math.max(0, a.full - (a.bowls - hold)) < b.close) hold--
    }
  }
  const appetite = Math.min(a.full, a.bowls - hold)
  return { appetite, glory: a.bowls - hold - appetite }
}

export function order(s: State, seat: Seat, side: Seat, options: Options = {}): Drink {
  const strategy = options.strategy ?? 'gullet'
  if (strategy === 'random') {
    const list = drinks(s.diners[seat])
    return list[Math.floor(stream(s, seat, 'drink')() * list.length)]!
  }
  return plan(serving(s, seat, side), serving(s, other(seat), other(side)), strategy, s)
}

export function wake(s: State, seat: Seat, options: Options = {}): boolean {
  if (!canWake(s, seat)) return false
  if (options.strategy === 'random') return stream(s, seat, 'wake')() < 0.5
  return s.diners[seat].glory > s.diners[other(seat)].glory
}

// Estimate carry-over in glory units. The loose bone loses its value at the
// closing bell. A bowl has extra option value before a big joint. Gullet also
// overvalues completing the pair, so a bony decoy can cost him real points.
function worth(a: Dinner, b: Dinner, strategy: Strategy, s: State): number {
  if (s.course === 6) return a.cash + 3 * a.fresh
  const drink = plan(a, b, strategy, s)
  const saved = a.bowls - drink.appetite - drink.glory + a.fresh
  const flexible = saved > 0 && s.next && s.next.meat - s.next.spice >= 4
  const hoard = strategy === 'gullet' ? Math.min(4, saved * 2 + (a.bones % 2)) * 0.9 : 0
  return a.cash + (drink.appetite - a.full) + 3 * a.fresh + 1.5 * (a.bones % 2) + (flexible ? 0.6 : 0) + hoard
}

function utility(a: Dinner, b: Dinner, strategy: Strategy, state: State) {
  if (immediate(strategy)) return a.cash + (state.course === 6 ? 3 * a.fresh : 0)
  if (a.close > b.cash) return 100 + a.close - b.cash
  if (b.close > a.cash) return -100 + a.cash - b.close
  const us = worth(a, b, strategy, state)
  const them = worth(b, a, 'reader', state)
  const margin = us - them
  if (state.course === 6) return Math.sign(margin) * 100 + margin
  return margin
}

type Outcome = { side: Seat; carver: number; table: number }
function bestSide(s: State, knife: Strategy, table: Strategy, firstPick: boolean): Outcome {
  // Both ogres start with four appetite, so the unboosted meals are reusable.
  const small = meal(s.diners[0], plate(s, 0))
  const large = meal(s.diners[0], plate(s, 1))
  function outcome(side: Seat, mine: Meal, theirs: Meal): Outcome {
    const c = dinner(s.diners[s.carver], s, firstPick ? mine : theirs)
    const t = dinner(s.diners[other(s.carver)], s, firstPick ? theirs : mine)
    return { side, carver: utility(c, t, knife, s), table: utility(t, c, table, s) }
  }
  const a = outcome(0, small, large)
  const b = outcome(1, large, small)
  return (firstPick ? a.carver >= b.carver : a.table >= b.table) ? a : b
}

export function pick(s: State, options: Options = {}): Seat {
  const strategy = options.strategy ?? 'gullet'
  if (strategy === 'random') return stream(s, first(s, options), 'pick')() < 0.5 ? 0 : 1
  return bestSide(s, strategy, strategy, !!options.firstPick).side
}

// A fraction of a point for retaining a card playable on a later course.
// Enumerate passing first, so identical outcomes never waste a technique.
function reserve(s: State, action: Action | null) {
  return action && s.course < 6 ? 0.35 : 0
}
function reply(s: State, knife: Strategy, table: Strategy, firstPick: boolean, pass?: Outcome) {
  let best = pass ?? bestSide(s, knife, table, firstPick)
  let chosen: Action | null = null
  const seat = other(s.carver)
  // No more techniques after this one. For an additive effect only the
  // destination platter matters. Evaluate its first legal representative.
  const left = s.split[0]!
  const right = s.cuts.findIndex((_, i) => !s.split.includes(i))
  for (const move of actions(s, seat)) {
    if (
      move.id === 'saffron' ||
      move.id === 'hot-sauce' ||
      move.id === 'extra-helping' ||
      move.id === 'marrow' ||
      move.id === 'sleight'
    ) {
      const dest = move.targets.at(-1)!
      if (dest !== left && dest !== right) continue
      if (move.id === 'sleight' && s.split.includes(move.targets[0]!) === s.split.includes(dest)) continue
    }
    const trial = bestSide(use(s, seat, move), knife, table, firstPick)
    trial.table -= reserve(s, move)
    if (trial.table > best.table) {
      best = trial
      chosen = move
    }
  }
  return { ...best, action: chosen }
}

// Speak about the actual allocation rather than the unknown hand samples.
function tell(s: State, seat: Seat, side: Seat, strategy: Strategy) {
  const a = serving(s, seat, side)
  const b = serving(s, other(seat), other(side))
  const drink = plan(a, b, strategy, s)
  if (a.close > b.cash) return 'Two bowls. Time to wake His Majesty!'
  if (s.course < 6 && a.m.bones && a.fresh + a.bowls - drink.appetite - drink.glory >= 2)
    return 'Those bones fill my second bowl.'
  if (drink.appetite) return 'A little broth makes room for that roast.'
  if (s.course < 6 && a.m.bones && a.m.bones > b.m.bones) return 'Keep the meat. I want those bones.'
  if (a.m.eat > 4 && !a.m.spoil) return 'Pepper first. Then the whole joint!'
  if (b.m.spoil > b.bowls * 2) return 'More than your stomach can handle, eh?'
  if (a.m.bones && s.course < 6) return 'I can always use another bone.'
  if (a.m.eat > b.m.eat) return 'The bigger bite is mine!'
  return 'A feast fit for a king. Or me.'
}

export function choose(s: State, options: Options = {}): Choice {
  const seat = other(s.carver)
  const strategy = options.strategy ?? 'gullet'
  const fp = !!options.firstPick
  const random = stream(s, seat, 'reply')
  const selected = () => {
    if (strategy !== 'random') return reply(s, immediate(strategy) ? strategy : 'reader', strategy, fp)
    const moves = actions(s, seat)
    const action = moves[Math.floor(random() * (moves.length + 1))] ?? null
    return { action, side: random() < 0.5 ? (0 as const) : (1 as const), table: 0 }
  }
  const { action, side, table } = selected()
  const after = action ? use(s, seat, action) : s
  return { action, side, value: table, reason: tell(after, seat, fp ? other(side) : side, strategy) }
}

function imbalance(s: State) {
  return Math.abs(s.cuts.reduce((v, c, i) => v + (s.split.includes(i) ? c.meat : -c.meat), 0))
}

function withHand(s: State, hand: string[]): State {
  const seat = other(s.carver)
  const diners: State['diners'] = [...s.diners]
  diners[seat] = { ...diners[seat], hand }
  return { ...s, diners }
}

// The reader tests every public division, carver action and likely pick.
// Planner and Gullet also test the table player's best reply in up to two
// plausible hands. Give the straight pick half the weight, allowing for a
// rival who saves a card. All estimates are from the carver's perspective.
export function offers(s: State, options: Options = {}): Offer[] {
  const strategy = options.strategy ?? 'gullet'
  const samples = strategy === 'planner' || strategy === 'gullet' ? sampleHands(s) : []
  const fp = !!options.firstPick
  const table = immediate(strategy) ? strategy : 'reader'
  const list: Offer[] = []
  for (const split of splits) {
    const divided = divide(s, split)
    for (const action of [null, ...actions(divided, s.carver)]) {
      const next = action ? use(divided, s.carver, action) : divided
      const predicted = bestSide(next, strategy, table, fp)
      let value = strategy === 'balanced' ? -imbalance(next) : predicted.carver
      if (samples.length) {
        let total = 0
        for (const hand of samples) {
          total += reply(withHand(next, hand), strategy, table, fp, predicted).carver
        }
        value = (value + total / samples.length) / 2
      }
      const expected = predicted.side
      const reason = invitation(action)
      list.push({ split, action, expected, value: value - reserve(next, action), reason })
    }
  }
  return list
}

function invitation(action: Action | null) {
  if (action?.id === 'hush') return 'No tricks at my table.'
  if (action?.id === 'skim' || action?.id === 'stockpot') return 'Just a little something for my pot.'
  if (action?.id === 'whole-roast') return 'Room for the whole roast?'
  return 'Choose carefully. I eat what you leave.'
}

export function carve(s: State, options: Options = {}): Offer {
  if (options.strategy === 'random') {
    const random = stream(s, s.carver, 'split')
    const split = splits[Math.floor(random() * splits.length)]!
    const moves = actions(divide(s, split), s.carver)
    const action = moves[Math.floor(random() * (moves.length + 1))] ?? null
    return { split, action, expected: 0, value: 0, reason: 'Go on. Pick one.' }
  }
  return offers(s, options).reduce((a, b) => (a.value >= b.value ? a : b))
}
