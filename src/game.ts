import {
  advance,
  canWake,
  divide,
  eat,
  initial,
  meal,
  plate,
  splits,
  stock,
  use,
  type Action,
  type Drink,
  type Pair,
  type Seat,
  type State,
} from './rules.ts'
import { carve, choose, order, wake } from './ai.ts'

export const key = 'maw:kings-portion:1'
export const opening: Setup = {
  seed: 1122,
  pairs: [
    ['Butchers', 'Spicers'],
    ['Cooks', 'Butchers'],
  ],
}
export const other = (n: Seat): Seat => (n === 1 ? 0 : 1)
export const none = (): Drink => ({ appetite: 0, glory: 0 })

export type Setup = { seed: number; pairs: [Pair, Pair] }
export type Move =
  | { type: 'swap'; split: number[] }
  | { type: 'tech'; action: Action | null }
  | { type: 'serve'; take: Seat | null }
  | { type: 'drink'; drink: Drink }
  | { type: 'eat' | 'next' | 'wake' }

export type Round = {
  original: State // split before the player's optional technique
  served: State // after both techniques
  side: Seat // human platter
  orders: [Drink, Drink]
  result: State // before any wake or final toast
  reason: string
}

export type Game = {
  setup: Setup
  moves: Move[]
  base: State
  s: State
  step: 'offer' | 'meal' | 'result' | 'end'
  side: Seat | null
  drink: Drink
  reason: string
  log: Round[]
}

function dealCourse(s: State) {
  let base: State
  let reason = ''
  if (s.carver === 0) {
    base = divide(s, [0, 1])
  } else {
    const offer = carve(s)
    base = divide(s, offer.split)
    if (offer.action) base = use(base, 1, offer.action)
    reason = offer.reason
  }
  return { s: base, base, reason, side: null, step: 'offer' as const, drink: none() }
}

export function startMatch(setup: Setup = opening): Game {
  if (!Number.isSafeInteger(setup.seed) || setup.seed < 0 || setup.seed > 0xffffffff)
    throw new Error('Invalid seed')
  return { setup, moves: [], ...dealCourse(initial(setup.seed, setup.pairs)), log: [] }
}

function apply(s: State, action: Action | null) {
  return action ? use(s, 0, action) : s
}

function play(g: Game, m: Move): Game {
  const { s, step } = g
  if (step === 'offer') {
    if (m.type === 'swap' && s.carver === 0) {
      const base = divide(g.base, m.split)
      return { ...g, base, s: apply(base, s.played[0]) }
    }
    if (m.type === 'tech') return { ...g, s: apply(g.base, m.action) }
    if (m.type === 'serve') {
      if (s.carver === 1 && (m.take === 0 || m.take === 1)) {
        return { ...g, side: m.take, step: 'meal' }
      }
      if (s.carver === 0 && m.take === null) {
        const reply = choose(s)
        return {
          ...g,
          s: reply.action ? use(s, 1, reply.action) : s,
          reason: reply.reason,
          side: other(reply.side),
          step: 'meal',
        }
      }
    }
  }
  if (step === 'meal' && g.side !== null) {
    if (m.type === 'drink') {
      meal(s.diners[0], plate(s, g.side), m.drink) // validates available stock
      return { ...g, drink: m.drink }
    }
    if (m.type === 'eat') {
      const orders: [Drink, Drink] = [g.drink, order(s, 1, other(g.side))]
      const result = eat(s, g.side, orders)
      const round = { original: g.base, served: s, result, side: g.side, orders, reason: g.reason }
      const log = [...g.log, round]
      if (s.course === 6) return { ...g, log, s: advance(result), step: 'end' }
      if ((s.carver === 1 || !canWake(result, 0)) && wake(result, 1))
        return { ...g, log, s: advance(result, 1), step: 'end' }
      return { ...g, log, s: result, step: 'result' }
    }
  }
  if (step === 'result' && (m.type === 'wake' || m.type === 'next')) {
    const end = m.type === 'wake' ? 0 : wake(s, 1) ? 1 : null
    const next = advance(s, end)
    return next.over ? { ...g, s: next, step: 'end' } : { ...g, ...dealCourse(next) }
  }
  throw new Error('Unexpected move')
}

// Keep a compact action ledger. Restore through the same public decisions as live
// play, including the hidden-hand model, without trusting saved scores or markup.
export function move(g: Game, m: Move): Game {
  const next = play(g, m)
  const moves = g.moves.slice()
  if ((m.type === 'drink' || m.type === 'tech' || m.type === 'swap') && m.type === moves.at(-1)?.type)
    moves.pop()
  moves.push(m)
  return { ...next, moves }
}
export function storeGame({ setup, moves }: Game, sound: boolean) {
  return JSON.stringify({ setup, moves, sound })
}
export function loadGame(raw: string | null) {
  if (raw) {
    try {
      const { setup, moves, sound } = JSON.parse(raw)
      if (!Array.isArray(moves)) throw new Error()
      const game = moves.reduce<Game>((g, action) => move(g, action), startMatch(setup))
      return { game, sound: sound !== false }
    } catch {
      // An interrupted write or invalid move should not strand a player.
    }
  }
  return { game: startMatch(), sound: true }
}

// Post-match only. Gullet gets precisely the hand and resources he held when
// the offer was made. The comparison isolates the division, before any drinks.
export function alternatives(round: Round) {
  if (round.original.carver !== 0) return []
  return splits.map((split) => {
    let proposal: State
    try {
      proposal = apply(divide(round.original, split), round.served.played[0])
    } catch {
      return { split, valid: false as const } // e.g. Pepper Mill has no source
    }
    const answer = choose(proposal)
    const served = answer.action ? use(proposal, 1, answer.action) : proposal
    const you = meal(served.diners[0], plate(served, other(answer.side)))
    const rival = meal(served.diners[1], plate(served, answer.side))
    return { valid: true as const, split, answer, you, rival, served }
  })
}

export function finalToast(g: Game, seat: Seat) {
  return g.s.over && g.s.wake === null ? 3 * stock(g.log.at(-1)!.result.diners[seat]) : 0
}
