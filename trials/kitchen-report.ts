import { cards } from '../src/rules.ts'
import { choices } from './kitchen-fit.ts'
import { arms, classic, current, ahead, fork, middle, type Panel, type Run } from './kitchen-cups.ts'
import { name } from './matches.ts'

const pct = (x: number, n: number) => (n ? ((100 * x) / n).toFixed(1) + '%' : '—')
export const fraction = (x: number, n: number) => (!n ? '—' : x + '/' + n + ' (' + pct(x, n) + ')')
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0)
const mean = (a: number[]) => sum(a) / a.length
const won = (run: Run) => run.won.length === 3
const retries = (r: Run) => r.attempts.filter((a) => a.retry > 0).length
const clean = (r: Run) => won(r) && retries(r) === 0
const kitchen = (option: number) => name(choices[option]!.pair)
const pair = (option: number) => choices[option]!.cards
const key = (option: number) =>
  pair(option)
    .map((id) => cards[id]!.name)
    .join(' + ')
const forkIn = (option: number) => pair(option).includes(fork)
const count = <T>(a: T[], f: (v: T) => boolean) => a.filter(f).length

// Each element is a paired change on one evaluation seed. These intervals
// condition on the fitted rankings. They do not cover refitting uncertainty.
export function points(diffs: number[]) {
  if (diffs.length < 2) return '—'
  const delta = mean(diffs)
  const variance = sum(diffs.map((x) => (x - delta) ** 2)) / (diffs.length - 1)
  return (100 * delta).toFixed(2) + ' ± ' + (196 * Math.sqrt(variance / diffs.length)).toFixed(2)
}

function mode(values: string[]) {
  const counts = new Map<string, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  const [v, n] = [...counts].sort((a, b) => b[1] - a[1])[0]!
  return v + ' (' + pct(n, values.length) + ')'
}

