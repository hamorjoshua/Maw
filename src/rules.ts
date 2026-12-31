// Seats are indices into diners. Platter 0 always has two cuts, platter 1 three.
// All cut targets are indices in the five dealt cuts, even after a swap.
export type Seat = 0 | 1
export type Faction = 'Butchers' | 'Cooks' | 'Spicers' | 'Jesters'
export type Pair = [Faction, Faction]
export type Cut = { name: string; meat: number; bones: number; spice: number }
export type Diner = {
  pair: Pair
  glory: number
  bones: number
  broth: number
  hand: string[]
  spent: string[]
}
export type Action = { id: string; targets: number[] }
export type Starters = [string, string]
export type Hands = [Starters | null, Starters | null]
export type ForkFee = number | 'flat'
export type State = {
  // Only set in paired price experiments. Live matches use the kitchen cost.
  forkFee?: ForkFee
  openings?: Hands
  seed: number
  course: number
  carver: Seat
  diners: [Diner, Diner]
  cuts: Cut[]
  next: Cut | null
  split: number[]
  played: [Action | null, Action | null]
  eaten: boolean
  wake: Seat | null
  over: boolean
}
export type Drink = { appetite: number; glory: number }
export type Meal = {
  eat: number
  spoil: number
  capacity: number
  gain: number
  bones: number
  meat: number
  spice: number
}
export type Card = {
  name: string
  faction: Faction
  role: 'knife' | 'table' | 'either'
  text: string
}

export const factions: Faction[] = ['Butchers', 'Cooks', 'Spicers', 'Jesters']
export const cards: Record<string, Card> = {
  'thin-slice': {
    name: 'Thin Slice',
    faction: 'Butchers',
    role: 'knife',
    text: 'Move one meat from one cut to another.',
  },
  'whole-roast': {
    name: 'Whole Roast',
    faction: 'Butchers',
    role: 'knife',
    text: 'Double the meat on one cut.',
  },
  'extra-helping': {
    name: 'Extra Helping',
    faction: 'Butchers',
    role: 'table',
    text: 'Add two meat to one cut.',
  },
  stockpot: {
    name: 'Stockpot',
    faction: 'Cooks',
    role: 'either',
    text: 'Turn one stored bone into a broth.',
  },
  marrow: {
    name: 'Marrow',
    faction: 'Cooks',
    role: 'table',
    text: 'Trade a broth for two stored bones and one bone on a cut.',
  },
  skim: {
    name: 'Skim',
    faction: 'Cooks',
    role: 'knife',
    text: 'Take one bone from a cut for your stock.',
  },
  'pepper-mill': {
    name: 'Pepper Mill',
    faction: 'Spicers',
    role: 'knife',
    text: 'Move all spice from the opposite platter to one cut.',
  },
  'hot-sauce': {
    name: 'Hot Sauce',
    faction: 'Spicers',
    role: 'table',
    text: 'Add two spice to one cut.',
  },
  saffron: {
    name: 'Saffron',
    faction: 'Spicers',
    role: 'either',
    text: 'Add one spice to one cut.',
  },
  'long-fork': {
    name: 'Long Fork',
    faction: 'Jesters',
    role: 'table',
    text: 'Swap one cut from each platter.',
  },
  hush: {
    name: 'Hush',
    faction: 'Jesters',
    role: 'knife',
    text: 'Block your rival’s technique this course.',
  },
  sleight: {
    name: 'Sleight',
    faction: 'Jesters',
    role: 'either',
    text: 'Move all bones from one cut to another.',
  },
}

export const splits = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 3],
  [2, 4],
  [3, 4],
]

export function stock(diner: Diner): number {
  return diner.broth + Math.floor(diner.bones / 2)
}

export function cost(diner: Diner, id: string, forkFee: ForkFee = 0): number {
  const native = diner.pair.includes(cards[id]!.faction)
  const regular = native ? 0 : 1
  if (id !== 'long-fork') return regular
  return forkFee === 'flat' ? 1 : regular + forkFee
}

export const pantry: Cut[] = [
  { name: 'Haunch', meat: 5, bones: 0, spice: 0 },
  { name: 'Ribs', meat: 3, bones: 1, spice: 0 },
  { name: 'Shank', meat: 4, bones: 1, spice: 0 },
  { name: 'Chop', meat: 3, bones: 0, spice: 1 },
  { name: 'Sausage', meat: 2, bones: 0, spice: 2 },
  { name: 'Marrow', meat: 1, bones: 2, spice: 0 },
  { name: 'Wing', meat: 1, bones: 1, spice: 1 },
  { name: 'Steak', meat: 4, bones: 0, spice: 0 },
  { name: 'Pepper', meat: 0, bones: 0, spice: 2 },
]

