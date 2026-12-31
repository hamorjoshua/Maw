// Rotating kitchen panels mirror both opening roles. The household panels
// use the opening roles and prepared cards from the playable game.
import assert from 'node:assert/strict'
import { choose, readTable, rivals, type Rival, type Strategy } from '../src/ai.ts'
import { divide, initial, type Pair, type Seat, type ForkFee, splits, use } from '../src/rules.ts'
import { court, preparation } from '../src/court.ts'
import { appraisal } from '../src/tells.ts'
import { decoys } from './decoys.ts'
import { campaign, game, name, pairs, type Game } from './matches.ts'
import { seats } from './probes.ts'

const sum = (a: number[]) => a.reduce((n, x) => n + x, 0)
const mean = (a: number[]) => sum(a) / a.length
const pct = (p: number) => (100 * p).toFixed(1) + '%'
const point = (g: Game, i: Seat) => (Math.sign(i ? -g.diff : g.diff) + 1) / 2
const fork = 'long-fork'

// Scores are paired within a game. Cluster the error by seed since the two
// starting roles, and often both seats of a game, share the same food.
type Difference = { seed: number; change: number }
function contrast(rows: Difference[]) {
  const delta = mean(rows.map((r) => r.change))
  const residuals = new Map<number, number>()
  for (const { seed, change } of rows) residuals.set(seed, (residuals.get(seed) ?? 0) + change - delta)
  const n = residuals.size
  const se = Math.sqrt((n / (n - 1)) * sum([...residuals.values()].map((x) => x * x))) / rows.length
  return `${(100 * delta).toFixed(1)} ± ${(196 * se).toFixed(1)}`
}

function paired(arm: Game[], control: Game[], seat: Seat) {
  assert.equal(arm.length, control.length)
  return arm.map((g, i) => {
    const old = control[i]!
    assert.equal(g.seed, old.seed)
    assert.equal(g.start, old.start)
    assert.deepEqual(g.pair, old.pair)
    return { seed: g.seed, change: point(g, seat) - point(old, seat) }
  })
}

function record(arm: Game[], seat: Seat) {
  const score = arm.map((g) => point(g, seat))
  return [1, 0.5, 0].map((p) => score.filter((x) => p === x).length).join(' / ') + ' | ' + pct(mean(score))
}

function behavior(arm: Game[], rival: Rival) {
  const rows = arm.flatMap((g) => g.rounds)
  return mean(
    rows.map((r) => {
      const d = r.diners[1]!
      switch (rival) {
        case 'glutton':
          return d.eaten
        case 'gourmand':
          return Math.min(d.spice, d.eaten)
        case 'gullet':
          return d.saved
        case 'miser':
          return d.paid
        case 'jester':
          return r.diners[0]!.spoiled
        case 'chamberlain':
          return Number(!d.card)
      }
    }),
  ).toFixed(3)
}

function opponents() {
  console.log('| Rival | W / D / L | Score | Habit off | Paired change | Behavior off → on |')
  console.log('|---|---|---|---|---|---|')
  for (const strategy of rivals) {
    const run = (habit: number) => campaign(121000, 10, 'planner', 'standard', { rival: { strategy, habit } })
    const off = run(0),
      on = run(1)
    const shift = contrast(paired(on, off, 1))
    console.log(
      `| ${strategy} | ${record(on, 1)} | ${pct(mean(off.map((g) => point(g, 1))))} | ${shift} | ${behavior(off, strategy)} → ${behavior(on, strategy)} |`,
    )
  }
}

const lineup = (g: Game) => g.pair.map((label) => pairs.find((p) => name(p) === label)!) as [Pair, Pair]
const drew = (g: Game, i: Seat) => g.cards[i]!.includes(fork)
const played = (g: Game, i: Seat) => g.rounds.some((r) => r.diners[i]!.card === fork)
function kitchenScores(arm: Game[]) {
  return pairs
    .map((pair) =>
      pct(mean(arm.flatMap((g) => seats.filter((i) => g.pair[i] === name(pair)).map((i) => point(g, i))))),
    )
    .join(' | ')
}

