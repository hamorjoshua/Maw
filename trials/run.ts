// Run via Node's built-in TypeScript support. No browser, storage or wall clock.
import assert from 'node:assert/strict'
import { parseArgs } from 'node:util'
import { cards, factions } from '../src/rules.ts'
import { campaign, name, pairs, type Game } from './matches.ts'
import { probes, seats } from './probes.ts'

const { values } = parseArgs({
  options: {
    base: { type: 'string', default: '73000' },
    json: { type: 'boolean' },
  },
})
const base = Number(values.base)
assert(Number.isSafeInteger(base) && base >= 0 && base < 2 ** 32 - 210)
const repeats = 10
const modes = ['random', 'balanced', 'greedy', 'reader', 'planner', 'gullet'] as const
const arms = modes.map((mode) => campaign(base, repeats, mode))
const normal = arms.at(-1)!
const reversed = campaign(base, repeats, 'gullet', 'carver-picks')
assert.equal(normal.length, 420)
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)
const mean = (v: number[]) => sum(v) / v.length
const pct = (n: number) => (100 * n).toFixed(1) + '%'
const points = (margin: number) => (Math.sign(margin) + 1) / 2

// Compare results within each deal, collapsing both opening roles to one
// observation. The two games of a seed are dependent.
function contrast(arm: Game[]) {
  const paired = []
  for (let i = 0; i < arm.length; i += 2) {
    const deltas = seats.map((j) => {
      const a = arm[i + j]!,
        b = normal[i + j]!
      assert.equal(a.seed, b.seed)
      assert.equal(a.start, b.start)
      assert.deepEqual(a.pair, b.pair)
      return points(a.diff) - points(b.diff)
    })
    paired.push(mean(deltas))
  }
  const delta = mean(paired)
  const se = Math.sqrt(sum(paired.map((d) => (d - delta) ** 2)) / (paired.length - 1) / paired.length)
  return `${(delta * 100).toFixed(1)} ± ${(1.96 * se * 100).toFixed(1)}`
}

function record(margins: number[]) {
  const n = (sign: number) => margins.filter((d) => Math.sign(d) === sign).length
  return `${n(1)} / ${n(0)} / ${n(-1)} | ${pct(mean(margins.map(points)))}`
}

function report() {
  const lines = [
    '# Maw trial results',
    '',
    `Each row uses the same ${normal.length} match setups against Gullet, seeds ${base}–${base + normal.length / 2 - 1}. Score counts draws as half. The last column is the paired change in score from the Gullet row, in percentage points, with an approximate 95% interval half-width over 210 seeds. Both starting roles stay together.`,
    '',
    '| Strategy | W / D / L | Score | Mean margin | Mean bowls kept | Woke first | Paired change |',
    '|---|---|---|---|---|---|---|',
  ]
  for (const [i, arm] of arms.entries()) {
    const margins = arm.map((g) => g.diff)
    const held = arm.flatMap((g) => g.rounds.map((r) => r.diners[0]!.saved))
    lines.push(
      `| ${modes[i]} | ${record(margins)} | ${mean(margins).toFixed(2)} | ${mean(held).toFixed(2)} | ${arm.filter((g) => g.wake === 0).length} | ${contrast(arm)} |`,
    )
  }
  lines.push(
    '',
    '## Gullet against Gullet',
    '',
    '| First pick | Courses played | Mean meat gap | Two attractive plates | Carver swing | Wakes | Draws |',
    '|---|---|---|---|---|---|---|',
  )
  for (const arm of [normal, reversed]) {
    const rs = arm.flatMap((g) => g.rounds)
    const meat = mean(rs.map((r) => r.meatGap)).toFixed(2)
    const swing = mean(rs.map((r) => r.swing)).toFixed(2)
    const two = pct(mean(rs.map((r) => +r.attractive)))
    lines.push(
      `| ${arm[0]!.variant === 'carver-picks' ? 'Carver' : 'Chooser'} | ${rs.length} | ${meat} | ${two} | ${swing} | ${arm.filter((g) => g.wake !== null).length} | ${arm.filter((g) => !g.diff).length} |`,
    )
  }
  const end = Array.from({ length: 6 }, (_, i) => normal.filter((g) => g.rounds.length === i + 1).length)
  const starts = normal.map((g) => (g.start === 0 ? g.diff : -g.diff))
  lines.push(
    '',
    `Courses 1 through 6 ended ${end.join(' / ')} matches respectively. The opening carver scored ${pct(mean(starts.map(points)))}.`,
  )
  const games = normal.flatMap((g) =>
    seats.map((i) => ({
      pair: g.pair[i],
      diff: g.diff * (i === 0 ? 1 : -1),
      win: g.wake === i,
      rounds: g.rounds.map((r) => r.diners[i]!),
      cards: g.cards[i]!,
    })),
  )
  const outcomes = normal.filter((g, i) => Math.sign(g.diff) !== Math.sign(reversed[i]!.diff))
  const rounds = normal.flatMap((g) => g.rounds)
  const picks = rounds.filter((r) => r.expected).length
  const down = normal.filter((g) => g.rounds.length > 3 && g.rounds[2]!.score[0] !== g.rounds[2]!.score[1])
  const rallied = down.filter((g) => (g.rounds[2]!.score[0]! - g.rounds[2]!.score[1]!) * g.diff < 0)
  lines.push(
    '',
    `Reversing priority changed the winner or draw in ${outcomes.length}/${normal.length} matches. Under normal rules the carver predicted the chosen side ${picks}/${rounds.length} times. Of ${down.length} matches with a leader after course three and at least one course still to play, the trailing side won ${rallied.length}.`,
    '',
    '| Kitchens | W / D / L | Score | Early wins | Spoil per course | Appetite drinks | Plays by faction B / C / S / J | Paid / plays |',
    '|---|---|---|---|---|---|---|---|',
  )
  for (const pair of pairs) {
    const label = name(pair)
    const group = games.filter((g) => g.pair === label)
    const rs = group.flatMap((g) => g.rounds)
    const styles = factions.map((f) => rs.filter((r) => r.family === f).length)
    const paid = sum(rs.map((r) => r.paid))
    const appetite = sum(rs.map((r) => r.appetite))
    const spoil = mean(rs.map((r) => r.spoiled)).toFixed(2)
    lines.push(
      `| ${label} | ${record(group.map((g) => g.diff))} | ${group.filter((g) => g.win).length} | ${spoil} | ${appetite} | ${styles.join(' / ')} | ${paid} / ${sum(styles)} |`,
    )
  }
  lines.push(
    '',
    '| Technique | Uses | Unused draws | Played if drawn | Drawn in all seats | Drawn by winners |',
    '|---|---|---|---|---|---|',
  )
  const won = games.filter((g) => g.diff > 0)
  for (const [id, card] of Object.entries(cards)) {
    const count = (group: typeof games) => group.filter((g) => g.cards.includes(id)).length
    const drawn = count(games)
    const played = games.filter((g) => g.rounds.some((r) => r.card === id)).length
    lines.push(
      `| ${card.name} | ${played} | ${drawn - played} | ${pct(played / drawn)} | ${pct(drawn / games.length)} | ${pct(count(won) / won.length)} |`,
    )
  }
  return lines.concat('', probes())
}

if (values.json) {
  console.log(JSON.stringify({ arms, reversed }))
} else {
  console.log(report().join('\n'))
}
