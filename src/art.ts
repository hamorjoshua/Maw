import { cards, pantry, type Cut, type Faction, type Seat, type Starters } from './rules.ts'
import { rivals, type Rival } from './ai.ts'
import { paintings, tokens } from './atlas.ts'

export function portrait(rival: Rival) {
  const i = rivals.indexOf(rival)
  return `<span class="portrait face-${rival}" aria-hidden="true" style="--still:${(i % 3) * 50}% ${Math.floor(i / 3) * 100}%"><span class="frame"></span></span>`
}

// Each painting has its text equivalent alongside it.
const cell = (kind: string, i: number, width: number) =>
  `<span class="${kind}" aria-hidden="true" style="background-position:${(100 * (i % width)) / (width - 1)}% ${50 * Math.floor(i / width)}%"></span>`
export const technique = (id: string) => cell('technique', paintings.indexOf(id), 4)
export const token = (name: (typeof tokens)[number]) => cell('token ' + name, tokens.indexOf(name), 3)

export function openingLog(pair: Starters, spent?: string[]) {
  const cardsShown = pair.map((id, i) => {
    const status = spent ? (spent.includes(id) ? 'Played' : 'Unused') : ''
    const role = i ? 'Chooser' : 'Carver'
    return (
      '<div>' + technique(id) + '<span>' + role + '<b>' + cards[id]!.name + '</b>' + status + '</span></div>'
    )
  })
  return '<div class="opening-log">' + cardsShown.join('') + '</div>'
}

const art = import.meta.glob(['./art/cut-*.webp', './art/item-*.webp'], {
  eager: true,
  import: 'default',
}) as Record<string, string>
export const icons = [
  'meat',
  'bone',
  'spice',
  'broth',
  'glory',
  'appetite',
  'knife',
  'cards',
  'jester',
] as const
export type Icon = (typeof icons)[number]
export const emblem: Record<Faction, Icon> = {
  Butchers: 'knife',
  Cooks: 'broth',
  Jesters: 'jester',
  Spicers: 'spice',
}
export const item = (icon: Icon) =>
  `<img class="item ${icon}" draggable="false" src="${art['./art/item-' + icons.indexOf(icon) + '.webp']}" alt="${icon}">`
export const value = (icon: Icon, n: number | string) => `<span class="value">${item(icon)}${n}</span>`
const cutUrl = (cut: Cut) => art['./art/cut-' + pantry.findIndex((c) => c.name === cut.name) + '.webp']
export const food = (cut: Cut) =>
  `<img class="food" draggable="false" alt="${cut.name}" src="${cutUrl(cut)}">`
export const duplicate = (cut: Cut) => `<img class="duplicate" draggable="false" alt="" src="${cutUrl(cut)}">`
export const ingredients = (cut: Cut) =>
  (cut.meat || (!cut.bones && !cut.spice) ? value('meat', cut.meat) : '') +
  (cut.bones ? value('bone', cut.bones) : '') +
  (cut.spice ? value('spice', cut.spice) : '')
export const label = (side: Seat) => (side === 0 ? 'A' : 'B')
export const svg = (content: string, box = '0 0 24 24') =>
  `<svg viewBox="${box}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`
export const paths = {
  book: '<path d="M12 6Q8 2 2 4v15q5-2 10 1 5-3 10-1V4q-6-2-10 2v14M5 8l4 1M5 12l4 1M15 9l4-1M15 13l4-1"/>',
  menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
  on: '<path d="M2 9v6h4l6 5V4L6 9zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  off: '<path d="M2 9v6h4l6 5V4L6 9zM16 9l6 6m0-6-6 6"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  swap: '<path d="M2 8h19l-5-5m6 13H3l5 5"/>',
  reset: '<path d="M3 5v6h6m-6 0a9 9 0 1 1 3 8"/>',
  log: '<path d="M4 3h14a2 2 0 012 2v14M4 3a2 2 0 00-2 2v2h4M4 3q2 0 2 2v13a3 3 0 003 3h10q3 0 3-4H12q0 4-3 4M10 8h6m-6 4h5"/>',
  bell: '<path d="M1 18h22M4 21h16M3 16a9 9 0 0 1 18 0M12 7V4m-2 0h4M7 13l2-2"/>',
  arrow: '<path d="M2 12h19M14 5l7 7-7 7"/>',
  check: '<path d="m4 13 5 5L20 6"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
}
export const glyph = (name: keyof typeof paths) => svg(paths[name])
export const wing = svg(
  '<path d="M1 9h65m-25 0q6-5 13-4t12 4q-8 4-15 4t-10-4M64 9l8-5 7 5-7 5-8-5m8-4V1m0 12v3"/><path fill="currentColor" d="M57 9q-11 1-16-6 0 5 6 6-6 0-6 6 5-6 16-6"/>',
  '0 0 80 18',
)
export const ornate = (title: string) => wing + '<span>' + title + '</span>' + wing
export const ui = (op: string, text: string, css = '', attrs = '') =>
  `<button type="button" class="${css}" data-op="${op}" ${attrs}>${text}</button>`
export const accessible = (name: string) => `aria-label="${name}" title="${name}"`