function forkStudy() {
  const run = (forkFee: ForkFee) => campaign(151000, 30, 'gullet', 'standard', { forkFee })
  const normal = run(0)
  console.log(
    '| Cost rule | Drawn | Played | Winners holding | Opening carver | Wakes | Outcomes changed | ' +
      pairs.map(name).join(' | ') +
      ' |',
  )
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|')
  const marginal: string[] = []
  for (const fee of [0, 'flat', 1, Infinity] as const) {
    const arm = fee === 0 ? normal : run(fee)
    const outcomes = paired(arm, normal, 0).filter((r) => r.change !== 0).length
    const owners = arm.flatMap((g) => seats.filter((i) => drew(g, i)).map((i) => ({ g, i })))
    const use = owners.filter(({ g, i }) => played(g, i)).length
    const winners = arm.filter((g) => g.diff !== 0)
    const drawn = winners.filter((g) => drew(g, g.diff > 0 ? 0 : 1)).length
    const opener = pct(mean(arm.map((g) => point(g, g.start))))
    const label = fee === Infinity ? 'Unavailable' : fee === 'flat' ? 'Flat one' : '+' + fee
    console.log(
      `| ${label} | ${owners.length} | ${use} | ${drawn} / ${winners.length} | ${opener} | ${arm.filter((g) => g.wake !== null).length} | ${outcomes} | ${kitchenScores(arm)} |`,
    )
    if (fee === Infinity) {
      assert.equal(use, 0)
      continue
    }

    // A withheld card is still drawn and counted as held. The other seat
    // retains its real hand and can still use the Fork. No replacement draw.
    const effect = owners.map(({ g, i }) => {
      const skip = game(g.seed, lineup(g), g.start, 'gullet', { omit: fork, seat: i }, { forkFee: fee })
      assert(drew(skip, i) && !played(skip, i))
      return { seed: g.seed, change: point(g, i) - point(skip, i) }
    })
    const higher = effect.filter((r) => r.change > 0).length
    const lower = effect.filter((r) => r.change < 0).length
    marginal.push(
      `| ${label} | ${effect.length} | ${higher} | ${lower} | ${effect.length - higher - lower} | ${contrast(effect)} |`,
    )
  }
  console.log('\n| Cost rule | Drawn seats | Better | Worse | Same | Score benefit |')
  console.log('|---|---|---|---|---|---|')
  console.log(marginal.join('\n'))
}

function prepared() {
  console.log('| Cost | Table card | W / D / L | Score | BJ | CJ | SJ | Difference vs Sleight |')
  console.log('|---|---|---|---|---|---|---|---|')
  for (const forkFee of [0, 'flat', 1] as const) {
    let comparison: Game[] = []
    for (const card of ['sleight', fork]) {
      let seed = 161000
      const groups = pairs
        .filter((p) => p.includes('Jesters'))
        .map((pair) => {
          const games = []
          for (const strategy of rivals) {
            const rival = court[strategy].pair
            for (let i = 0; i < 20; ++i) {
              for (const start of seats) {
                games.push(
                  game(seed, [pair, rival], start, 'reader', 'standard', {
                    openings: [['hush', card], preparation(rival, strategy)],
                    rival: { strategy },
                    forkFee,
                  }),
                )
              }
              seed++
            }
          }
          return games
        })
      const ratings = groups.map((gs) => pct(mean(gs.map((g) => point(g, 0)))))
      const all = groups.flat()
      if (card === 'sleight') comparison = all
      const delta = card === fork ? contrast(paired(all, comparison, 0)) : '—'
      console.log(
        `| ${forkFee === 'flat' ? 'Flat one' : '+' + forkFee} | ${card} | ${record(all, 0)} | ${ratings.join(' | ')} | ${delta} |`,
      )
    }
  }
}

