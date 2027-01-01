import { actions, canWake, cards, meal, plate, splits, stock, type Drink, type Seat } from './rules.ts'
import { feedback, finalToast, other, type Game } from './game.ts'
import {
  accessible,
  duplicate,
  food,
  glyph,
  ingredients,
  item,
  label,
  ornate,
  portrait,
  technique,
  token,
  ui,
  value,
} from './art.ts'

import { champion, foe, person, rivalOf, shortName, victory } from './court.ts'
import { lessons, basics, challenges } from './lessons.ts'
import { namesOf } from './banquet.ts'

export type Focus = { selected: number | null; target: string | null; pick: Seat | null }
export const idle = (): Focus => ({ selected: null, target: null, pick: null })
const act = (op: string, text: string, label: string) => ui(op, text, 'nav', accessible(label))

export function masthead(g: Game, sound: boolean, home = false) {
  const tour = g.setup.tour
  const advanced = g.lesson !== undefined && g.lesson >= basics.length
  const index = g.lesson === undefined ? g.s.course : g.lesson + 1 - (advanced ? basics.length : 0)
  const count = g.lesson === undefined ? 6 : advanced ? challenges.length : basics.length
  const label = g.lesson === undefined ? 'Course ' : advanced ? 'Rival ' : 'Lesson '
  const pips = Array.from(
    { length: count },
    (_, i) => `<b class="${i + 1 === index ? 'lit' : i < index ? 'past' : ''}"></b>`,
  ).join('')
  const brand = 'MAW<small>The King’s Portion</small>'
  const track = ui(
    g.lesson === undefined ? 'history' : advanced ? 'challenges' : 'lessons',
    '<span>' + label + index + ' <i>/</i> ' + count + '</span><span class="pips">' + pips + '</span>',
    'course',
    accessible(
      label + index + ' of ' + count + ' · ' + (g.lesson === undefined ? 'Feast log' : 'Lesson list'),
    ),
  )
  return `<div class="mast ${home ? 'homebar' : ''}">
    ${home ? '<div class="brand">' + brand + '</div>' : ui('hall', brand, 'brand', accessible('Return to royal hall'))}
    ${home ? '<span></span>' : track}
    <nav>${tour && !home ? act('bracket', item('glory') + '<span>' + (tour.wins.length + 1) + '/3</span>', 'Tournament progress') : ''}${act('help', glyph('book') + '<span>How to play</span>', 'How to play')}
    ${act('sound', glyph(sound ? 'on' : 'off'), sound ? 'Mute effects' : 'Enable effects')}
    ${act('menu', glyph('menu'), 'Game menu')}</nav></div>`
}

function score(g: Game, seat: Seat) {
  const d = g.s.diners[seat]
  const role = g.s.carver === seat ? 'Carver' : 'Chooser'
  const name = seat ? shortName(rivalOf(g)) : 'You'
  return ui(
    'diner-' + seat,
    `
    <span class="name">${name} <small>${role}</small> ${value('glory', d.glory)}</span>
    <span class="stores">${value('appetite', 4)}${value('bone', d.bones)}${value('broth', stock(d))}</span>
    `,
    'score seat' + seat + (seat && name.length > 6 ? ' lengthy' : '') + (stock(d) === 0 ? ' empty' : ''),
    accessible(
      name +
        ' · ' +
        role +
        ' · ' +
        d.glory +
        ' glory · 4 base appetite · ' +
        d.bones +
        ' bones · ' +
        stock(d) +
        ' broth available · View kitchens',
    ),
  )
}

