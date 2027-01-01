import { rivals, type Rival } from './ai.ts'
import { cards, starterPairs, type Pair, type Starters, type Seat } from './rules.ts'
import type { Game, Setup } from './game.ts'

type Dossier = {
  name: string
  trait: string
  weakness: string
  tells: string
  pair: Pair
  favorites: string[]
}
export const court: Record<Rival, Dossier> = {
  glutton: {
    name: 'The Glutton',
    trait: 'Insatiable',
    weakness: 'He chases bites he can eat right now. Give him a full stomach and keep the bones.',
    tells: 'Spice can make him lean in when it lets him finish another bite.',
    pair: ['Butchers', 'Jesters'],
    favorites: ['whole-roast', 'extra-helping', 'hot-sauce'],
  },
  gourmand: {
    name: 'The Gourmand',
    trait: 'Particular',
    weakness: 'He loves meat with spice, even when he has plenty of appetite. Season the smaller joint.',
    tells: 'A bare roast rarely earns the same grin as one with a little heat.',
    pair: ['Cooks', 'Spicers'],
    favorites: ['pepper-mill', 'hot-sauce', 'saffron'],
  },
  gullet: {
    name: 'Gullet',
    trait: 'The Hoarder',
    weakness:
      'He wants a second bowl badly enough to give up a bite. Check your lead before you let him brew it.',
    tells: 'Watch his eyes drop to the stock when a bone could complete a pair.',
    pair: ['Butchers', 'Cooks'],
    favorites: ['skim', 'stockpot', 'extra-helping'],
  },
  miser: {
    name: 'The Miser',
    trait: 'Possessive',
    weakness: 'He hates spending his bones. Bait him with loose bones even when he has enough to close.',
    tells: 'His eyes linger on the pot even after he has two bowls.',
    pair: ['Cooks', 'Jesters'],
    favorites: ['skim', 'marrow', 'sleight'],
  },
  jester: {
    name: 'The Jester',
    trait: 'Mischievous',
    weakness:
      'He loves making your meat spoil. Let him strand you with a big platter you can rescue with broth.',
    tells: 'That grin might be about the waste on your plate.',
    pair: ['Butchers', 'Jesters'],
    favorites: ['hush', 'long-fork', 'sleight'],
  },
  chamberlain: {
    name: 'The Chamberlain',
    trait: 'Calculating',
    weakness:
      'He plans around the next heavy cut and saves his best tricks. Bank glory and threaten to close before his plans pay off.',
    tells: 'A hesitant glance at his stock can mean he is saving it for the next course.',
    pair: ['Spicers', 'Jesters'],
    favorites: ['sleight', 'hot-sauce', 'saffron'],
  },
}
export const titleOf = (id: Rival) => court[id].name
export const inSentence = (id: Rival) => titleOf(id).replace(/^The /, 'the ')
export const shortName = (id: Rival) => titleOf(id).replace(/^The /, '')
export const rivalOf = (g: Game) => g.setup.rival ?? 'gullet'
export const foe = (g: Game) => titleOf(rivalOf(g))
export const person = (g: Game, seat: Seat) => (seat === 0 ? 'You' : foe(g))

export const strengths = [0.5, 1, 1.5] as const
// A reproducible invitation from the paired study. It uses an ordinary deal.
export const wager = {
  seed: 622534,
  pair: ['Butchers', 'Spicers'] as Pair,
  starters: ['thin-slice', 'hot-sauce'] as Starters,
}
export type Tour = {
  seed: number
  wins: [number, number][]
  // Absent in classic cups, including existing saves. One entry per earlier
  // victory in Royal Kitchens. Only the last entry limits preparation.
  royalKitchens?: Starters[]
}
export const resting = (tour?: Tour) => tour?.royalKitchens?.at(-1)
export const openingsFor = (pair: Pair, rest?: Starters) =>
  starterPairs(pair).filter((p) => !rest || !p.some((id) => rest.includes(id)))

function validHistory(tour: Tour) {
  const history = tour.royalKitchens
  if (history === undefined) return true
  if (!Array.isArray(history) || history.length !== tour.wins.length) return false
  for (const [i, pair] of history.entries()) {
    if (!Array.isArray(pair) || pair.length !== 2) return false
    const [a, b] = pair
    if (
      typeof a !== 'string' ||
      typeof b !== 'string' ||
      !Object.hasOwn(cards, a) ||
      !Object.hasOwn(cards, b)
    )
      return false
    const options = openingsFor([cards[a]!.faction, cards[b]!.faction], history[i - 1])
    if (!options.some((p) => p[0] === a && p[1] === b)) return false
  }
  return true
}
export const stages = (seed: number): Rival[] => [
  'glutton',
  (['gourmand', 'miser', 'gullet', 'jester'] as const)[seed % 4]!,
  'chamberlain',
]
export const victory = (g: Game) => g.step === 'end' && g.s.diners[0].glory > g.s.diners[1].glory
export const champion = (g: Game) => g.setup.tour?.wins.length === 2 && victory(g)
export function afterBout(g: Game): Tour {
  const tour = g.setup.tour
  if (!tour || !victory(g) || champion(g)) throw new Error('No further opponent')
  const next: Tour = { seed: tour.seed, wins: [...tour.wins, [g.s.diners[0].glory, g.s.diners[1].glory]] }
  if (tour.royalKitchens) next.royalKitchens = [...tour.royalKitchens, [...g.setup.starters!]]
  return next
}
export const boutSeed = ({ seed, wins }: Tour) => (seed + Math.imul(wins.length, 0x9e3779b1)) >>> 0
export function checkSetup(s: Setup) {
  if (s.rival !== undefined && !rivals.includes(s.rival)) throw new Error('Unknown rival')
  if (s.habit !== undefined && !strengths.some((n) => n === s.habit)) throw new Error('Invalid intensity')
  if (!Array.isArray(s.pairs) || s.pairs.length !== 2 || !s.pairs.every((p) => Array.isArray(p)))
    throw new Error('Invalid kitchens')
  if (s.starters !== undefined && !Array.isArray(s.starters)) throw new Error('Invalid starters')
  const t = s.tour
  if (t !== undefined) {
    if (
      !s.starters ||
      !s.rival ||
      !Number.isSafeInteger(t.seed) ||
      t.seed < 0 ||
      t.seed > 0xffffffff ||
      !Array.isArray(t.wins) ||
      t.wins.length > 2 ||
      !t.wins.every(
        (w) =>
          Array.isArray(w) &&
          w.length === 2 &&
          w.every((n) => Number.isSafeInteger(n) && n >= 0) &&
          w[0] > w[1],
      ) ||
      !validHistory(t) ||
      s.starters.some((id) => resting(t)?.includes(id)) ||
      stages(t.seed)[t.wins.length] !== s.rival ||
      s.seed !== boutSeed(t) ||
      s.habit !== 1 ||
      s.pairs[1].join() !== court[s.rival].pair.join()
    )
      throw new Error('Invalid tournament')
  }
}
export function preparation(pair: Pair, rival?: Rival, rest?: Starters): Starters {
  const preferred = rival
    ? court[rival].favorites
    : ['thin-slice', 'hot-sauce', 'skim', 'long-fork', 'saffron', 'extra-helping']
  const grade = (p: Starters) =>
    p.reduce(
      (sum, id) =>
        sum +
        (preferred.includes(id) ? 10 - preferred.indexOf(id) : 0) +
        (cards[id]!.role === 'either' ? 0 : 1),
      0,
    )
  return openingsFor(pair, rest).reduce((a, b) => (grade(a) >= grade(b) ? a : b))
}
