export type Action = number
export type Status = 'live' | 'won' | 'lost'

export const limit = 12
export type Visitor = { guard: number; weak: number }
export type Scenario = { lair: number[]; heart: number; quota: number; visitors: Visitor[] }
export type State = {
  c: Scenario
  t: number
  power: number[]
  heart: number
  essence: number
  status: Status
}
export const rooms = ['Briars', 'Furnace', 'Mirror']
export const guests = ['Ranger', 'Knight', 'Seer']
export const champion = (t: number) => t % 4 === 0
export function initial(c: Scenario): State {
  return { c, t: 1, power: c.lair.slice(), heart: c.heart, essence: 0, status: 'live' }
}
export const legal = (s: State) => (s.status === 'live' ? [0, 1, 2] : [])
export function encounter(s: State, a: number) {
  const v = s.c.visitors[s.t - 1]!
  const bonus = a === v.weak ? 2 : a === (v.weak + 1) % 3 ? -1 : 0
  const strength = s.power[a]! + bonus
  const diff = strength - v.guard
  const factor = champion(s.t) ? 2 : 1
  return { strength, bonus, damage: factor * Math.max(0, -diff), gain: diff < 0 ? 0 : factor * (2 + diff) }
}
export function apply(s: State, a: Action): State {
  if (!legal(s).includes(a)) throw Error('Unknown room or expedition over')
  const { damage, gain } = encounter(s, a)
  const heart = s.heart - damage,
    essence = s.essence + gain
  const power = s.power.map((p, i) => (i === a ? Math.max(1, p - 3) : Math.min(6, p + 1)))
  const status: Status = heart <= 0 ? 'lost' : s.t < limit ? 'live' : essence >= s.c.quota ? 'won' : 'lost'
  return { ...s, heart, essence, power, status, t: s.t + Number(status === 'live') }
}
