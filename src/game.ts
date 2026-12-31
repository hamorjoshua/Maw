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
  type Starters,
} from './rules.ts'
import { carve, choose, order, wake, type Rival } from './ai.ts'
import { checkSetup, preparation, type Tour } from './court.ts'
import { lessons } from './lessons.ts'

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

type Profile = { rival?: Rival; habit?: number }
export type Setup = Profile & { seed: number; pairs: [Pair, Pair]; starters?: Starters; tour?: Tour }
export const preferences = (p: Profile) => ({ strategy: p.rival ?? 'gullet', habit: p.habit ?? 1 })
export type Move =
  | { type: 'swap'; split: number[] }
  | { type: 'tech'; action: Action | null }
  | { type: 'serve'; take: Seat | null }
  | { type: 'drink'; drink: Drink }
  | { type: 'eat' | 'next' | 'wake' }

export type Round = Profile & {
  original: State // split before the player's optional technique
  served: State // after both techniques
  side: Seat // human platter
  orders: [Drink, Drink]
  result: State // before any wake or final toast
  reason: string
}

export type Game = {
  lesson?: number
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

function dealCourse(s: State, setup: Setup) {
  let base: State
  let reason = ''
  if (s.carver === 0) {
    base = divide(s, [0, 1])
  } else {
    const offer = carve(s, preferences(setup))
    base = divide(s, offer.split)
    if (offer.action) base = use(base, 1, offer.action)
    reason = offer.reason
  }
  return { s: base, base, reason, side: null, step: 'offer' as const, drink: none() }
}

export function startMatch(setup: Setup = opening): Game {
  if (!Number.isSafeInteger(setup.seed) || setup.seed < 0 || setup.seed > 0xffffffff)
    throw new Error('Invalid seed')
  checkSetup(setup)
  const { seed, pairs, starters } = setup
  const s = initial(
    seed,
    pairs,
    0,
    starters ? [starters, preparation(pairs[1], setup.rival ?? 'gullet')] : undefined,
  )
  return { setup, moves: [], ...dealCourse(s, setup), log: [] }
}

export function startLesson(index: number): Game {
  const lesson = lessons[index]
  if (!lesson || !Number.isInteger(index)) throw new Error('Unknown lesson')
  const s = lesson.start()
  const setup: Setup = { seed: s.seed, pairs: [s.diners[0].pair, s.diners[1].pair], rival: lesson.rival }
  return {
    lesson: index,
    setup,
    s,
    base: s,
    step: 'offer',
    log: [],
    moves: [],
    side: null,
    drink: none(),
    reason: '',
  }
}

export function feedback(g: Game) {
  if (g.lesson === undefined || g.step !== 'end') throw new Error('Finish a lesson first')
  return lessons[g.lesson]!.judge(g.log[0]!, g.s.wake)
}

function apply(s: State, action: Action | null) {
  return action ? use(s, 0, action) : s
}

function play(g: Game, m: Move): Game {
  const { s, step } = g
  const opts = preferences(g.setup)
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
        const reply = choose(s, opts)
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
      const orders: [Drink, Drink] = [g.drink, order(s, 1, other(g.side), opts)]
      const result = eat(s, g.side, orders)
      const round: Round = {
        rival: opts.strategy,
        habit: opts.habit,
        original: g.base,
        served: s,
        result,
        side: g.side,
        orders,
        reason: g.reason,
      }
      const log = [...g.log, round]
      if (g.lesson !== undefined) {
        const canPractice = lessons[g.lesson]!.practiceWake && canWake(result, 0)
        const outcome = !canPractice && wake(result, 1, opts) ? advance(result, 1) : result
        return { ...g, log, s: outcome, step: canPractice ? 'result' : 'end' }
      }
      if (s.course === 6) return { ...g, log, s: advance(result), step: 'end' }
      if ((s.carver === 1 || !canWake(result, 0)) && wake(result, 1, opts))
        return { ...g, log, s: advance(result, 1), step: 'end' }
      return { ...g, log, s: result, step: 'result' }
    }
  }
  if (step === 'result' && (m.type === 'wake' || m.type === 'next')) {
    const end = m.type === 'wake' ? 0 : wake(s, 1, opts) ? 1 : null
    if (g.lesson !== undefined) return { ...g, s: end === null ? s : advance(s, end), step: 'end' }
    const next = advance(s, end)
    return next.over ? { ...g, s: next, step: 'end' } : { ...g, ...dealCourse(next, g.setup) }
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
export function storeGame({ setup, moves, lesson }: Game, sound: boolean) {
  return JSON.stringify({ setup, moves, sound, lesson })
}
export function loadGame(raw: string | null) {
  if (raw) {
    try {
      const { setup, moves, sound, lesson } = JSON.parse(raw)
      if (!Array.isArray(moves)) throw new Error()
      const game = moves.reduce<Game>(
        (g, action) => move(g, action),
        lesson === undefined ? startMatch(setup) : startLesson(lesson),
      )
      return { game, sound: sound !== false }
    } catch {
      // An interrupted write or invalid move should not strand a player.
    }
  }
  return { game: startMatch(), sound: true }
}

// Post-match only. The rival gets precisely the hand and resources he held when
// the offer was made. Keep the player’s original drink for the detailed comparison.
export type Guest = Rival | 'neutral'

// Changing guests replaces only the decision policy. Keep the actual kitchens,
// spent cards, hand, stock and appetite, even for a guest with other favorites.
export function responseTo(round: Round, split: number[], guest?: Guest) {
  if (round.original.carver !== 0) throw new Error('Only compare your offers')
  const policy = preferences(round)
  if (guest === 'neutral') policy.habit = 0
  else if (guest) policy.strategy = guest
  const divided = divide(round.original, split)
  let proposal: State
  try {
    proposal = apply(divided, round.served.played[0])
  } catch {
    return { split, valid: false as const } // e.g. Pepper Mill has no source
  }
  const answer = choose(proposal, policy)
  const served = answer.action ? use(proposal, 1, answer.action) : proposal
  const you = meal(served.diners[0], plate(served, other(answer.side)))
  const rival = meal(served.diners[1], plate(served, answer.side))
  const drink = order(served, 1, answer.side, policy)
  const result = eat(served, other(answer.side), [round.orders[0], drink])
  return { valid: true as const, split, answer, you, rival, proposal, served, drink, result }
}

export function alternatives(round: Round, neutral = false) {
  if (round.original.carver !== 0) return []
  return splits.map((split) => responseTo(round, split, neutral ? 'neutral' : undefined))
}

export type Response = Extract<ReturnType<typeof responseTo>, { valid: true }>

export function difference(a: Response, b: Response) {
  if (a.answer.side !== b.answer.side) return 'platter'
  if (
    a.answer.action?.id !== b.answer.action?.id ||
    a.answer.action?.targets.join() !== b.answer.action?.targets.join()
  )
    return 'technique'
  if (a.drink.appetite !== b.drink.appetite || a.drink.glory !== b.drink.glory) return 'drink'
  return null
}

export function finalToast(g: Game, seat: Seat) {
  return g.s.over && g.s.wake === null ? 3 * stock(g.log.at(-1)!.result.diners[seat]) : 0
}