function pitch(g: Game, f: Focus) {
  const { s, step, side } = g
  const rival = s.played[1]
  const name = foe(g)
  const line = rival ? name + ' played <b>' + cards[rival.id]!.name + '</b>. ' : ''
  if (g.lesson !== undefined) {
    const lesson = lessons[g.lesson]!
    if (step === 'end') return [feedback(g).won ? 'Lesson complete' : 'Try another way', lesson.title]
    if (step === 'result') return ['One last decision', 'Spend two bowls to wake the king while you lead.']
    if (step === 'offer')
      return [
        s.carver ? 'Choose a platter' : f.selected === null ? 'Divide the feast' : 'Swap with another cut',
        f.selected === null ? lesson.goal : 'Tap a cut on the other platter. ' + lesson.goal,
      ]
  }
  if (step === 'end') {
    const delta = s.diners[0].glory - s.diners[1].glory
    const title = champion(g)
      ? 'Royal champion'
      : delta === 0
        ? 'Glory shared'
        : delta > 0
          ? 'Victory is yours'
          : name + ' wins'
    return [
      title,
      s.wake === null
        ? 'Six courses served. The king slept through it all.'
        : person(g, s.wake) + ' woke the king with two bowls of broth!',
    ]
  }
  if (step === 'result') {
    const gained = g.log.at(-1)!.served.diners
    const lead = s.diners[0].glory - s.diners[1].glory
    const threat = canWake(s, 1) && lead < 0
    const outcome =
      'You gained ' +
      (s.diners[0].glory - gained[0].glory) +
      ' glory. ' +
      name +
      ' gained ' +
      (s.diners[1].glory - gained[1].glory) +
      '.'
    return [
      'Course complete',
      threat
        ? name + ' leads and can wake the king if you pass.'
        : canWake(s, 0) && lead > 0
          ? outcome + ' <b>Wake the king to win.</b>'
          : outcome,
    ]
  }
  if (step === 'meal' && side !== null) {
    return [
      s.carver === 0 ? shortName(rivalOf(g)) + ' takes ' + label(other(side)) : 'You take ' + label(side),
      line +
        (s.carver === 0
          ? '“' + g.reason + '”'
          : g.lesson !== undefined
            ? lessons[g.lesson]!.goal
            : name + ' gets the other platter. “' + g.reason + '”'),
    ]
  }
  if (f.target) {
    const picking = f.selected === null
    const two = ['thin-slice', 'sleight', 'long-fork'].includes(f.target)
    const hint = !two ? 'Tap a glowing cut.' : picking ? 'Tap the first cut.' : 'Tap the second cut.'
    return [cards[f.target]!.name, hint + ' ' + cards[f.target]!.text]
  }
  if (s.carver === 1) return ['Choose a platter', line + 'You pick first. ' + name + ' gets the rest.']
  const selected = f.selected !== null ? s.cuts[f.selected] : null
  return [
    'Divide the feast',
    selected
      ? selected.name + ' selected. Tap a cut on the other platter to swap.'
      : 'Tap or drag cuts to swap. <b>' + name + ' chooses first.</b>',
  ]
}

export function targets(g: Game, f: Focus): number[][] {
  const options = actions(g.base, 0)
    .filter((a) => a.id === f.target)
    .map((a) => a.targets)
  if (f.target === 'long-fork') return options.concat(options.map((p) => p.slice().reverse()))
  return options
}

function cuts(g: Game, f: Focus, side: Seat) {
  const { s, step } = g
  const options = f.target ? targets(g, f) : []
  return s.cuts
    .map((c, i) => {
      if (s.split.includes(i) !== (side === 0)) return ''
      const picked = i === f.selected
      const target =
        f.target &&
        options.some((p) => (f.selected === null ? p[0] === i : p[0] === f.selected && p[1] === i))
      const disabled = f.target && !target && !picked
      const active = step === 'offer' && (s.carver === 0 || f.target)
      // Keep the original cut and one numeric ledger, even when two actions
      // affect it. Targets follow the cut index through a Long Fork exchange.
      const onCut = (id: string, n = 0) => s.played.some((a) => a?.id === id && a.targets[n] === i)
      const double = onCut('whole-roast')
      const spice = c.spice > 0 && ['saffron', 'hot-sauce', 'pepper-mill'].some((id) => onCut(id))
      const body =
        food(c) +
        (double ? duplicate(c) : '') +
        (onCut('thin-slice', 1) ? token('slice') : '') +
        (spice ? token('seasoning') : '') +
        '<span class="ingredients">' +
        ingredients(c) +
        '</span>'
      const cls =
        'cut' +
        (picked ? ' selected' : target ? ' target' : disabled ? ' dim' : '') +
        (double ? ' doubled' : '') +
        (onCut('thin-slice') ? ' sliced' : '')
      const info = c.name + ' · ' + c.meat + ' meat · ' + c.bones + ' bones · ' + c.spice + ' spice'
      const attr = `data-cut="${i}" ${accessible(info)}`
      return active
        ? ui('cut-' + i, body, cls, attr + ' aria-pressed="' + picked + '"' + (disabled ? ' disabled' : ''))
        : `<span class="${cls}" ${attr}>${body}</span>`
    })
    .join('')
}

