import { rivals, type Rival } from './ai.ts'
import { emblem, glyph, item, ornate, portrait, technique, ui, value } from './art.ts'
import {
  champion,
  court,
  foe,
  inSentence,
  openingsFor,
  resting,
  shortName,
  stages,
  strengths,
  victory,
} from './court.ts'
import { cupNames, gallery, namesOf, shelf, wagerHint, type Invitation } from './banquet.ts'
import { lessons, basics, challenges, practiceFor } from './lessons.ts'
import { cards, factions, starterPairs, startingBones, type Pair, type Seat } from './rules.ts'
import { tournamentSlot, type Session } from './session.ts'
import { candidate, type Draft } from './preparation.ts'

export function royalHall(session: Session) {
  const { duel } = session.slots
  const cup = session.slots[session.lastCup]
  const household = rivals
    .map((id) => {
      const { name, trait } = court[id]
      return ui(
        'rival:' + id,
        portrait(id) + '<span class="rival-sign"><b>' + name + '</b><small>' + trait + '</small></span>',
        'rival rival-' + id,
      )
    })
    .join('')
  const bracket = cup?.setup.tour
  const progress = (bracket?.wins.length ?? 0) + Number((cup && victory(cup)) || false)
  const championHere = cup && champion(cup)
  const tourLabel = !cup
    ? 'Royal tournament'
    : championHere
      ? 'Royal champion'
      : victory(cup)
        ? 'Next opponent'
        : cup.step === 'end'
          ? 'Retry match'
          : cupNames[session.lastCup] + (session.lastCup === 'cup' ? ' tournament' : '')
  const course = !bracket
    ? 'Classic or Royal Kitchens'
    : championHere
      ? 'See your victories'
      : 'Match ' + (progress + 1) + ' of 3 · ' + shortName(stages(bracket.seed)[progress]!)
  return `<section class="royal">
   <div class="banquet">
    <div class="light"></div>
    ${duel ? ui('resume', glyph(duel.step === 'end' ? 'log' : 'arrow') + '<span>' + (duel.step === 'end' ? 'Review' : 'Resume') + ' · ' + foe(duel) + (duel.step === 'end' ? '' : ' · Course ' + duel.s.course) + '</span>', 'resume') : ''}
   </div>
   <div class="table">
    <div class="task"><h1>${ornate('Choose your rival')}</h1><p>You divide five cuts. <b>Your rival chooses first.</b></p></div>
    <div class="household">${household}</div>
    <div class="activities">
      ${ui('tournament', item('glory') + '<span>' + tourLabel + '<small>' + course + '</small></span>', 'primary')}
      ${ui('lessons', glyph('book') + '<span>Lessons<small>' + session.completed.size + ' of ' + lessons.length + ' complete</small></span>', 'tool')}
    </div>
   </div>
 </section>`
}

export const titles = ['Subtle', 'Signature', 'Bold']
export function dossier(rival: Rival, practice = false) {
  const d = court[rival]
  const face = practice
    ? ui('practice:' + practiceFor(rival), portrait(rival) + '<span>Practice</span>', 'study')
    : portrait(rival)
  return `<div class="dossier">${face}<div><b>${d.trait}</b><p>${d.weakness}</p></div></div>`
}
function options(draft: Draft, key: 'pair' | 'enemy' | 'preview', name: string) {
  const pair = draft[key]
  return `<h3>${name}<small>${pair.length === 2 ? value('bone', startingBones(pair as Pair)) + ' at start' : 'Pick two'}</small></h3>
 <div class="factions">${factions.map((f) => ui(key + ':' + f, item(emblem[f]) + f + (pair.includes(f) ? glyph('check') : ''), 'faction', 'aria-pressed="' + pair.includes(f) + '"')).join('')}</div>`
}
const roles = ['Carver', 'Chooser']
function reminder(draft: Draft, next: boolean, compact = false) {
  const id = next ? draft.marked : draft.reminder
  if (!id) return ''
  const card = cards[id]!
  const index = draft.starters.indexOf(id)
  let hint = ''
  if (next) {
    if (index >= 0 && draft.pair.length === 2)
      hint = compact
        ? 'Change ' + roles[index]
        : 'Change your ' + roles[index]!.toLowerCase() + ' to keep it available.'
    else hint = 'Bring ' + card.faction + (compact ? '' : ' next match to prepare it.')
  } else if (resting(draft.tour)?.includes(id)) hint = 'Resting this match. You can still draw it.'
  else if (!draft.pair.includes(card.faction)) hint = 'Pick ' + card.faction + ' to prepare it.'
  else if (draft.pair.length !== 2) hint = 'Choose your second kitchen.'
  else if (index >= 0) hint = 'Prepared as your ' + roles[index]!.toLowerCase() + '.'
  else
    hint =
      card.role === 'either'
        ? 'Choose either role.'
        : 'Choose it as your ' + (card.role === 'knife' ? 'carver' : 'chooser') + '.'
  return `<span class="reminder">✦ <b>${card.name}</b> · ${hint}</span>`
}

