// Larger matched sample for the opening revision. Separately, on the final
// holdout, withhold each technique drawn by more than half the winners.
import { campaign, name, pairs, type Variant } from './matches.ts'
import { seats } from './probes.ts'
import { carve } from '../src/ai.ts'
import { cards, initial } from '../src/rules.ts'

function summarize(variant: Variant, base: number, replicates: number) {
  const games = campaign(base, replicates, 'gullet', variant)
  const scores = pairs.map((pair) => {
    const margins = games.flatMap((g) =>
      seats.filter((i) => g.pair[i] === name(pair)).map((i) => (i === 0 ? g.diff : -g.diff)),
    )
    const points = margins.reduce((n, d) => n + (Math.sign(d) + 1) / 2, 0)
    return ((100 * points) / margins.length).toFixed(1) + '%'
  })
  const label = typeof variant === 'string' ? variant : 'Skip ' + cards[variant.omit]!.name
  console.log(`| ${label} | ${scores.join(' | ')} | ${games.filter((g) => g.wake !== null).length} |`)
  return games
}

function header(label: string) {
  console.log(`| ${label} | ${pairs.map(name).join(' | ')} | Wakes |`)
  console.log('|---|---|---|---|---|---|---|---|')
}

header('Opening')
summarize('empty-stock', 11000, 30)
summarize('standard', 11000, 30)

console.log()
header('Matched play')
const winners = summarize('standard', 73000, 10)
  .filter((g) => g.diff !== 0)
  .map((g) => g.cards[g.diff > 0 ? 0 : 1]!)
for (const omit of Object.keys(cards)) {
  if (winners.filter((hand) => hand.includes(omit)).length > winners.length / 2) {
    summarize({ omit }, 73000, 10)
  }
}

// Separate deck effects from starting reserves. Each pair carves against the
// same rival, same deal and one bone apiece. Only the focal pair changes.
const seeds = Array.from({ length: 128 }, (_, i) => 91000 + i)
const cuts = pairs.map((pair) =>
  seeds.map((seed) => {
    const s = initial(seed, [pair, ['Cooks', 'Jesters']])
    for (const d of s.diners) d.bones = 1
    return carve(s).split.join('')
  }),
)
const disagreement = seeds.filter((_, i) => new Set(cuts.map((s) => s[i])).size > 1)
console.log(`\nDifferent splits on ${disagreement.length}/${seeds.length} common openings with equal stock.`)