function platter(g: Game, f: Focus, side: Seat) {
  const { s, step } = g
  const seat = g.side === null ? null : g.side === side ? 0 : 1
  const choosing = step === 'offer' && !f.target && s.carver === 1
  const selected = choosing && f.pick === side
  const rec = step === 'result' ? g.log.at(-1) : undefined
  const d = (rec?.served ?? s).diners[seat ?? 0]
  const drink: Drink | undefined =
    seat === null ? undefined : (rec?.orders[seat] ?? (seat === 0 ? g.drink : undefined))
  const m = meal(d, plate(s, side), drink)
  const title = 'Platter ' + label(side)
  const caption = seat === null ? title : (seat ? shortName(rivalOf(g)) : 'You') + ' · ' + title
  const summary = `<span class="portions">${m.eat} eaten${m.spoil ? ' <em>· ' + m.spoil + ' spoiled</em>' : ''}</span>
      ${value('glory', '+' + m.gain)}${m.bones ? value('bone', '+' + m.bones) : ''}`
  const content = `<span class="label">${ornate(caption)}</span>
      <span class="ware"><span class="steam"></span>${cuts(g, f, side)}</span>
      <span class="tally">${summary}</span>`
  const cls =
    'platter plate' + side + (selected ? ' chosen' : '') + (seat === null ? '' : ' owned owner' + seat)
  return choosing
    ? ui('pick-' + side, content, cls, 'aria-pressed="' + selected + '"')
    : '<section class="' + cls + '" aria-label="' + caption + '">' + content + '</section>'
}

function controls(g: Game, f: Focus) {
  const { s, step, side } = g
  if (f.target) return ui('cancel', glyph('close') + 'Cancel technique', 'tool')
  let main = '',
    left = '',
    right = ''
  if (step === 'offer') {
    const tech = s.played[0]
    const available = actions(g.base, 0).length > 0
    left = ui(
      'hand',
      (tech ? technique(tech.id) : item('cards')) +
        '<span>' +
        (tech ? cards[tech.id]!.name : 'Techniques') +
        '<small>' +
        (tech ? 'Change or undo' : s.diners[0].hand.length + ' in hand') +
        '</small></span>',
      'tool' + (available ? '' : ' quiet'),
    )
    if (g.lesson !== undefined) left = ui('hint', glyph('book') + 'Hint', 'tool')
    if (s.carver === 0) main = ui('serve', glyph('bell') + 'Serve platters', 'primary')
    else
      main = ui(
        'serve',
        f.pick === null ? 'Pick a platter' : 'Take platter ' + label(f.pick) + glyph('arrow'),
        'primary',
        f.pick === null ? 'disabled' : '',
      )
  }
  if (step === 'meal' && side !== null) {
    const bowls = stock(s.diners[0])
    const m = meal(s.diners[0], plate(s, side), g.drink)
    left = ui(
      'broth',
      item('broth') +
        '<span>' +
        (bowls ? 'Use broth' : 'Broth') +
        '<small>' +
        (bowls ? bowls - g.drink.appetite - g.drink.glory + ' held back' : 'None stored') +
        '</small></span>',
      'tool',
    )
    main = ui(
      'eat',
      item('appetite') + 'Eat feast',
      'primary',
      accessible('Eat feast · +' + m.gain + ' glory'),
    )
  }
  if (step === 'result') {
    left = canWake(s, 0)
      ? ui('wake', item('glory') + '<span>Wake king<small>Serve 2 broth</small></span>', 'tool wake')
      : ui('history', glyph('log') + 'Feast log', 'tool')
    main = ui(
      'next',
      (canWake(s, 1) && s.diners[1].glory > s.diners[0].glory
        ? 'Pass the turn'
        : g.lesson !== undefined
          ? 'Pass'
          : 'Next course') + glyph('arrow'),
      'primary',
    )
  }
  if (g.lesson !== undefined) {
    const index = g.lesson
    if (step === 'end') {
      const won = feedback(g).won
      const final = index + 1 === lessons.length
      const next = final ? 'challenges' : 'lesson:' + (index + 1)
      main = won
        ? ui(
            next,
            (final
              ? 'Rival trials'
              : index === basics.length - 1
                ? 'Read a rival'
                : index >= basics.length
                  ? 'Next rival'
                  : 'Next lesson') + glyph('arrow'),
            'primary',
          )
        : ui('lesson:' + index, glyph('reset') + 'Try again', 'primary')
      if (won && s.carver === 0) {
        const split = splits.findIndex((p) => p.join() === g.base.split.join())
        const guest = rivalOf(g) === 'glutton' ? 'gullet' : 'glutton'
        left = ui(
          'trace:0:' + split + ':' + guest,
          glyph('swap') + 'Compare',
          'tool',
          accessible('Compare rivals'),
        )
      } else {
        left = won
          ? ui('lesson:' + index, glyph('reset') + 'Repeat', 'tool')
          : ui('hint', glyph('book') + 'Hint', 'tool')
      }
    }
    return (
      left +
      main +
      ui(
        step === 'end' ? 'hall' : g.lesson >= basics.length ? 'challenges' : 'lessons',
        glyph('log') + (step === 'end' ? 'Royal hall' : 'Lessons'),
        'tool',
      )
    )
  }
  if (step === 'end') {
    left = ui('history', glyph('log') + 'Review feast', 'tool')
    main = g.setup.tour
      ? ui(
          champion(g) ? 'bracket' : 'tournament',
          (champion(g) ? 'Claim crown' : victory(g) ? 'Next rival' : 'Try again') + glyph('arrow'),
          'primary',
        )
      : ui('hall', 'New feast' + glyph('arrow'), 'primary')
    right = g.setup.tour
      ? ui('hall', glyph('menu') + 'Royal hall', 'tool')
      : ui('retry', glyph('reset') + 'Same deal', 'tool')
  } else {
    right = s.next
      ? ui(
          'next-cut',
          food(s.next) + '<span><small>Up next</small>' + s.next.name + '</span>',
          'tool upcoming',
        )
      : ui('help', item('glory') + '<span>Final toast<small>Last course</small></span>', 'tool upcoming')
  }
  return left + main + right
}