// Mulberry32. Each course and each diner's technique draws have independent
// streams, so changing the kitchens or taking a different action never redeals.
function random(seed: number) {
  return () => {
    let n = (seed += 0x6d2b79f5) | 0
    n = Math.imul(n ^ (n >>> 15), n | 1)
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(items: T[], rand: () => number): T[] {
  for (let i = items.length - 1; i > 0; --i) {
    const j = Math.floor(rand() * (i + 1))
    const swap = items[i]!
    items[i] = items[j]!
    items[j] = swap
  }
  return items
}

export function deal(seed: number, course: number): Cut[] {
  const pool = shuffle(pantry.slice(), random(seed ^ Math.imul(course, 0x9e3779b1)))
  return pool.slice(0, 5).map((cut) => ({ ...cut }))
}

function heaviest(seed: number, course: number): Cut | null {
  if (course === 6) return null
  return deal(seed, course + 1).reduce((a, b) => (a.meat >= b.meat ? a : b))
}

// Each diner can prepare a native knife card and a different native table card.
export function starterPairs(pair: Pair): Starters[] {
  const native = Object.keys(cards).filter((id) => pair.includes(cards[id]!.faction))
  return native
    .filter((id) => cards[id]!.role !== 'table')
    .flatMap((knife) =>
      native
        .filter((id) => id !== knife && cards[id]!.role !== 'knife')
        .map((table): Starters => [knife, table]),
    )
}
export function deck(pair: Pair, seed: number, selected?: Starters | null): string[] {
  const rand = random(seed)
  const inPair = (id: string) => pair.includes(cards[id]!.faction)
  const all = Object.keys(cards)
  const free = shuffle(all.filter(inPair), rand)
  const paid = shuffle(
    all.filter((id) => !inPair(id)),
    rand,
  )
  if (selected) {
    if (
      !Array.isArray(selected) ||
      selected.length !== 2 ||
      !starterPairs(pair).some((p) => p[0] === selected[0] && p[1] === selected[1])
    )
      throw new Error('Choose one distinct technique for each role from your kitchens')
    return [
      ...selected,
      ...shuffle([...free.filter((id) => !selected.includes(id)).slice(0, 3), ...paid.slice(0, 2)], rand),
    ]
  }
  // Both roles get an opening option that needs no stock. Other cards can
  // come up later once a player has had a chance to collect bones.
  const first = (role: Card['role']) =>
    free.splice(
      free.findIndex(
        (id) =>
          id !== 'stockpot' && id !== 'marrow' && (cards[id]!.role === role || cards[id]!.role === 'either'),
      ),
      1,
    )[0]!
  const opening = [first('knife'), first('table')]
  return [...opening, ...shuffle([...free.slice(0, 3), ...paid.slice(0, 2)], rand)]
}

function handFor(pair: Pair, seed: number, seat: Seat, openings?: Hands) {
  return deck(pair, seed ^ (seat === 0 ? 0x1c6d63a9 : 0x714ac917), openings?.[seat])
}

// Kitchens with fewer ways to claim bones at the table bring a larger reserve.
const provision: Record<Faction, number> = { Butchers: 1, Cooks: 0, Spicers: 1, Jesters: -1 }
export function startingBones(pair: Pair): number {
  return 1 + provision[pair[0]] + provision[pair[1]]
}

export function initial(seed: number, pairs: [Pair, Pair], carver: Seat = 0, openings?: Hands): State {
  const start = (seat: Seat): Diner => {
    const pair = pairs[seat]
    if (pair.length !== 2 || pair[0] === pair[1] || !pair.every((k) => factions.includes(k))) {
      throw new Error('Choose two different kitchens')
    }
    return {
      pair: [...pair],
      glory: 0,
      bones: startingBones(pair),
      broth: 0,
      hand: handFor(pair, seed, seat, openings).slice(0, 2),
      spent: [],
    }
  }
  return {
    seed,
    ...(openings ? { openings } : {}),
    course: 1,
    carver,
    diners: [start(0), start(1)],
    cuts: deal(seed, 1),
    next: heaviest(seed, 1),
    split: [],
    played: [null, null],
    eaten: false,
    wake: null,
    over: false,
  }
}

export function divide(state: State, split: number[]): State {
  if (
    state.over ||
    state.eaten ||
    state.played[0] ||
    state.played[1] ||
    split.length !== 2 ||
    split[0] === split[1] ||
    !split.every((i) => Number.isInteger(i) && i >= 0 && i < 5)
  ) {
    throw new Error('Choose two different cuts before playing any techniques')
  }
  return { ...state, split: split.slice().sort((a, b) => a - b) }
}

export function plate(state: State, side: Seat): Cut[] {
  return state.cuts.filter((_, i) => state.split.includes(i) === (side === 0))
}

function available(state: State, seat: Seat, id: string): boolean {
  const knife = state.carver === seat
  if (
    state.over ||
    state.eaten ||
    state.split.length !== 2 ||
    state.played[seat] ||
    (knife ? state.played[1 - seat] : state.played[state.carver]?.id === 'hush')
  )
    return false
  const diner = state.diners[seat]
  const card = cards[id]
  if (!card || card.role === (knife ? 'table' : 'knife')) return false
  const left = diner.bones - cost(diner, id, state.forkFee)
  if (id === 'stockpot') return left >= 1
  if (id === 'marrow') return left >= 0 && (diner.broth > 0 || left >= 2)
  return left >= 0
}

const indices = [0, 1, 2, 3, 4]
const targets1 = indices.map((i) => [i])
const targets2 = indices.flatMap((i) => indices.filter((j) => j !== i).map((j) => [i, j]))
function targets(id: string): number[][] {
  if (id === 'stockpot' || id === 'hush') return [[]]
  if (id === 'thin-slice' || id === 'sleight' || id === 'long-fork') return targets2
  return targets1
}

function validTarget(s: State, id: string, target: number[]): boolean {
  if (target.length !== targets(id)[0]!.length || !target.every((i) => indices.includes(i))) return false
  const i = target[0]!,
    j = target[1]!
  if (target.length === 2 && i === j) return false
  switch (id) {
    case 'thin-slice':
    case 'whole-roast':
      return s.cuts[i]!.meat > 0
    case 'sleight':
    case 'skim':
      return s.cuts[i]!.bones > 0
    case 'long-fork':
      return s.split.includes(i) !== s.split.includes(j)
    case 'pepper-mill':
      return s.cuts.some((cut, k) => cut.spice > 0 && s.split.includes(k) !== s.split.includes(i))
    default:
      return true
  }
}

// No pass action is needed. The next stage is always legal without using a card.
// A caller modelling a hidden hand may supply a possible draw instead.
export function actions(state: State, seat: Seat, hand = state.diners[seat].hand): Action[] {
  const moves: Action[] = []
  for (const id of hand) {
    if (!available(state, seat, id)) continue
    for (const target of targets(id)) {
      if (id === 'long-fork' && !state.split.includes(target[0]!)) continue
      if (validTarget(state, id, target)) moves.push({ id, targets: target.slice() })
    }
  }
  return moves
}

// Use ready-made broth first to preserve loose bones for technique costs.
// Only the exact number of pairs being spent gets cooked.
function spend(diner: Diner, bowls: number): Diner {
  return {
    ...diner,
    broth: Math.max(0, diner.broth - bowls),
    bones: diner.bones - Math.max(0, bowls - diner.broth) * 2,
  }
}

export function use(state: State, seat: Seat, action: Action): State {
  const { id, targets } = action
  const owner = state.diners[seat]
  if (!owner.hand.includes(id) || !available(state, seat, id) || !validTarget(state, id, targets)) {
    throw new Error('Illegal technique, cost or target')
  }
  let diner: Diner = {
    ...owner,
    bones: owner.bones - cost(owner, id, state.forkFee),
    hand: owner.hand.filter((card) => card !== id),
    spent: [...owner.spent, id],
  }
  const cuts = state.cuts.map((cut) => ({ ...cut }))
  const i = targets[0]!,
    j = targets[1]!
  const a = cuts[i]!,
    b = cuts[j]!
  let split = state.split
  switch (id) {
    case 'thin-slice':
      a.meat--
      b.meat++
      break
    case 'whole-roast':
      a.meat *= 2
      break
    case 'extra-helping':
      a.meat += 2
      break
    case 'stockpot':
      diner.bones--
      diner.broth++
      break
    case 'marrow':
      diner = spend(diner, 1)
      diner.bones += 2
      a.bones++
      break
    case 'skim':
      a.bones--
      diner.bones++
      break
    case 'pepper-mill':
      for (let k = 0; k < cuts.length; k++) {
        if (split.includes(i) === split.includes(k)) continue
        a.spice += cuts[k]!.spice
        cuts[k]!.spice = 0
      }
      break
    case 'hot-sauce':
      a.spice += 2
      break
    case 'saffron':
      a.spice++
      break
    case 'long-fork':
      split = split.map((k) => (k === i ? j : k === j ? i : k)).sort((x, y) => x - y)
      break
    case 'sleight':
      b.bones += a.bones
      a.bones = 0
      break
    case 'hush':
      // This is consumed by available() when the chooser considers a reply.
      break
    default:
      throw new Error('Unknown technique')
  }
  const result: State = { ...state, cuts, split, diners: [...state.diners], played: [...state.played] }
  result.diners[seat] = diner
  result.played[seat] = { id, targets: targets.slice() }
  return result
}

export function drinks(diner: Diner): Drink[] {
  const options: Drink[] = []
  const bowls = stock(diner)
  for (let appetite = 0; appetite <= bowls; appetite++) {
    for (let glory = 0; glory <= bowls - appetite; glory++) options.push({ appetite, glory })
  }
  return options
}

export function meal(diner: Diner, cuts: Cut[], drink: Drink = { appetite: 0, glory: 0 }): Meal {
  const { appetite, glory } = drink
  if (
    !Number.isInteger(appetite) ||
    !Number.isInteger(glory) ||
    appetite < 0 ||
    glory < 0 ||
    appetite + glory > stock(diner)
  ) {
    throw new Error('Drink only carried broth or stored bone pairs')
  }
  let meat = 0,
    bones = 0,
    spice = 0
  for (const cut of cuts) {
    meat += cut.meat
    bones += cut.bones
    spice += cut.spice
  }
  const capacity = 4 + spice + 2 * appetite
  const eat = Math.min(capacity, meat)
  return { eat, spoil: meat - eat, capacity, gain: 2 * eat + 3 * glory, bones, meat, spice }
}

export function eat(state: State, platterForSeat0: Seat, orders: [Drink, Drink]): State {
  if (
    state.over ||
    state.eaten ||
    state.split.length !== 2 ||
    (platterForSeat0 !== 0 && platterForSeat0 !== 1)
  ) {
    throw new Error('Choose a platter after dividing')
  }
  function serve(seat: Seat, side: Seat): Diner {
    const diner = state.diners[seat]
    const choice = orders[seat]
    const portion = meal(diner, plate(state, side), choice)
    const after = spend(diner, choice.appetite + choice.glory)
    after.glory += portion.gain
    after.bones += portion.bones
    return after
  }
  return {
    ...state,
    eaten: true,
    diners: [serve(0, platterForSeat0), serve(1, platterForSeat0 === 0 ? 1 : 0)],
  }
}

export function canWake(state: State, seat: Seat): boolean {
  return state.eaten && !state.over && state.course < 6 && stock(state.diners[seat]) >= 2
}

// Offer the wake decision to the carver first. Passing the other seat implies
// that the carver declined. Waking closes immediately without a final toast.
export function advance(state: State, wake: Seat | null = null): State {
  if (state.over || !state.eaten) throw new Error('Finish the course first')
  if (wake !== null) {
    if (!canWake(state, wake)) throw new Error('Cannot wake the king')
    const diners: [Diner, Diner] = [...state.diners]
    diners[wake] = spend(diners[wake], 2)
    return { ...state, diners, over: true, wake }
  }
  if (state.course === 6) {
    const toast = (diner: Diner) => {
      const bowls = stock(diner)
      return { ...spend(diner, bowls), glory: diner.glory + 3 * bowls }
    }
    return { ...state, diners: [toast(state.diners[0]), toast(state.diners[1])], over: true }
  }
  const course = state.course + 1
  function draw(seat: Seat) {
    const diner = state.diners[seat]
    const card = handFor(diner.pair, state.seed, seat, state.openings)[course]!
    return { ...diner, hand: [...diner.hand, card] }
  }
  return {
    ...state,
    course,
    diners: [draw(0), draw(1)],
    cuts: deal(state.seed, course),
    carver: state.carver === 0 ? 1 : 0,
    next: heaviest(state.seed, course),
    split: [],
    played: [null, null],
    eaten: false,
  }
}