function forecast(draft: Draft, guest: Rival) {
  const names = namesOf(draft.starters)
  const description = draft.marked
    ? '<b>If you win · ' + shortName(guest) + '</b><br>Resting · ' + names + reminder(draft, true, true)
    : 'If you win, <b>' + names + '</b> rest against ' + inSentence(guest) + '.'
  return ui(
    'scout:' + (draft.tour!.wins.length + 1),
    portrait(guest) + '<span>' + description + '</span>' + glyph('arrow'),
    'forecast',
  )
}

function forecastCards(draft: Draft) {
  if (draft.preview.length !== 2) return '<p>Pick two kitchens to preview an opening.</p>'
  const pair = draft.preview as Pair
  const recovering = resting(draft.tour)
  const available = openingsFor(pair, draft.starters)
  const cardsInView = Object.entries(cards)
    .filter(([, c]) => pair.includes(c.faction))
    .map(([id, c]) => {
      const blocked = draft.starters.includes(id)
      const status = blocked ? 'Resting' : recovering?.includes(id) ? 'Returns' : ''
      const role = c.role === 'either' ? 'Either' : c.role === 'knife' ? 'Carver' : 'Chooser'
      const star = id === draft.marked
      return ui(
        'mark:' + id,
        technique(id) +
          '<span>' +
          (star ? '✦ ' : '') +
          c.name +
          '<small>' +
          role +
          (status ? ' · ' + status : '') +
          '</small></span>',
        blocked ? 'blocked' : status ? 'back' : '',
        'aria-pressed="' + star + '"',
      )
    })
  const card = draft.marked && cards[draft.marked]
  const mark = card
    ? '<p class="mark">' +
      reminder(draft, true) +
      '<span>' +
      card.text +
      '</span>' +
      ui('mark:' + draft.marked, 'Clear mark', 'unmark') +
      '</p>'
    : ''
  return (
    '<p class="sub">Tap a card to mark it for the next guest.</p><div class="pantry">' +
    cardsInView.join('') +
    '</div>' +
    mark +
    '<p class="sub">' +
    available.length +
    ' possible openings. Resting cards can still be drawn.</p>'
  )
}

export function scout(draft: Draft, invitation: Invitation): [string, string] {
  const { guest, tour } = invitation
  const distance = guest - tour.wins.length
  const guests = stages(tour.seed)
  const target = shortName(guests[guest]!)
  let later = ''
  if (tour.royalKitchens && distance === 1 && draft.pair.length === 2) {
    later = `<section class="settings preview">
      <h3>If you win this match</h3>
      <p>${namesOf(draft.starters)} rest against ${inSentence(guests[guest]!)}. Try kitchens below without changing your current opening.</p>
      ${options(draft, 'preview', 'Preview kitchens')}
      <div class="preview-cards" aria-live="polite">${forecastCards(draft)}</div>
    </section>`
  } else if (tour.royalKitchens && distance > 1) {
    later = `<p class="tip">Today’s cards will be available again for the final. Only the pair you prepare to beat ${inSentence(guests[1]!)} will rest.</p>`
  }
  return [
    later ? 'Plan for ' + target : 'Your guests',
    gallery(invitation) +
      later +
      '<div class="deal">' +
      ui('back-setup', 'Back to preparation', 'confirm') +
      '</div>',
  ]
}

function prepared(draft: Draft, role: Seat) {
  const id = draft.starters[role]
  const card = cards[id]!
  return ui(
    'opening:' + role,
    '<span class="card-role">' +
      roles[role] +
      '<span>Change</span></span>' +
      technique(id) +
      '<b>' +
      card.name +
      '</b><small>' +
      card.text +
      '</small>',
    'prepared',
    'aria-label="Change ' + roles[role] + ' · ' + card.name + '. ' + card.text + '"',
  )
}

export function chooseOpening(draft: Draft, role: Seat): [string, string] {
  const other = (1 - role) as Seat
  const ids = new Set(starterPairs(draft.pair as Pair).map((p) => p[role]))
  const options = Array.from(ids, (id) => {
    const card = cards[id]!
    const choice = candidate(draft, role, id)
    const current = id === draft.starters[role]
    const note = !choice
      ? 'Resting · Can still be drawn'
      : choice[other] !== draft.starters[other]
        ? roles[other] + ' changes to ' + cards[choice[other]]!.name
        : ''
    const plan =
      choice && draft.marked && choice.includes(draft.marked)
        ? '✦ ' + cards[draft.marked]!.name + ' would rest next match.'
        : choice && draft.reminder === id
          ? '✦ You marked this for ' + inSentence(draft.rival) + '.'
          : ''
    const line = card.faction + ' · ' + (card.role === 'either' ? 'Both roles' : roles[role]) + ' · No fee'
    return ui(
      'prepare:' + role + ':' + id,
      technique(id) +
        '<span><b>' +
        card.name +
        (current ? glyph('check') : '') +
        '</b><small>' +
        line +
        '</small>' +
        card.text +
        (note ? '<strong>' + note + '</strong>' : '') +
        (plan ? '<strong>' + plan + '</strong>' : '') +
        '</span>',
      'card pick-card',
      'aria-pressed="' + current + '"' + (choice ? '' : ' disabled'),
    )
  })
  return [roles[role] + ' technique', options.join('') + ui('back-setup', 'Back to preparation', 'row')]
}