function ending(g: Game) {
  const last = g.log.at(-1)!
  if (g.lesson !== undefined) {
    const result = feedback(g)
    const dishes = ([0, 1] as const)
      .map((i) => {
        const side = i === 0 ? last.side : other(last.side)
        const cuts = plate(last.served, side)
        const m = meal(last.served.diners[i], cuts, last.orders[i])
        return (
          '<div><b>' +
          (i ? shortName(rivalOf(g)) : 'You') +
          '</b><div>' +
          cuts.map(food).join('') +
          '</div><span>' +
          value('glory', '+' + m.gain) +
          value('bone', '+' + m.bones) +
          '</span></div>'
        )
      })
      .join('')
    return (
      '<div class="result-plats">' + dishes + '</div><p class="lesson-feedback">' + result.message + '</p>'
    )
  }
  const count = g.log.length
  const toast = g.s.wake === null
  const detail = ([0, 1] as const).map((i) => {
    const gain = last.result.diners[i].glory - last.served.diners[i].glory
    return `<div><h3>${i ? shortName(rivalOf(g)) : 'You'}</h3>${value('glory', g.s.diners[i].glory)}
      <p>Course ${count} +${gain}${toast ? '<br>Final toast +' + finalToast(g, i) : ''}</p></div>`
  })
  const trophy = !g.setup.tour
    ? item('glory')
    : champion(g)
      ? token('victory')
      : victory(g) || g.s.diners[0].glory === g.s.diners[1].glory
        ? token('complete')
        : token('defeat')
  const advice =
    victory(g) && !champion(g) && g.setup.tour?.royalKitchens
      ? namesOf(g.setup.starters!) + ' rest for the next match. You can still draw them.'
      : 'Change your kitchens and techniques before the next match.'
  return `<div class="outcome">${detail[0]}${trophy}${detail[1]}</div>
    <p class="ending">${toast ? 'Each remaining broth earned 3 glory.' : 'Unspent broth earned no glory.'}
    <br>${g.setup.tour ? (champion(g) ? 'You defeated all three members of the royal household.' : victory(g) ? advice : 'Revise your kitchens and try this deal again. Win to advance.') : 'Review your splits to see what ' + foe(g) + ' would have picked.'}</p>`
}

export function board(g: Game, f: Focus) {
  const [title, desc] = pitch(g, f)
  return `<div class="scene ${rivalOf(g)} ${g.lesson !== undefined ? 'practice ' : ''}${g.step}${g.s.wake !== null ? ' awake' : ''}">
      <div class="hall">${portrait(rivalOf(g))}<div class="light"></div><div class="tell" role="status"></div><div class="diners">${score(g, 0)}${score(g, 1)}</div></div>
      <div class="table">
        <div class="task"><h1>${ornate(title!)}</h1><p>${desc}</p></div>
        ${
          g.step === 'end'
            ? ending(g)
            : `<div class="dishes">
        ${platter(g, f, 0)}
        <div class="between">${g.step === 'offer' && !f.target && !g.s.carver ? glyph('swap') : '<b>✦</b>'}</div>
        ${platter(g, f, 1)}</div>`
        }
        <div class="controls">${controls(g, f)}</div>
      </div>
    </div>`
}
