// Each decision uses the current deal, public ledgers and the acting hand only.
// A split belongs to the carver. A side always identifies a platter, not a player.
import {
  actions,
  canWake,
  cards,
  cost,
  deck,
  divide,
  drinks,
  meal,
  pantry,
  plate,
  splits,
  starterPairs,
  stock,
  use,
  type Action,
  type Diner,
  type Drink,
  type Meal,
  type Seat,
  type State,
} from './rules.ts'
import { taste } from './profiles.ts'

export type Rival = 'glutton' | 'gourmand' | 'gullet' | 'miser' | 'jester' | 'chamberlain'
export const rivals: Rival[] = ['glutton', 'gourmand', 'gullet', 'miser', 'jester', 'chamberlain']
export type Strategy = 'random' | 'balanced' | 'greedy' | 'reader' | 'planner' | Rival
export type Options = {
  strategy?: Strategy
  /** Scale this diner’s preference. Zero retains search depth but removes the habit. */
  habit?: number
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
  // In a prepared game, sample a legal opening from the public kitchens.
  // Do not inspect which two cards the other player actually selected.
  const openings = s.openings ? starterPairs(d.pair) : null
  // Reject draws that could not have supported the visible plays. The i-th
  // technique needed to be available by the time it was spent. Exact earlier
  // turn numbers aren't stored, so use its latest possible course.
  for (let i = 0; i < 128 && hands.length < 2 && d.hand.length; i++) {
    const prepared = openings?.[Math.floor(random() * openings.length)]
    const drawn = deck(d.pair, Math.floor(random() * 4294967296), prepared).slice(0, n)
    if (d.spent.every((id, j) => drawn.slice(0, n - d.spent.length + j + 1).includes(id))) {
      hands.push(drawn.filter((id) => !d.spent.includes(id)))
    }
  }
  return hands
}

