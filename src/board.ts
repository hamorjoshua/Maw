import {
  type State,
  type Scenario,
  type Action,
  apply,
  initial,
  limit,
  rooms,
  guests,
  champion,
  encounter,
  type Visitor,
} from './rules.ts'
import { box, stat, small, cap, option, between, table, signed } from './ui.ts'

export const labels = { unitSuffix: '', journal: 'Hunt log', reference: 'Visitors', win: 'The heart endures' }
export const extraRules = ''
export const progress = (s: State) => 'Visitor ' + s.t + ' / ' + limit
const actionName = (_: State, a: number) => rooms[a]!
const title = (v: Visitor, t: number) => guests[v.weak] + (champion(t) ? ' champion' : '')
function outcome(s: State, a: number) {
  const e = encounter(s, a)
  return e.gain ? '+' + e.gain + ' essence' : '−' + e.damage + ' heart'
}
const summary = (s: State, a: number, u: State) =>
  title(s.c.visitors[s.t - 1]!, s.t) +
  ' · ' +
  outcome(s, a) +
  ' → ' +
  u.heart +
  ' heart, ' +
  u.essence +
  ' essence'
const stats = (s: State) =>
  box(
    box(
      stat('Heart', s.heart, s.c.heart, 0, '#b34430') +
        stat('Essence', s.essence, Math.max(s.essence, s.c.quota), s.c.quota, '#c18023'),
      'stats',
    ),
  )
const insignia = [
  'M12 22Q8 8 18 2M11 17Q4 16 3 9Q10 9 11 17M11 13Q20 13 21 6Q14 6 11 13',
  'M12 22C-2 20 7 8 8 8L10 12Q15 5 11 2C26 12 20 22 12 22ZM12 22Q8 18 13 14Q17 19 12 22',
  'M12 2L21 12L12 22L3 12ZM12 7L16 12L12 17L8 12Z',
]
export function board(s: State, target?: Action) {
  const v = s.c.visitors[s.t - 1]!,
    next = s.c.visitors[s.t]
  const upcoming = 4 * Math.ceil((s.t + 1) / 4)
  const boss = s.c.visitors[upcoming - 1]
  const portrait = '<i aria-hidden="true" class="token t' + v.weak + '"></i>'
  const warning = champion(s.t) ? '<b class="crown">Double stakes</b>' : ''
  return (
    stats(s) +
    box(
      portrait +
        box(
          between('<h3>' + title(v, s.t) + '</h3>', cap('Guard ' + v.guard)) +
            small('Weak to ' + rooms[v.weak] + ' · Resists ' + rooms[(v.weak + 1) % 3]) +
            warning,
          'profile',
        ),
      'callout visitor',
    ) +
    box(
      (next
        ? small('Next · ' + title(next, s.t + 1) + ' · Guard ' + next.guard)
        : small('Final visitor · Double stakes')) +
        (boss && upcoming !== s.t + 1
          ? small(
              '<i class="token t3" aria-hidden="true"></i> ' +
                upcoming +
                ' · ' +
                guests[boss.weak] +
                ' · Guard ' +
                boss.guard +
                ' · ' +
                rooms[boss.weak] +
                ' +2',
            )
          : ''),
      'queue',
    ) +
    cap('Lure into one chamber') +
    box(
      rooms
        .map((room, i) => {
          const e = encounter(s, i)
          const gem =
            '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" fill="none" stroke-width="1.6" d="' +
            insignia[i] +
            '"/></svg>'
          const bar = box(
            Array.from({ length: 6 }, (_, j) => (j < s.power[i]! ? '<i></i>' : '<i class="dim"></i>')).join(
              '',
            ),
            'pips',
          )
          return option(
            i,
            gem +
              box(
                '<strong>' +
                  room +
                  '</strong>' +
                  bar +
                  (next
                    ? small('Use ' + Math.max(1, s.power[i]! - 3) + ' · Rest ' + Math.min(6, s.power[i]! + 1))
                    : ''),
                'room',
              ) +
              box(
                '<b class="' +
                  (e.damage ? 'danger' : 'reward') +
                  '">' +
                  outcome(s, i) +
                  '</b>' +
                  small((e.bonus ? s.power[i] + ' ' + signed(e.bonus) + ' = ' : '') + e.strength + ' power'),
                'effect',
              ),
            target,
            false,
            'trap',
          )
        })
        .join(''),
      'stack',
    ) +
    (next ? box('Next power if used (−3) or rested (+1) · Max 6', 'legend') : '')
  )
}
export function reference(s: State) {
  return (
    '<p>Each champion (×2) doubles essence or damage. Weakness adds two power, armor subtracts one.</p>' +
    table(
      ['No.', 'Visitor', 'Guard', 'Weak', 'Armor'],
      s.c.visitors.map((v, i) => [
        i + 1,
        guests[v.weak]! + (champion(i + 1) ? ' ×2' : ''),
        v.guard,
        rooms[v.weak]!,
        rooms[(v.weak + 1) % 3]!,
      ]),
      s.t - 1,
    )
  )
}
export function result(s: State) {
  return {
    reason:
      s.status === 'won'
        ? 'All twelve have passed through your halls. The dungeon can sleep until spring.'
        : s.heart <= 0
          ? 'Visitor ' + s.t + ' broke through. The last escape stopped the dungeon’s heart.'
          : 'The dungeon survived the visitors but needs ' +
            (s.c.quota - s.essence) +
            ' more essence to live.',
    details: stats(s),
  }
}

export function history(c: Scenario, path: Action[]) {
  let s = initial(c)
  const rows = path.map((a) => {
    const next = apply(s, a)
    const entry = box(
      between(cap(progress(s)), '<b>' + actionName(s, a) + '</b>') + small(summary(s, a, next)),
    )
    s = next
    return entry
  })
  return rows.reverse().join('')
}
