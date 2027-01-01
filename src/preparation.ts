import type { Rival } from './ai.ts'
import { boutSeed, court, openingsFor, preparation, resting, type Tour } from './court.ts'
import { opening, type Setup } from './game.ts'
import type { Pair, Starters, Faction, Seat } from './rules.ts'
import { tournamentSlot, type Session } from './session.ts'

export type Draft = {
  rival: Rival
  habit: number
  tour?: Tour
  pair: Faction[]
  enemy: Faction[]
  preview: Faction[]
  starters: Starters
  // No effect on legality, card order or the rival's evaluation.
  marked?: string
  reminder?: string
}

export function prepare(session: Session, rival: Rival, tour?: Tour): Draft {
  const last =
    (tour ? session.slots[tournamentSlot(tour)] : session.slots.duel)?.setup ??
    session.slots.duel?.setup ??
    opening
  const pair = last.pairs[0]
  const retry = tour?.royalKitchens && last.tour === tour
  return {
    rival,
    habit: tour ? 1 : (session.intensity[rival] ?? 1),
    tour,
    pair: [...pair],
    preview: [...pair],
    marked: retry ? session.marked : undefined,
    reminder: tour?.royalKitchens && tour.wins.length && !retry ? session.marked : undefined,
    enemy: [...(!tour && last.rival === rival ? last.pairs[1] : court[rival].pair)],
    starters:
      last.starters && !last.starters.some((id) => resting(tour)?.includes(id))
        ? [...last.starters]
        : preparation(pair, undefined, resting(tour)),
  }
}

export function selectKitchen(draft: Draft, who: 'pair' | 'enemy' | 'preview', kitchen: Faction) {
  const pair = draft[who]
  if (pair.includes(kitchen)) pair.splice(pair.indexOf(kitchen), 1)
  else {
    if (pair.length === 2) pair.shift()
    pair.push(kitchen)
  }
  if (who === 'pair' && pair.length === 2) {
    const rest = resting(draft.tour)
    const options = openingsFor(pair as Pair, rest)
    const keep = (p: Starters) => Number(p[0] === draft.starters[0]) + Number(p[1] === draft.starters[1])
    draft.starters = options.reduce(
      (best, p) => (keep(p) > keep(best) ? p : best),
      preparation(pair as Pair, undefined, rest),
    )
  }
}
export function candidate(draft: Draft, role: Seat, id: string) {
  if (draft.pair.length !== 2) return
  const options = openingsFor(draft.pair as Pair, resting(draft.tour)).filter((p) => p[role] === id)
  if (!options.length) return
  return options.find((p) => p[1 - role] === draft.starters[1 - role]) ?? options[0]!
}
export function selectTechnique(draft: Draft, role: Seat, id: string) {
  const next = candidate(draft, role, id)
  if (next) draft.starters = next
}

export function matchFrom(draft: Draft, seed: number): Setup {
  const { pair, enemy, rival, habit, tour, starters } = draft
  return {
    rival,
    habit,
    seed: tour ? boutSeed(tour) : seed,
    pairs: [[...pair] as Pair, [...enemy] as Pair],
    starters: [...starters],
    tour,
  }
}
