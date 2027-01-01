import { cards, startingBones, type Starters } from './rules.ts'
import { emblem, glyph, item, openingLog, portrait, technique, token, ui, value } from './art.ts'
import {
  afterBout,
  champion,
  court,
  foe,
  inSentence,
  resting,
  rivalOf,
  shortName,
  stages,
  victory,
  wager,
  type Tour,
} from './court.ts'
import { tournamentSlot, type CupSlot, type Session } from './session.ts'
import type { Game } from './game.ts'

export const cupNames = { cup: 'Classic', kitchens: 'Royal Kitchens' }
export type Invitation = { tour: Tour; saved: Game | null; guest: number; example?: boolean }

export function wagerHint(tour: Tour, i: number) {
  if (tour.seed !== wager.seed || !tour.royalKitchens) return ''
  const hints = [
    'With Butchers & Spicers, put Wing and Shank on A. Serve without a card. Spend one broth on appetite, then wake the king.',
    'Choose Butchers & Jesters. Pair Hush with Long Fork or Sleight. Tap the Chamberlain to see which trick you can take to the final.',
    'Try Cooks & Jesters. Pair Skim with whichever trick you kept available. Watch for a chance to trade for bones.',
  ]
  return '<p class="tip"><b>Long Fork wager</b> · ' + hints[i] + '</p>'
}

// Merely inspecting another household or a possible new run never writes a save.
export function invite(session: Session, slot: CupSlot, seed: number, fresh = false): Invitation {
  const saved = fresh ? null : session.slots[slot]
  const tour: Tour = saved
    ? victory(saved) && !champion(saved)
      ? afterBout(saved)
      : saved.setup.tour!
    : { seed, wins: [], ...(slot === 'kitchens' ? { royalKitchens: [] } : {}) }
  return { tour, saved, guest: tour.wins.length }
}

export function gallery({ tour, guest, saved }: Invitation) {
  const guests = stages(tour.seed)
  const scores = saved && champion(saved) ? [...tour.wins, saved.s.diners.map((d) => d.glory)] : tour.wins
  const seats = guests.map((id, i) => {
    const score = scores[i]
    const playing = i === scores.length
    const here = saved && saved.step !== 'end' ? 'Playing' : 'Up next'
    const seat = score ? token('complete') + score.join(' – ') : playing ? here : 'Match ' + (i + 1)
    const face = portrait(id) + '<b>' + shortName(id) + '</b><small>' + seat + '</small>'
    return (
      '<li>' +
      ui(
        'study:' + i,
        face,
        score ? 'won' : playing ? 'current' : '',
        'aria-pressed="' +
          (i === guest) +
          '" aria-label="Inspect ' +
          court[id].name +
          ' · Match ' +
          (i + 1) +
          (score ? ' · won ' + score.join(' to ') : playing ? ' · ' + here : '') +
          '"',
      ) +
      '</li>'
    )
  })
  const d = court[guests[guest]!]!
  const opening =
    tour.royalKitchens?.[guest] ??
    (saved && victory(saved) && saved.setup.tour?.wins.length === guest ? saved.setup.starters : undefined)
  const kitchen = d.pair.map((f) => '<span>' + item(emblem[f]) + f + '</span>').join('')
  return `<section class="guest-list">
    <h3>The royal household<small>Tap a guest</small></h3>
    <ol class="route">${seats.join('')}</ol>
    <div class="guest-notes" aria-live="polite">
      <h3>${d.name} <small>${d.trait}</small></h3>
      <div class="specialties">${kitchen}${value('bone', startingBones(d.pair))}</div>
      ${!scores[guest] ? wagerHint(tour, guest) : ''}
      <p>${d.weakness}</p><p class="sub"><b>Tell</b> · ${d.tells}</p>
      ${opening ? '<h3>Your winning opening</h3>' + openingLog(opening) : ''}
    </div>
  </section>`
}

export const namesOf = (pair: Starters) => pair.map((id) => cards[id]!.name).join(' & ')

export function shelf(pair: Starters, state: 'resting' | 'recovered', heading: string) {
  return `<div class="shelf ${state}">${token(state)}
    <div><b>${heading}</b><span>${namesOf(pair)}</span></div>
    <div class="pair-art">${pair.map(technique).join('')}</div></div>`
}