export function report(panels: Panel[], training: number) {
  const samples = panels.flatMap((p) => p.results)
  const lines: string[] = []
  const line = (s = '') => lines.push(s)
  const table = (header: string) => {
    line()
    line('| ' + header + ' |')
    line(
      '|' +
        header
          .split('|')
          .map(() => '---|')
          .join(''),
    )
  }
  const row = (...items: (string | number)[]) => line('| ' + items.join(' | ') + ' |')
  const columns = arms.map((arm, i) => ({ ...arm, runs: samples.map((sample) => sample.runs[i]!) }))
  const free = columns.slice(0, 3)
  line('# Royal Kitchens · paired trial output')
  line()
  line(
    panels.length +
      ' independent practice cohorts × ' +
      training +
      ' practice seeds × 75 preparations × 6 rivals. ' +
      samples.length +
      ' held-out tournament seeds. A draw never advances. Two retries allowed per table.',
  )
  line()
  line(
    'See [the study](KITCHENS.md) for policies, controls, denominators and limitations. All differences use paired percentage points with approximate 95% half-widths.',
  )
  line()
  line('## Three victories')
  table(
    'Policy | No retry | Clear within cap | Retries per start | Retries per clear | Reached final | Switch kitchens | A–B–A among clears',
  )
  for (const { label, runs } of columns) {
    const clears = runs.filter(won)
    const switches = runs.flatMap((r) =>
      r.attempts
        .filter((a) => a.table > 0 && !a.retry)
        .map((a) => kitchen(r.won[a.table - 1]!) !== kitchen(a.option)),
    )
    row(
      label,
      fraction(count(runs, clean), runs.length),
      fraction(clears.length, runs.length),
      mean(runs.map(retries)).toFixed(3),
      clears.length ? mean(clears.map(retries)).toFixed(3) : '—',
      count(runs, (r) => r.attempts.at(-1)!.table === 2),
      fraction(switches.filter(Boolean).length, switches.length),
      fraction(
        count(clears, (r) => key(r.won[0]!) === key(r.won[2]!) && key(r.won[1]!) !== key(r.won[0]!)),
        clears.length,
      ),
    )
  }
  table('Paired policies | No-retry change | Within-cap change | Extra clears | Lost clears')
  for (const [a, b] of [
    [1, 0],
    [2, 0],
    [2, 1],
    [4, 3],
    [5, 3],
    [5, 4],
  ] as const) {
    const test = columns[a]!,
      base = columns[b]!
    const delta = (f: (r: Run) => boolean) => test.runs.map((r, i) => +f(r) - +f(base.runs[i]!))
    const diff = delta(won)
    row(
      test.label + ' minus ' + base.label,
      points(delta(clean)),
      points(diff),
      count(diff, (x) => x > 0),
      count(diff, (x) => x < 0),
    )
  }
  line()
  line('## Opening patterns')
  table(
    'Policy | Attempts | Distinct winning pairs | Most common winning pair | Most common complete sequence | Middle held, final Fork | Fork available at middle | Preferred now | Deferred | Followed through',
  )
  for (const { label, runs, regime } of columns) {
    const pairs = runs.flatMap((r) => r.won.map(key))
    const end = runs.filter((r) => r.attempts.at(-1)!.table === 2)
    const sequence = runs.filter(won).map((r) => r.won.map(key).join(' → '))
    const available = runs.filter((r) => r.open)
    const tempting = available.filter((r) => r.tempted)
    const held = tempting.filter((r) => r.reserved)
    const used = (r: Run) =>
      r.won.length >= 2 &&
      !forkIn(r.won[1]!) &&
      r.attempts.some((a) => a.table === 2 && !a.retry && forkIn(a.option))
    row(
      label,
      sum(runs.map((r) => r.attempts.length)),
      new Set(pairs).size,
      mode(pairs),
      sequence.length ? mode(sequence) : '—',
      fraction(count(end, used), end.length),
      ...(regime === 'Classic'
        ? ['—', '—', '—', '—']
        : [
            available.length,
            tempting.length,
            fraction(held.length, tempting.length),
            fraction(count(held, used), held.length),
          ]),
    )
  }
  line()
  line('## How often each card was prepared')
  const attempts = columns.map(({ runs }) => runs.flatMap((r) => r.attempts))
  table('Technique | ' + columns.map((c) => c.label).join(' | '))
  for (const [id, card] of Object.entries(cards)) {
    row(
      card.name,
      ...attempts.map((a) =>
        pct(
          count(a, (x) => pair(x.option).includes(id)),
          a.length,
        ),
      ),
    )
  }
  line()
  line('## Unrestricted kitchens · Plan policy')
  table(
    'Technique | Prepared | Played when prepared | Won when prepared | Wins gained / lost vs passing | Net wins per 100 preparations | Drawn while resting',
  )
  const actual = attempts[2]!
  for (const [id, card] of Object.entries(cards)) {
    const held = actual.filter((a) => pair(a.option).includes(id))
    const diff = held.map((a) => +a.win - Number(a.without[pair(a.option).indexOf(id)]))
    const canDraw = actual.filter((a) => a.rested?.includes(id))
    row(
      card.name,
      held.length,
      pct(
        count(held, (a) => a.used.includes(id)),
        held.length,
      ),
      pct(
        count(held, (a) => a.win),
        held.length,
      ),
      count(diff, (n) => n > 0) + ' / ' + count(diff, (n) => n < 0),
      diff.length ? (100 * mean(diff)).toFixed(2) : '—',
      fraction(
        count(canDraw, (a) => a.drawn.includes(id)),
        canDraw.length,
      ),
    )
  }
  line()
  line('## Middle guest')
  table(
    'Guest | Classic clear | Rest clear | Plan clear | Plan minus Rest | Plan most common middle start | Win middle on first try | First final starts with Long Fork',
  )
  for (const guest of middle) {
    const cohort = samples.filter((s) => s.middle === guest)
    const entries = cohort.flatMap((s) => s.runs[2]!.attempts.filter((a) => a.table === 1 && !a.retry))
    const finals = cohort.flatMap((s) => s.runs[2]!.attempts.filter((a) => a.table === 2 && !a.retry))
    row(
      guest,
      ...free.map((_, i) =>
        pct(
          count(cohort, (s) => won(s.runs[i]!)),
          cohort.length,
        ),
      ),
      points(cohort.map((s) => +won(s.runs[2]!) - +won(s.runs[1]!))),
      mode(entries.map((a) => kitchen(a.option) + ' ' + key(a.option))),
      fraction(
        count(entries, (a) => a.win),
        entries.length,
      ),
      fraction(
        count(finals, (a) => forkIn(a.option)),
        finals.length,
      ),
    )
  }
  const changes = panels.flatMap((p) =>
    p.seats.flatMap((a, i) =>
      p.seats.slice(i + 1).map((b) => ({
        first: key(a.first) !== key(b.first),
        second: key(a.middle) !== key(b.middle),
        kitchen: kitchen(a.middle) !== kitchen(b.middle),
      })),
    ),
  )
  line()
  line(
    'Changing just the public middle guest changed the planned Glutton pair in ' +
      fraction(
        count(changes, (a) => a.first),
        changes.length,
      ) +
      ' of practice comparisons. With Thin Slice and Hot Sauce resting, it changed the middle pair in ' +
      fraction(
        count(changes, (a) => a.second),
        changes.length,
      ) +
      ' and the middle kitchens in ' +
      fraction(
        count(changes, (a) => a.kitchen),
        changes.length,
      ) +
      '.',
  )
  line()
  line('## Controlled Long Fork crossover')
  table(
    'Middle seat | Deals | Spend now · middle | Hold · middle | Final without Fork | Final with Fork | Spend · both | Hold · both | Hold minus spend · both | Hold minus spend · all three',
  )
  for (const guest of [...middle, 'All']) {
    const games = samples.filter((s) => guest === 'All' || s.middle === guest).map((s) => s.crossover)
    const delta = games.map((g) => Number(g.hold && g.saved) - Number(g.spend && g.spent))
    row(
      guest,
      games.length,
      ...(['spend', 'hold', 'spent', 'saved'] as const).map((k) =>
        pct(
          count(games, (g) => g[k]),
          games.length,
        ),
      ),
      pct(
        count(games, (g) => g.spend && g.spent),
        games.length,
      ),
      pct(
        count(games, (g) => g.hold && g.saved),
        games.length,
      ),
      points(delta),
      points(delta.map((n, i) => (games[i]!.first ? n : 0))),
    )
  }
  line()
  line('## Stability across practice samples')
  table('Cohort | Classic clears | Rest clears | Plan clears | Plan minus Rest')
  for (const [i, { results }] of panels.entries()) {
    row(
      i + 1,
      ...free.map((_, j) =>
        pct(
          count(results, (r) => won(r.runs[j]!)),
          results.length,
        ),
      ),
      points(results.map((r) => +won(r.runs[2]!) - +won(r.runs[1]!))),
    )
  }
  line()
  line('## Sensitivity to more practice')
  line()
  line(
    'All kitchens, one shared fit from ' +
      training * panels.length +
      ' practice deals per guest and preparation. Same ' +
      samples.length +
      ' evaluation seeds as above.',
  )
  table(
    'Policy | No retry | Clear within cap | Retries per start | A–B–A among clean sweeps | A–B–A among clears | Most common winning sequence',
  )
  const aba = (r: Run) => key(r.won[0]!) === key(r.won[2]!) && key(r.won[0]!) !== key(r.won[1]!)
  for (const arm of [classic, current, ahead]) {
    const rows = samples.map((s) => s.experienced[arm]!)
    const completed = rows.filter(won)
    const straight = completed.filter(clean)
    row(
      arms[arm]!.label,
      fraction(straight.length, rows.length),
      fraction(completed.length, rows.length),
      mean(rows.map(retries)).toFixed(3),
      fraction(count(straight, aba), straight.length),
      fraction(count(completed, aba), completed.length),
      completed.length ? mode(completed.map((r) => r.won.map(key).join(' → '))) : '—',
    )
  }
  line()
  const describe = (i: number) => kitchen(i) + ' ' + key(i)
  line(
    'Best fixed script on practice deals · ' + panels[0]!.fixed.map(describe).join(' → ') + '. No retries.',
  )
  table('Middle guest | Fixed script | Plan · no retries | Plan minus fixed')
  for (const guest of [...middle, 'All']) {
    const group = samples.filter((s) => guest === 'All' || s.middle === guest)
    const success = group.map((s) => clean(s.experienced[ahead]!))
    row(
      guest,
      fraction(
        count(group, (s) => s.repeated),
        group.length,
      ),
      fraction(success.filter(Boolean).length, group.length),
      points(group.map((s, i) => +success[i]! - +s.repeated)),
    )
  }
  line()
  line('## When Hush and Long Fork are resting')
  line()
  line(
    'Start at the second table with the same incoming restrictions. Use pooled practice rankings and give each table one attempt. The final is played independently even after a loss.',
  )
  table(
    'Guest | Policy | Middle start | Final start | Win middle | Win final | Win both | Plan minus Rest · both',
  )
  for (const guest of middle) {
    const group = samples.filter((s) => s.middle === guest)
    const both = group.map((s) => s.exercise.map((v) => v.middle && v.final))
    for (const k of [0, 1]) {
      const exercise = group.map((s) => s.exercise[k]!)
      const start = exercise[0]!
      row(
        guest,
        k ? 'Plan' : 'Rest',
        describe(start.a),
        describe(start.b),
        pct(
          count(exercise, (e) => e.middle),
          group.length,
        ),
        pct(
          count(exercise, (e) => e.final),
          group.length,
        ),
        fraction(
          count(both, (e) => e[k]!),
          group.length,
        ),
        k ? points(both.map(([a, b]) => Number(b) - Number(a))) : '—',
      )
    }
  }
  return lines.join('\n')
}