// Two bounds on a diner's glory after this course. Spending a bowl on TWO
// extra bites scores four, a one-point improvement over drinking for three.
// Fresh bones count toward waking but can never increase this meal's capacity.
function dinner(d: Diner, state: Pick<State, 'course'>, m: Meal) {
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

type Mind = {
  strategy: Strategy
  habit: number
  future?: (a: Dinner, b: Dinner, drink: Drink) => number
}
const reader: Mind = { strategy: 'reader', habit: 0 }

function plan(a: Dinner, b: Dinner, self: Mind, s: State): Drink {
  let hold = 0
  let stretch = false
  if (!immediate(self.strategy) && s.course < 6) {
    if (a.close > b.cash) hold = a.reserve
    else {
      // First guard against the opponent serving the king while ahead.
      // Each bowl withheld gives up 3 points, or 4 if it would buy two bites.
      const safe = Math.floor((a.cash - b.close) / 3)
      const large = !!s.next && s.next.meat - s.next.spice >= 4
      const style = self.habit > 0 ? self.strategy : 'reader'
      let target = Number(large)
      if (style === 'gullet') target = 2
      if (style === 'miser') target = a.bowls + a.fresh
      if (style === 'glutton') target = 0
      hold = Math.max(0, Math.min(a.bowls, safe, target - a.fresh))
      if (style !== 'gullet' && style !== 'miser' && style !== 'chamberlain')
        hold = Math.min(hold, a.bowls - a.full)
      while (hold && a.cash - 3 * hold - Math.max(0, a.full - (a.bowls - hold)) < b.close) hold--
      // The Glutton will even trade three points for a final two-point bite.
      stretch = style === 'glutton' && a.m.spoil % 2 === 1 && a.cash > b.close
    }
  }
  const appetite = Math.min(a.full + Number(stretch), a.bowls - hold)
  return { appetite, glory: a.bowls - hold - appetite }
}

function palate({ strategy = 'gullet', habit = 1 }: Options): Mind {
  return { strategy, habit: Math.max(0, habit) }
}

export function order(s: State, seat: Seat, side: Seat, options: Options = {}): Drink {
  if (options.strategy === 'random') {
    const list = drinks(s.diners[seat])
    return list[Math.floor(stream(s, seat, 'drink')() * list.length)]!
  }
  return plan(serving(s, seat, side), serving(s, other(seat), other(side)), palate(options), s)
}

export function wake(s: State, seat: Seat, options: Options = {}): boolean {
  if (!canWake(s, seat)) return false
  if (options.strategy === 'random') return stream(s, seat, 'wake')() < 0.5
  return s.diners[seat].glory > s.diners[other(seat)].glory
}

function remaining(a: Dinner, drink: Drink) {
  return a.bowls - drink.appetite - drink.glory + a.fresh
}

// An appetite bowl replacing a +3 drink gains one point if it buys two
// bites, loses one if it buys only one. Saved bowls still have future value.
function worth(a: Dinner, drink: Drink, s: State) {
  const spare = remaining(a, drink)
  const flexible = spare > 0 && s.next && s.next.meat - s.next.spice >= 4
  return a.cash - Math.abs(drink.appetite - a.full) + 3 * a.fresh + 1.5 * (a.bones % 2) + (flexible ? 0.6 : 0)
}

function prejudice(a: Dinner, b: Dinner, d: Drink, self: Mind, s: State): number {
  const saved = remaining(a, d)
  switch (self.strategy) {
    case 'glutton':
      return taste.glutton.perBite * (a.m.eat + Math.min(a.m.spoil, 2 * d.appetite))
    case 'gourmand':
      return taste.gourmand.perSeasonedBite * Math.min(a.m.spice, a.m.eat)
    case 'gullet':
      return Math.min(4, saved * 2 + (a.bones % 2)) * taste.gullet.perBone
    case 'miser':
      return (saved * 2 + (a.bones % 2)) * taste.miser.perBone
    case 'jester':
      return taste.jester.perSpoiledBite * Math.max(0, b.m.spoil - b.bowls * 2)
    case 'chamberlain':
      return saved && s.next && s.next.meat - s.next.spice >= 4 ? taste.chamberlain.reserveBonus : 0
    default:
      return 0
  }
}

// Project a second course from the one public preview. The three example
// deals span the remaining pantry in overlapping groups. No future draws,
// unknown cards or saved random seed participate. Predict ordinary eating,
// then solve all ten divisions with the roles reversed and no further cards.
function forecast(s: State, seat: Seat, firstPick: boolean) {
  const next = s.next!
  const available = pantry.filter((cut) => cut.name !== next.name && cut.meat <= next.meat)
  if (available.length < 4) return
  const scenarios = [0, 1, 2].map((i) => {
    const first = Math.floor((i * available.length) / 3)
    const cuts = [next, ...available.concat(available).slice(first, first + 4)]
    return splits.map(
      (split) =>
        [
          meal(
            s.diners[seat],
            split.map((j) => cuts[j]!),
          ),
          meal(
            s.diners[seat],
            cuts.filter((_, j) => !split.includes(j)),
          ),
        ] as const,
    )
  })
  const later = { course: s.course + 1 }
  const willPick = (seat === s.carver) !== firstPick
  const cache = new Map<string, number>()
  const after = (a: Dinner, d: Drink): Diner => ({
    pair: s.diners[seat].pair,
    hand: [],
    spent: [],
    bones: a.bones % 2,
    broth: remaining(a, d),
    glory: a.cash - Math.abs(d.appetite - a.full) - 3 * (a.bowls - d.appetite - d.glory),
  })
  return (a: Dinner, b: Dinner, d: Drink) => {
    const us = after(a, d)
    const them = after(b, plan(b, a, reader, s))
    const key = [us.glory - them.glory, us.broth, us.bones, them.broth, them.bones].join('/')
    const hit = cache.get(key)
    if (hit !== undefined) return hit
    function score(mine: Meal, theirs: Meal) {
      const first = dinner(us, later, mine)
      const second = dinner(them, later, theirs)
      const lead = first.cash - second.cash + 3 * (first.fresh - second.fresh)
      if (later.course === 6) return lead
      // Estimate next course's opportunity to close without treating a
      // hypothetical pantry as a guaranteed win in the present.
      const wake = first.close > second.cash ? 5 : second.close > first.cash ? -5 : 0
      return lead + 1.5 * ((first.bones % 2) - (second.bones % 2)) + wake
    }
    let sum = 0
    for (const deal of scenarios) {
      let value = willPick ? Infinity : -Infinity
      for (const [x, y] of deal) {
        const left = score(x, y)
        const right = score(y, x)
        value = willPick ? Math.min(value, Math.max(left, right)) : Math.max(value, Math.min(left, right))
      }
      sum += value
    }
    const avg = sum / scenarios.length
    cache.set(key, avg)
    return avg
  }
}

function mind(s: State, seat: Seat, options: Options): Mind {
  const self = palate(options)
  if (self.strategy === 'chamberlain' && s.course < 6 && s.next)
    self.future = forecast(s, seat, !!options.firstPick)
  return self
}

function utility(a: Dinner, b: Dinner, self: Mind, state: State) {
  if (immediate(self.strategy)) return a.cash + (state.course === 6 ? 3 * a.fresh : 0)
  if (a.close > b.cash) return 100 + a.close - b.cash
  if (b.close > a.cash) return -100 + a.cash - b.close
  if (state.course === 6) {
    const margin = a.cash + 3 * a.fresh - (b.cash + 3 * b.fresh)
    return Math.sign(margin) * 100 + margin
  }
  const drink = plan(a, b, self, state)
  const us = worth(a, drink, state) + self.habit * prejudice(a, b, drink, self, state)
  const them = worth(b, plan(b, a, reader, state), state)
  const margin = us - them
  return self.future ? 0.4 * margin + 0.6 * self.future(a, b, drink) : margin
}

type Outcome = { side: Seat; carver: number; table: number }
function bestSide(s: State, knife: Mind, table: Mind, firstPick: boolean): Outcome {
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

// Before any table card, show the same utility used to compare pass options.
// Pull measures what a cut adds to its current platter, with a smaller solo
// component so the last meat on a crowded plate still catches a hungry eye.
export function readTable(s: State, rival: Rival, habit = 1, seat: Seat = other(s.carver)) {
  const self = mind(s, seat, { strategy: rival, habit })
  const pull = s.cuts.map(() => 0)
  const values: [number, number] = [0, 0]
  for (const side of [0, 1] as const) {
    const opposite = serving(s, other(seat), other(side))
    const pieces = plate(s, side)
    const score = (cuts: typeof pieces) =>
      utility(dinner(s.diners[seat], s, meal(s.diners[seat], cuts)), opposite, self, s)
    values[side] = score(pieces)
    const empty = score([])
    let index = 0
    s.cuts.forEach((cut, i) => {
      if (s.split.includes(i) !== (side === 0)) return
      const marginal = values[side] - score(pieces.filter((_, j) => j !== index))
      pull[i] = Math.max(0, marginal) + 0.25 * Math.max(0, score([cut]) - empty)
      index++
    })
  }
  return { values, pull }
}

export function pick(s: State, options: Options = {}): Seat {
  if (options.strategy === 'random') return stream(s, first(s, options), 'pick')() < 0.5 ? 0 : 1
  const self = mind(s, first(s, options), options)
  return bestSide(s, self, self, !!options.firstPick).side
}

// A fraction of a point represents saving a card for a later course.
// Some diners will pay much more to keep a card, or to play a trick.
function reserve(s: State, action: Action | null, self: Mind, seat: Seat) {
  if (!action || s.course === 6) return 0
  const id = action.id
  if (
    self.strategy === 'miser' &&
    (cost(s.diners[seat], id, s.forkFee) || id === 'stockpot' || id === 'marrow')
  )
    return 0.35 + self.habit * taste.miser.spendingCost
  if (self.strategy === 'jester' && cards[id]!.faction === 'Jesters')
    return 0.35 - self.habit * taste.jester.trickBonus
  if (self.strategy === 'chamberlain' && (s.course < 5 || cards[id]!.role === 'either'))
    return 0.35 + self.habit * taste.chamberlain.saveTechnique
  return 0.35
}

function reply(s: State, knife: Mind, table: Mind, firstPick: boolean, pass?: Outcome) {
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
    trial.table -= reserve(s, move, table, seat)
    if (trial.table > best.table) {
      best = trial
      chosen = move
    }
  }
  return { ...best, action: chosen }
}

// Speak about the actual allocation rather than the unknown hand samples.
function tell(s: State, seat: Seat, side: Seat, self: Mind) {
  const a = serving(s, seat, side)
  const b = serving(s, other(seat), other(side))
  const drink = plan(a, b, self, s)
  switch (self.strategy) {
    case 'glutton':
      if (a.close > b.cash) return 'One last mouthful, then the bell!'
      if (drink.appetite) return 'Another bite? Pass the broth!'
      return a.m.eat > b.m.eat ? 'More for me. Much more!' : 'Straight down the hatch!'
    case 'gourmand':
      if (a.close > b.cash) return 'A fine finish for His Majesty.'
      if (a.m.spice && a.m.eat) return 'Now that’s a properly seasoned joint.'
      return 'A plain roast. How rustic.'
    case 'miser':
      if (a.close > b.cash) return 'Two bowls. A fair price for victory.'
      if (a.m.bones) return 'Every last bone goes in my purse.'
      return remaining(a, drink) ? 'I’ll hang on to my stock.' : 'Every bite counts.'
    case 'jester':
      if (a.close > b.cash) return 'And for my final trick… the king!'
      if (b.m.spoil > 2 * b.bowls) return 'Oh dear! You’ll burst before you finish.'
      return s.played[seat] ? 'A little sleight of fork.' : 'Did you want this one?'
    case 'chamberlain':
      if (a.close > b.cash) return 'The ledgers agree. Wake His Majesty.'
      if (s.course === 6) return 'Time to settle the accounts.'
      return remaining(a, drink) ? 'An investment in the next course.' : 'I’ve allowed for tomorrow’s menu.'
  }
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
  const self = mind(s, seat, options)
  const { strategy } = self
  const fp = !!options.firstPick
  const random = stream(s, seat, 'reply')
  const selected = () => {
    if (strategy !== 'random') return reply(s, immediate(strategy) ? self : reader, self, fp)
    const moves = actions(s, seat)
    const action = moves[Math.floor(random() * (moves.length + 1))] ?? null
    return { action, side: random() < 0.5 ? (0 as const) : (1 as const), table: 0 }
  }
  const { action, side, table } = selected()
  const after = action ? use(s, seat, action) : s
  return { action, side, value: table, reason: tell(after, seat, fp ? other(side) : side, self) }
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
// Planner and each rival also test the table player's best reply in up to two
// plausible hands. Give the straight pick half the weight, allowing for a
// rival who saves a card. All estimates are from the carver's perspective.
export function offers(s: State, options: Options = {}): Offer[] {
  const self = mind(s, s.carver, options)
  const { strategy } = self
  const samples = strategy === 'planner' || rivals.some((r) => r === strategy) ? sampleHands(s) : []
  const fp = !!options.firstPick
  const table = immediate(strategy) ? self : reader
  const list: Offer[] = []
  for (const split of splits) {
    const divided = divide(s, split)
    for (const action of [null, ...actions(divided, s.carver)]) {
      const next = action ? use(divided, s.carver, action) : divided
      const predicted = bestSide(next, self, table, fp)
      let value = strategy === 'balanced' ? -imbalance(next) : predicted.carver
      if (samples.length) {
        let total = 0
        for (const hand of samples) {
          total += reply(withHand(next, hand), self, table, fp, predicted).carver
        }
        value = (value + total / samples.length) / 2
      }
      const expected = predicted.side
      const reason = invitation(action, strategy)
      list.push({ split, action, expected, value: value - reserve(next, action, self, s.carver), reason })
    }
  }
  return list
}

function invitation(action: Action | null, strategy: Strategy) {
  if (strategy === 'glutton') return 'Take your pick before I take a bite!'
  if (strategy === 'gourmand') return 'A pinch of this, a dash of that.'
  if (strategy === 'miser') return 'I’ve counted every bone.'
  if (strategy === 'jester')
    return action?.id === 'hush' ? 'No tricks but mine!' : 'Choose your own misfortune.'
  if (strategy === 'chamberlain') return 'A choice with consequences.'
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