function kitchenStatus({ tour, saved }: Invitation) {
  if (!tour.royalKitchens || !saved || champion(saved)) return ''
  const incoming = resting(tour)
  const back = tour.royalKitchens.at(-2)
  const playing = saved.step !== 'end'
  const next = stages(tour.seed)[tour.wins.length + 1]
  const preview =
    playing && next ? shelf(saved.setup.starters!, 'resting', 'Win and these rest vs ' + shortName(next)) : ''
  if (playing) return (incoming ? shelf(incoming, 'resting', 'Draw only this match') : '') + preview
  const note = victory(saved) ? 'Resting · draw only' : 'Still resting on retry'
  return (
    (incoming ? shelf(incoming, 'resting', note) : '') +
    (back && victory(saved) ? shelf(back, 'recovered', 'Ready again') : '')
  )
}

export function banquet(invitation: Invitation, session: Session): [string, string] {
  const { saved, tour, example } = invitation
  const slot = tournamentSlot(tour)
  const mode = cupNames[slot]
  const finished = saved && champion(saved)
  const playing = saved && saved.step !== 'end'
  const won = saved && victory(saved)
  const tied = saved && saved.s.diners[0].glory === saved.s.diners[1].glory
  const title = example
    ? 'The Long Fork wager'
    : finished
      ? 'Royal champion'
      : saved
        ? mode + ' · ' + (tour.wins.length + 1) + '/3'
        : 'Royal tournament'
  const guest = stages(tour.seed)[tour.wins.length]!
  const other = slot === 'cup' ? 'kitchens' : 'cup'
  const variants = (['cup', 'kitchens'] as const)
    .map((id) => ui('variant:' + id, cupNames[id], '', 'aria-pressed="' + (id === slot) + '"'))
    .join('')
  const rule =
    slot === 'kitchens'
      ? 'After a win, your two opening cards rest for one match, even if unused. You can still draw them.'
      : 'Win three matches to claim the crown. Prepare any opening pair from your kitchens at every table.'
  const outcome = !saved
    ? ''
    : finished
      ? mode + ' champion'
      : won
        ? 'Victory over ' + inSentence(rivalOf(saved))
        : tied
          ? 'Glory shared'
          : 'Defeat by ' + inSentence(rivalOf(saved))
  const line = finished
    ? 'Three victories. The king presents the crown.'
    : won
      ? 'Choose your kitchens for the next guest.'
      : 'Change your opening and retry the same deal. Only a win advances you.'
  const banner = !saved
    ? '<div class="invitation" role="img" aria-label="A royal summons sealed with the king’s crown"></div>'
    : playing
      ? '<p><b>' + foe(saved) + '</b> · Course ' + saved.s.course + ' of 6</p>'
      : `<div class="honours">${token(finished ? 'crown' : won ? 'victory' : tied ? 'complete' : 'defeat')}
      <div><h3>${outcome}</h3><p>${line}</p></div></div>`
  const next = finished
    ? 'Return to royal hall'
    : playing
      ? session.active === slot
        ? 'Back to the table'
        : 'Resume match'
      : saved && !won
        ? 'Revise & retry'
        : 'Prepare for ' + inSentence(guest)
  const warning =
    !saved && session.slots[slot]
      ? '<p class="sub">Starting match one will replace your ' + mode + ' tournament.</p>'
      : ''
  return [
    title,
    `<div class="festival">
    ${banner}
    ${
      example
        ? '<div class="illustrated entry">' +
          technique('long-fork') +
          '<p>Use Long Fork to beat Gullet or save it for the Chamberlain? Try both on this fixed Royal Kitchens deal. Tap each guest for a hint.</p></div>'
        : !saved
          ? '<div class="levels modes" role="group" aria-label="Tournament rules">' + variants + '</div>'
          : ''
    }
    ${!saved || playing ? '<p class="rule">' + rule + '</p>' : ''}
    ${kitchenStatus(invitation)}
    ${gallery(invitation)}
    ${warning}
    ${saved ? '<div class="other-cups">' + ui('variant:' + other, 'Switch to ' + cupNames[other]) + ui('new-cup', 'New tournament') + '</div>' : ''}
    </div><div class="deal">${ui(finished ? 'hall' : 'enter-cup', next + glyph('arrow'), 'confirm')}</div>`,
  ]
}
