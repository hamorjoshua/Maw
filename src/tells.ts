import { readTable, type Rival } from './ai.ts'
import { meal, plate, stock, type State, type Seat } from './rules.ts'

export const cues = {
  idle: '',
  watch: 'Eyes the cut',
  lick: 'Licks his lips',
  doubt: 'Narrows his eyes',
  stock: 'Checks his stock',
  fume: 'Grits his teeth',
  pause: 'Hesitates…',
}
export type Pose = keyof typeof cues

// Deliberately read the two public platters BEFORE a table card. Even sincere
// tells can mislead when an ogre spots a trick at the last moment. No callers
// here may use a hidden card, the deal seed, or the player's pending drink.
export function appraisal(s: State, rival: Rival, habit = 1) {
  const { values, pull } = readTable(s, rival, habit, 1)
  const gap = Math.abs(values[0] - values[1])
  const best: Seat = values[0] >= values[1] ? 0 : 1
  const theirs = meal(s.diners[1], plate(s, best))
  const yours = meal(s.diners[0], plate(s, best === 1 ? 0 : 1))
  const stockist = rival === 'miser' || rival === 'gullet'
  const likelyBroth = stock(s.diners[1]) + Math.floor(((s.diners[1].bones % 2) + theirs.bones) / 2)
  const stockMatters = theirs.bones > 0 && (stockist || likelyBroth >= 2)
  const overgenerous = gap >= 12 || (gap >= 6 && theirs.meat >= yours.meat + 4)
  const close = gap < 2.5
  // A whole combination can be prized even when no single cut stands out.
  const tempted =
    rival === 'gourmand'
      ? theirs.spice >= 2 && theirs.eat >= 3
      : rival === 'jester'
        ? yours.spoil > stock(s.diners[0]) * 2
        : rival === 'glutton'
          ? theirs.eat >= 5 || (theirs.spoil >= 2 && stock(s.diners[1]) > 0)
          : theirs.eat >= 6
  const forecast = rival === 'chamberlain' && !!s.next && s.next.meat - s.next.spice >= 4 && likelyBroth > 0
  // Marginal value alone misses the difference between a useful cut on a
  // hopeless platter and the same cut on a plate he might actually take.
  const lean = 0.4 * Math.min(1, gap / 7)
  const attention = pull.map((n, i) => n * (1 + (s.split.includes(i) === (best === 0) ? lean : -lean)))
  const interest = (i: number): Pose => {
    const cut = s.cuts[i]
    if (!cut || !attention[i] || attention[i]! < Math.max(1.4, Math.max(...attention) * 0.47)) return 'idle'
    if (cut.bones && stockist) return 'stock'
    if (
      (rival === 'glutton' && cut.meat >= 3) ||
      (rival === 'gourmand' && cut.spice > 0) ||
      (rival === 'jester' && tempted)
    )
      return 'lick'
    return 'watch'
  }
  const offer: Pose = overgenerous
    ? 'doubt'
    : stockMatters || forecast
      ? 'stock'
      : tempted
        ? 'lick'
        : close
          ? 'pause'
          : 'watch'
  const take: Pose = stockMatters ? 'stock' : tempted ? 'lick' : overgenerous ? 'doubt' : 'watch'
  return {
    interest,
    offer,
    take,
    close,
    best,
    delay: (close ? 1020 : gap < 7 ? 710 : 470) + (rival === 'chamberlain' ? 180 : 0),
  }
}

// Less patient in the late courses. Timing is decorative and never affects
// a move, a saved game, or the ability to consider a decision indefinitely.
export const patience = (course: number, rival: Rival) =>
  (rival === 'glutton' ? 14000 : rival === 'chamberlain' ? 20000 : 17000) - 1650 * (course - 1)