export function configure(draft: Draft, session: Session): [string, string] {
  const { rival, tour, pair, enemy } = draft
  const d = court[rival]
  const slot = tour && tournamentSlot(tour)
  const mode = slot && cupNames[slot]
  const saved = slot && session.slots[slot]
  const retry = saved && saved.setup.tour === tour
  const replace = tour
    ? !retry && saved && !tour.wins.length
    : session.slots.duel && session.slots.duel.step !== 'end' && session.slots.duel.moves.length
  const valid = pair.length === 2 && enemy.length === 2
  const next = tour && stages(tour.seed)[tour.wins.length + 1]
  const rest = resting(tour)
  const heading = tour ? mode + ' · ' + (tour.wins.length + 1) + '/3' : d.name
  const rivalInfo = tour
    ? ui(
        'scout:' + tour.wins.length,
        portrait(rival) +
          '<span><b>' +
          d.name +
          '</b><small>' +
          enemy.join(' & ') +
          ' · ' +
          value('bone', startingBones(enemy as Pair)) +
          '</small></span><strong>Guests ' +
          glyph('arrow') +
          '</strong>',
        'lineup',
      )
    : dossier(rival, true) +
      `<div class="temper"><b>Strength of habit</b><div class="levels">${strengths.map((n, i) => ui('habit:' + n, titles[i]!, '', 'aria-pressed="' + (n === draft.habit) + '"')).join('')}</div></div>`
  const begin = !valid
    ? 'Choose two kitchens each'
    : !tour
      ? 'Begin feast'
      : retry
        ? 'Retry match'
        : 'Begin match ' + (tour.wins.length + 1)
  return [
    heading,
    `<div class="settings">
    ${rivalInfo}
    ${options(draft, 'pair', 'Your kitchens')}
    ${rest ? shelf(rest, 'resting', 'Resting · draw only') : ''}
    ${reminder(draft, false)}
    <h3>Opening techniques<small>No fee</small></h3>
    ${pair.length === 2 ? '<div class="starters">' + prepared(draft, 0) + prepared(draft, 1) + '</div>' : '<p>Choose two kitchens to prepare techniques.</p>'}
    ${next && tour?.royalKitchens && pair.length === 2 ? forecast(draft, next) : ''}
    ${tour ? wagerHint(tour, tour.wins.length) : ''}
    ${tour ? '' : options(draft, 'enemy', 'Rival’s kitchens')}
    <details><summary>Kitchen rules</summary><p>Pick two kitchens per ogre. Tap a third to replace the oldest. Your kitchens charge no fee. Other techniques cost one loose bone, plus any ingredients. Both ogres prepare a distinct card for each role and draw one more each new course.</p><p>Start with one bone. Butchers and Spicers each add one. Jesters take one away.</p>
    ${tour?.royalKitchens ? '<p>Only your two opening cards rest after a win. Even an unused one sits out the next preparation. Both can still be drawn. A loss, draw or retry keeps the same restrictions.</p>' : ''}</details>
    </div><div class="deal">
    ${replace ? '<p class="sub">Starting replaces your current ' + (tour ? mode + ' tournament.' : 'single match.') + '</p>' : ''}
    ${ui('begin', begin + (valid ? glyph('arrow') : ''), 'confirm', valid ? '' : 'disabled')}</div>`,
  ]
}
export function classroom(session: Session, advanced: boolean): [string, string] {
  const {
    completed,
    slots: { practice },
  } = session
  const offset = advanced ? basics.length : 0
  const list = advanced ? challenges : basics
  const count = (group: typeof list) =>
    group.filter((l) => completed.has(lessons.indexOf(l))).length + '/' + group.length
  const tab = (op: string, title: string, pressed: boolean) =>
    ui(op, title, '', 'aria-pressed="' + pressed + '"')
  return [
    'Lessons',
    `
 <div class="levels pages">${tab('lessons', 'Basics · ' + count(basics), !advanced)}${tab('challenges', 'Read a rival · ' + count(challenges), advanced)}</div>
 <p>${advanced ? 'Each rival has a weakness. Watch his face as you move cuts. Find the one split that exploits his habit.' : 'Try a single course without techniques. Retry as often as you like. Your matches stay saved.'}</p>
 <div class="course-list">${list
   .map((lesson, index) => {
     const i = offset + index
     const active = practice?.lesson === i && practice.step !== 'end' && practice.moves.length
     return ui(
       'practice:' + i,
       portrait(lesson.rival) +
         `<span><b>${index + 1}. ${lesson.title}</b><small>${lesson.goal}</small></span>` +
         (completed.has(i)
           ? '<span class="passed">' + glyph('check') + '<span class="sr">Complete</span></span>'
           : active
             ? '<em>Resume</em>'
             : glyph('arrow')),
       'card',
     )
   })
   .join('')}</div>`,
  ]
}
