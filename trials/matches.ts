// Keep competition on the same public decision API as the phone game.
import { carve, choose, order, pick, wake, type Options, type Strategy } from '../src/ai.ts'
import {
  advance,
  cards,
  cost,
  divide,
  eat,
  factions,
  initial,
  meal,
  plate,
  stock,
  use,
  type Diner,
  type Drink,
  type Hands,
  type ForkFee,
  type Pair,
  type Seat,
  type State,
} from '../src/rules.ts'
import { meat, other, payout, seats } from './probes.ts'

export const pairs: Pair[] = factions.flatMap((f, i) => factions.slice(i + 1).map((g): Pair => [f, g]))
export const name = (p: Pair) => p.map((k) => k[0]).join('')

function equity(d: Diner, final = false) {
  return d.glory + (final ? 0 : 3 * stock(d) + 1.5 * (d.bones % 2))
}

// Sensitivity check. A bot passes over one technique in its own hand.
// Visible hand sizes and beliefs about the rival's hand remain intact.
function playable(s: State, seat: Seat, variant: Variant): State {
  if (typeof variant === 'string') return s
  if (variant.seat !== undefined && seat !== variant.seat) return s
  const d = s.diners[seat]
  const diners: State['diners'] = [...s.diners]
  diners[seat] = { ...d, hand: d.hand.filter((id) => id !== variant.omit) }
  return { ...s, diners }
}

function serve(s: State, strategy: Strategy, variant: Variant, settings: Settings) {
  const firstPick = variant === 'carver-picks'
  const options = [
    { strategy, firstPick },
    { strategy: 'gullet', ...settings.rival, firstPick },
  ] as const
  const c = s.carver,
    t = other(c)
  const offer = carve(playable(s, c, variant), options[c])
  const split = divide(s, offer.split)
  const table = offer.action ? use(split, c, offer.action) : split
  const reply = choose(playable(table, t, variant), options[t])
  const ready = reply.action ? use(table, t, reply.action) : table
  // Reversing priority leaves knife / table techniques and wake priority intact.
  const first = firstPick ? c : t
  const take = firstPick ? pick(ready, options[c]) : reply.side
  const mySide = first === 0 ? take : other(take)
  const orders: [Drink, Drink] = [
    order(ready, 0, mySide, options[0]),
    order(ready, 1, other(mySide), options[1]),
  ]
  const eaten = eat(ready, mySide, orders)
  const next = advance(eaten, wake(eaten, c, options[c]) ? c : wake(eaten, t, options[t]) ? t : null)
  const points = (i: Seat) => equity(next.diners[i], next.over) - equity(s.diners[i])
  const [a, b] = [plate(table, 0), plate(table, 1)]
  const values = [a, b].map((side) => payout(table.diners[t], side) - 3 * stock(table.diners[t]))
  const low = Math.min(...values),
    high = Math.max(...values)

  const diners = seats.map((i) => {
    const d = ready.diners[i],
      card = ready.played[i]?.id
    const portion = meal(d, plate(ready, i === 0 ? mySide : other(mySide)), orders[i])
    return {
      card,
      targets: ready.played[i]?.targets,
      paid: card ? cost(s.diners[i], card, s.forkFee) : 0,
      eaten: portion.eat,
      spice: portion.spice,
      bones: portion.bones,
      family: card ? cards[card]!.faction : null,
      appetite: orders[i].appetite,
      cash: orders[i].glory,
      saved: stock(d) - orders[i].appetite - orders[i].glory,
      spoiled: portion.spoil,
      stock: stock(eaten.diners[i]),
    }
  })
  const row = {
    carver: c,
    split: s.cuts
      .filter((_, i) => table.split.includes(i))
      .map((cut) => cut.name)
      .join(' + '),
    firstSide: take === 0 ? 'A' : 'B',
    expected: offer.expected === take,
    meatGap: Math.abs(meat(a) - meat(b)),
    attractive: low >= 8 && high - low <= 2,
    swing: points(c) - points(t),
    diners,
    score: next.diners.map((d) => d.glory),
    wake: next.wake,
  }
  return { row, next }
}

export type Variant = 'standard' | 'carver-picks' | 'empty-stock' | { omit: string; seat?: Seat }
type Settings = { forkFee?: ForkFee; openings?: Hands; rival?: Pick<Options, 'strategy' | 'habit'> }

export function game(
  seed: number,
  pair: [Pair, Pair],
  start: Seat,
  strategy: Strategy,
  variant: Variant = 'standard',
  settings: Settings = {},
) {
  let s = initial(seed, pair, start, settings.openings)
  if (variant === 'empty-stock') {
    for (const d of s.diners) d.bones = 0
  }
  if (settings.forkFee !== undefined) s.forkFee = settings.forkFee
  const rounds = []
  while (!s.over) {
    const { row, next } = serve(s, strategy, variant, settings)
    rounds.push(row)
    s = next
  }
  const diff = s.diners[0].glory - s.diners[1].glory
  return {
    rounds,
    diff,
    seed,
    start,
    pair: pair.map(name),
    strategy,
    variant,
    wake: s.wake,
    cards: s.diners.map((d) => d.hand.concat(d.spent)),
  }
}
export type Game = ReturnType<typeof game>

export function campaign(
  base: number,
  replicates: number,
  strategy: Strategy,
  variant: Variant = 'standard',
  settings: Settings = {},
) {
  const games: Game[] = []
  let seed = base
  for (const [i, a] of pairs.entries()) {
    for (const b of pairs.slice(i)) {
      for (let k = 0; k < replicates; k++) {
        const lineup: [Pair, Pair] = k % 2 ? [b, a] : [a, b]
        for (const start of seats) games.push(game(seed, lineup, start, strategy, variant, settings))
        seed++
      }
    }
  }
  return games
}
