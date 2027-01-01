// Learn only from practice deals. Every opening sees the same food, rival
// policy and starting role. Keep training completely separate from evaluation.
import { rivals, type Rival } from '../src/ai.ts'
import { court, preparation } from '../src/court.ts'
import { starterPairs } from '../src/rules.ts'
import { game, pairs } from './matches.ts'

export const cohorts = 8
export const practiceDeals = 96
export const practiceBase = 520000
export const choices = pairs.flatMap((pair) => starterPairs(pair).map((cards) => ({ pair, cards })))
export type Opening = (typeof choices)[number]
export type Fit = Record<Rival, { wins: number; margin: number }[]>

export function play(seed: number, guest: Rival, opening: Opening, omit?: string) {
  const rivalPair = court[guest].pair
  return game(seed, [opening.pair, rivalPair], 0, 'reader', omit ? { omit, seat: 0 } : 'standard', {
    rival: { strategy: guest, habit: 1 },
    openings: [opening.cards, preparation(rivalPair, guest)],
  })
}

export function practice(index: number, count = practiceDeals) {
  const fit = {} as Fit
  const base = practiceBase + index * practiceDeals
  for (const guest of rivals) {
    fit[guest] = choices.map((opening) => {
      let wins = 0
      let margin = 0
      for (let i = 0; i < count; i++) {
        const { diff } = play(base + i, guest, opening)
        if (diff > 0) wins++
        margin += diff
      }
      return { wins, margin }
    })
  }
  return fit
}

// Same practice outcomes, pooled over independent cohorts. This checks
// whether a very familiar menu collapses onto a repeating opening sequence.
export function pool(fits: Fit[]): Fit {
  const result = {} as Fit
  for (const rival of rivals) {
    result[rival] = choices.map((_, i) =>
      fits.reduce(
        (total, fit) => {
          const entry = fit[rival][i]!
          return { wins: total.wins + entry.wins, margin: total.margin + entry.margin }
        },
        { wins: 0, margin: 0 },
      ),
    )
  }
  return result
}