function lures() {
  console.log('| Rival | Half strength | Changed picks | Improved deals | Score gain |')
  console.log('|---|---|---|---|---|')
  for (const rival of rivals) {
    const d = decoys(rival)
    console.log(
      `| ${rival} | ${d.half} | ${d.changed} / ${d.count * 10} | ${d.improved} / ${d.count} | ${(100 * d.meanGain).toFixed(2)} pp |`,
    )
  }
}

// These panels use the same opening carver, prepared starters and preferred
// kitchens as the phone. The earlier isolation panel rotates all pairs instead.
const human: Pair = ['Butchers', 'Spicers']
function matches(strategy: Rival, other: Pair, policy: Strategy, base: number, n: number) {
  return Array.from({ length: n }, (_, i) =>
    game(base + i, [human, other], 0, policy, 'standard', {
      openings: [preparation(human), preparation(other, strategy)],
      rival: { strategy },
    }),
  )
}
function pilot() {
  console.log('| Glutton kitchens | Player score | First course losses |')
  console.log('|---|---|---|')
  for (const other of pairs) {
    const gs = matches('glutton', other, 'balanced', 172000, 120)
    console.log(
      `| ${name(other)} | ${pct(mean(gs.map((g) => point(g, 0))))} | ${gs.filter((g) => g.rounds.length === 1 && g.wake === 1).length} / 120 |`,
    )
  }
}
function household() {
  console.log('| Rival | Kitchens | Balanced | Reader | Planner | First course losses B / R / P |')
  console.log('|---|---|---|---|---|---|')
  for (const strategy of rivals) {
    const other = court[strategy].pair
    const arms = (['balanced', 'reader', 'planner'] as const).map((policy) =>
      matches(strategy, other, policy, 181000, 200),
    )
    const scores = arms.map((gs) => pct(mean(gs.map((g) => point(g, 0)))))
    const early = arms.map((gs) => gs.filter((g) => g.rounds.length === 1 && g.wake === 1).length)
    console.log(`| ${strategy} | ${name(other)} | ${scores.join(' | ')} | ${early.join(' / ')} |`)
  }
}
function tells() {
  console.log(
    '| Rival | Waits | Pre-card preference reversed | Reacts per cut | On picked side if noticed | If ignored |',
  )
  console.log('|---|---|---|---|---|---|')
  for (const strategy of rivals) {
    let pause = 0,
      flip = 0,
      noticed = 0,
      chosen = 0,
      missed = 0,
      total = 0
    const other = court[strategy].pair
    for (let i = 0; i < 100; i++) {
      const base = initial(191000 + i, [human, other], 0, [preparation(human), preparation(other, strategy)])
      for (const split of splits) {
        const s = divide(base, split)
        const pose = appraisal(s, strategy)
        const { values } = readTable(s, strategy)
        const { side, action } = choose(s, { strategy })
        const final = action ? use(s, 1, action) : s
        pause += Number(pose.close)
        flip += Number(side !== Number(values[1] > values[0]))
        s.cuts.forEach((_, j) => {
          const reacts = pose.interest(j) !== 'idle'
          const received = final.split.includes(j) === (side === 0)
          noticed += Number(reacts)
          chosen += Number(received && reacts)
          missed += Number(received && !reacts)
          total++
        })
      }
    }
    console.log(
      `| ${strategy} | ${pause} | ${flip} | ${pct(noticed / total)} | ${pct(chosen / noticed)} | ${pct(missed / (total - noticed))} |`,
    )
  }
}
const panels = { opponents, lures, pilot, household, tells, fork: forkStudy, prepared }
const arg = process.argv[2]
if (arg && !Object.hasOwn(panels, arg)) throw new Error('Choose ' + Object.keys(panels).join(', '))
for (const [id, run] of Object.entries(panels)) {
  if (!arg || arg === id) {
    console.log('\n## ' + id + '\n')
    run()
  }
}
