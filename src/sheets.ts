import {
  actions,
  canWake,
  cards,
  cost,
  factions,
  meal,
  plate,
  splits,
  stock,
  type Action,
  type Drink,
  type Seat,
  type State,
} from './rules.ts'
import {
  alternatives,
  responseTo,
  type Guest,
  difference,
  type Response,
  finalToast,
  other,
  type Game,
  type Round,
} from './game.ts'
import {
  accessible,
  emblem,
  food,
  glyph,
  ingredients,
  item,
  label,
  openingLog,
  portrait,
  technique,
  token,
  ui,
  value,
  type Icon,
} from './art.ts'

import { court, foe, person, rivalOf, shortName, resting } from './court.ts'
import { dossier } from './lobby.ts'
import { rivals } from './ai.ts'
import { appraisal } from './tells.ts'
import { lessons, basics } from './lessons.ts'
import type { Session } from './session.ts'
const seats = [0, 1] as const
const tip = (message: string) => '<div class="tip">' + message + '</div>'
const entry = (icon: Icon, text: string) => '<div class="entry">' + item(icon) + '<p>' + text + '</p></div>'
const row = (op: string, title: string, disabled = false) => ui(op, title, 'row', disabled ? 'disabled' : '')
const confirm = (op: string, title: string, disabled = false) =>
  ui(op, title, 'confirm', disabled ? 'disabled' : '')
const roles = { knife: 'Carver', table: 'Chooser', either: 'Both roles' }
const describe = (s: State, a: Action) => {
  const card = cards[a.id]!
  const cuts = a.targets.map((i) => s.cuts[i]!.name)
  return (
    '<b>' +
    card.name +
    '</b>' +
    (cuts.length ? ' · ' + cuts.join(a.id === 'long-fork' ? ' ↔ ' : ' → ') : '') +
    '<br>' +
    card.text
  )
}

function help() {
  return `<p>Win the most <b>glory</b> by the end of six courses. A tie shares a single match. In the tournament you need a win to advance. Serve the king two bowls of broth to end the feast early.</p>
    ${row('lessons', 'Practice with five short lessons')}
    <h3>One divides, one decides</h3>
    <p>You carve first. Tap one cut on each platter to swap them, or drag one onto the other. Serve when you like the split. Your rival chooses first and you keep what’s left. Next course, you choose.</p>
    ${entry('meat', '<b>Meat</b> costs 1 appetite and earns 2 glory per bite. Both ogres start each course with 4 appetite. Excess meat spoils.')}
    ${entry('spice', '<b>Spice</b> adds 1 appetite per star on your platter. It always takes effect before you eat.')}
    ${entry('bone', '<b>Bones</b> go into your stock after eating, even if meat spoils. Every two stored bones count as one available broth. They stay loose until spent.')}
    ${entry('broth', '<b>Broth</b> from earlier courses can buy 2 appetite or 3 glory per bowl. Tap <b>Use broth</b> before eating. Keep it for later by leaving it unspent.')}
    ${entry('glory', '<b>Wake the king</b> after eating by paying 2 broth, including newly earned pairs. The carver gets first refusal. Current glory decides the winner immediately. If you finish course six, unused bowls earn 3 glory each instead.')}
    <h3>Reading the table</h3>
    <p>The numbers under each dish show bites eaten, spoilage, glory and new bones before drinks. Your bowl count includes bone pairs. Tap an ogre’s score to inspect their stock and spent cards. Tap <b>Up next</b> for the next course’s heaviest cut.</p>
    ${entry('cards', '<b>Techniques</b> are optional, one per ogre per course. The carver acts first. The chooser may then change the offer before picking. Each ogre starts with two cards and draws one each new course. Played cards are spent.')}
    ${tourneyGuide()}
    <h3>Reading your rival</h3>
    <p>Move a cut and watch his face. A glance at the stock, a lick of the lips or a pause can give him away. He judges the platters before playing his card, so his final pick can surprise you. A scowl can simply mean you’ve kept him waiting.</p>
    ${tip('Tap his score to learn his weakness. In single matches, set a subtle, signature or bold habit. A stronger habit makes him more likely to give up points for a favorite.')}
    ${row('guide', 'Try a worked example')}${row('catalog', 'Kitchens & techniques')}${confirm('close', 'Back to the feast')}`
}

function guide() {
  return `<p>On the opening deal, make A with these cuts.</p>
    <div class="example">${food({ name: 'Shank', meat: 4, bones: 1, spice: 0 })}${food({ name: 'Ribs', meat: 3, bones: 1, spice: 0 })}</div>
    <p><b>Swap the Steak for the Ribs.</b> Leave the Shank on A. Save your technique and serve. The two bones on A will fill Gullet’s second bowl.</p>
    <p>Gullet takes A. You keep the eleven meat on B. The Sausage adds two appetite, so you can eat six. Hold your broth to lead <b>12 to 8</b> or spend it on appetite to lead <b>16 to 8</b>.</p>
    ${tip('Gullet now has four bones. If he takes the lead, he can wake the king. Try a different offer and compare the two results.')}
    ${row('opening', 'Play this deal from the start')}${row('help', 'Back to rules')}`
}

function tourneyGuide() {
  return `<h3>Royal tournaments</h3>
    <p>Win three banquets for the crown. Tap a portrait to study a guest. Change both kitchens and both opening cards between matches. A draw or loss lets you retry the same deal.</p>
    <p><b>Classic</b> lets you prepare the same pair every time.</p>
    <div class="entry">${token('resting')}<p><b>Royal Kitchens</b> rests your two opening cards after a win, even if you never played them. You can still draw them and pay the usual fee. The rule applies only to you.</p></div>
    <div class="entry">${token('recovered')}<p>On your next win that pair returns and the new pair rests. A draw, loss or retry changes nothing. To guarantee Long Fork against the Chamberlain, leave it out of your second opening and bring Jesters to the final.</p></div>
    <p>While preparing, tap the next guest below your cards. Try different kitchens to see which cards will rest or return. Tap a technique to mark it for that guest. The star is a reminder. You decide what to prepare after you win.</p>
    ${row('wager', 'Try the Long Fork wager')}`
}
function catalog() {
  return `<p>Pick a rival in the royal hall, then choose two kitchens and two opening techniques. Your specialties are free. Other kitchens charge one loose bone per play, in addition to any ingredient the technique needs.</p>
    ${factions
      .map(
        (f) =>
          `<h3>${item(emblem[f])}${f}</h3>` +
          Object.entries(cards)
            .filter(([, c]) => c.faction === f)
            .map(
              ([id, c]) =>
                `<div class="illustrated entry">${technique(id)}<p><b>${c.name}</b> · ${roles[c.role]}<br>${c.text}</p></div>`,
            )
            .join(''),
      )
      .join('')}
    ${tourneyGuide()}
    ${row('help', 'How to play')}`
}

function diner(g: Game, seat: Seat) {
  const d = g.s.diners[seat]
  const explains = seat === 1 ? dossier(rivalOf(g)) + tip(court[rivalOf(g)].tells) : ''
  return `${explains}<h3>${d.pair.join(' & ')}</h3>
    ${entry('glory', '<b>' + d.glory + ' glory</b> banked so far. High glory wins.')}
    ${entry('appetite', '<b>4 base appetite</b> each course. Add spice and broth to eat more.')}
    ${entry('bone', '<b>' + d.bones + ' loose bones</b>. Spend in pairs for broth or one at a time on off-kitchen cards.')}
    ${entry('broth', '<b>' + stock(d) + ' available broth</b> including ' + Math.floor(d.bones / 2) + ' bone pairs and ' + d.broth + ' cooked bowls.')}
    <h3>Techniques · ${d.hand.length} in hand</h3>
    <p>Spent so far · ${d.spent.map((id) => cards[id]!.name).join(', ') || 'None'}</p>
    ${g.s.played[seat] ? tip(describe(g.s, g.s.played[seat]!)) : ''}
    ${!seat && g.step === 'offer' && g.lesson === undefined ? row('hand', 'See your hand') : ''}
    ${row('catalog', 'All kitchens & techniques')}`
}

function hand(g: Game) {
  const d = g.base.diners[0]
  const ready = actions(g.base, 0)
  const used = g.s.played[0]
  const hush = g.base.played[1]?.id === 'hush'
  const list = d.hand.map((id) => {
    const c = cards[id]!
    const price = cost(d, id)
    const playable = ready.some((a) => a.id === id)
    const why =
      c.role === (g.s.carver ? 'knife' : 'table')
        ? roles[c.role] + ' only'
        : hush
          ? 'Silenced'
          : d.bones < price
            ? 'Need a loose bone'
            : id === 'stockpot'
              ? 'Need another bone'
              : id === 'marrow'
                ? 'Need a broth'
                : 'No valid cut'
    const active = used?.id === id
    return ui(
      'card:' + id,
      `${technique(id)}<span><b>${c.name}</b>
      <small>${c.faction} · ${roles[c.role]} · ${price ? '1 bone' : 'No fee'}</small>${c.text}
      ${resting(g.setup.tour)?.includes(id) ? '<small class="drawn">Drawn while resting</small>' : ''}
      ${playable ? (active ? '<strong>Selected</strong>' : '') : '<strong>' + why + '</strong>'}</span>`,
      'card',
      playable ? '' : 'disabled',
    )
  })
  return (
    '<p>' +
    d.pair.join(' & ') +
    ' · ' +
    d.bones +
    (d.bones === 1 ? ' loose bone</p>' : ' loose bones</p>') +
    (hush
      ? tip(foe(g) + ' played Hush. You cannot use a technique this course.')
      : '<p>Play one card or save them all. You can change your mind until you ' +
        (g.s.carver ? 'take a platter.' : 'serve.') +
        '</p>') +
    (used ? row('undo', 'Undo ' + cards[used.id]!.name) : '') +
    (list.join('') || tip('No cards left.')) +
    row('close', 'Back to the table')
  )
}

function broth(g: Game, drink: Drink) {
  const d = g.s.diners[0],
    stockpile = stock(d)
  const left = stockpile - drink.appetite - drink.glory
  const portion = meal(d, plate(g.s, g.side!), drink)
  const rival = g.s.diners[1]
  const enemy = meal(rival, plate(g.s, other(g.side!)))
  const reserve = (bones: number, earned: number) => Math.floor(((bones % 2) + earned) / 2)
  const held = left + reserve(d.bones, portion.bones)
  const bowls = stock(rival) + reserve(rival.bones, enemy.bones)
  const warning =
    g.s.course === 6
      ? 'At the final toast, each leftover bowl and new bone pair earns 3 glory.'
      : bowls >= 2
        ? '<b>' +
          foe(g) +
          ' can have ' +
          bowls +
          ' bowls.</b> If he keeps two and leads after eating, he’ll wake the king.'
        : held >= 2
          ? '<b>You can wake the king after this meal.</b> Whoever leads wins, with no points for spare broth.'
          : 'Keep two bowls to wake the king. Leftover broth earns nothing if someone wakes him.'
  function stepper(kind: 'appetite' | 'glory', title: string) {
    return (
      '<div class="count"><span>' +
      item(kind) +
      title +
      '</span>' +
      ui(
        kind + ':-1',
        glyph('minus'),
        '',
        accessible('Remove broth from ' + kind) + (!drink[kind] ? ' disabled' : ''),
      ) +
      drink[kind] +
      ui(kind + ':1', glyph('plus'), '', accessible('Spend broth on ' + kind) + (!left ? ' disabled' : '')) +
      '</div>'
    )
  }
  return (
    entry(
      'broth',
      '<b>' +
        stockpile +
        ' broth available</b> from ' +
        d.bones +
        ' loose bones and ' +
        d.broth +
        ' cooked bowls. Fresh bones arrive after eating.',
    ) +
    (stockpile ? stepper('appetite', '+2 appetite') + stepper('glory', '+3 glory') : '') +
    tip(
      '<b>' +
        portion.capacity +
        ' appetite · ' +
        portion.eat +
        ' eaten · ' +
        portion.spoil +
        ' spoiled</b><br>+' +
        portion.gain +
        ' glory this meal. ' +
        held +
        ' broth after eating.',
    ) +
    '<p>' +
    warning +
    '</p>' +
    (stockpile
      ? confirm(
          'dine',
          (left < stockpile ? 'Drink & eat' : 'Save broth & eat') + ' · +' + portion.gain + ' glory',
        ) + row('set-drink', 'Preview on table')
      : row('close', 'Back to the feast'))
  )
}

function recap(r: Round, canReview: boolean, g: Game) {
  const { served, orders, result } = r
  const details = seats.map((i) => {
    const side = i === 0 ? r.side : other(r.side)
    const cuts = plate(served, side)
    const m = meal(served.diners[i], cuts, orders[i])
    const a = served.played[i]
    return `<div class="recap"><b>${person(g, i)} · Platter ${label(side)}</b>
      <p>${cuts.map((c) => c.name).join(', ')}</p>
      <p class="course-tally">${m.spoil ? token('scraps') : ''}${m.eat} eaten · ${m.spoil} spoiled · ${value('glory', '+' + m.gain)} ${value('bone', '+' + m.bones)}</p>
      <p>Broth for appetite ${orders[i].appetite} · for glory ${orders[i].glory}</p>
      ${a ? '<div class="illustrated entry">' + technique(a.id) + '<p>' + describe(served, a) + '</p></div>' : ''}</div>`
  })
  return `<details ${canReview ? '' : 'open'}><summary>Course ${served.course} · ${person(g, served.carver)} carved · ${result.diners[0].glory}–${result.diners[1].glory}</summary>
    ${details.join('')}${tip(foe(g) + ' · “' + r.reason + '”')}
    ${canReview && !served.carver ? row('compare:' + (served.course - 1), 'Compare all ten splits') : ''}</details>`
}

function compare(round: Round, g: Game) {
  const list = alternatives(round)
  const neutral = alternatives(round, true)
  const stars = list.filter((v, i) => {
    const n = neutral[i]!
    return v.valid && n.valid && difference(v, n)
  }).length
  const head =
    '<p>Keep your technique and try all ten splits against ' +
    foe(g) +
    '’s actual hand. Gains are <b>before drinks or the final toast</b>. Your offer is highlighted.</p>' +
    tip(
      'Tap a pair to compare rivals. ' +
        (stars
          ? '✦ His habit changed the pick, technique or drink on ' + stars + ' of these splits.'
          : 'He made the same choices here with his habit turned off.'),
    )
  return (
    head +
    '<div class="comparison"><b>Platter A</b><b>Pick</b><b>You</b><b>Rival</b>' +
    list
      .map((a, i) => {
        const chosen = a.split.join() === round.original.split.join()
        const cell = (html: string) => '<span class="' + (chosen ? 'marked' : '') + '">' + html + '</span>'
        const cuts = a.split.map((i) => round.original.cuts[i]!.name).join(' + ')
        if (!a.valid) return cell(cuts) + '<span style="grid-column:span 3">Invalid target</span>'
        const act = a.answer.action
        const opposite = neutral[i]!
        const change = opposite.valid && difference(a, opposite)
        const name = cell(
          ui('trace:' + (round.original.course - 1) + ':' + i, cuts, 'replay', accessible('Inspect ' + cuts)),
        )
        return (
          name +
          cell(
            label(a.answer.side) +
              (change ? ' ✦' : '') +
              (act ? '<small>' + cards[act.id]!.name + '</small>' : ''),
          ) +
          [a.you, a.rival].map((m) => cell(value('glory', m.gain) + value('bone', m.bones))).join('')
        )
      })
      .join('') +
    '</div><p>B holds the other three cuts. Pick is ' +
    shortName(rivalOf(g)) +
    '’s choice after any table technique.</p>' +
    row('history', 'Feast log')
  )
}

function inspectReply(g: Game, index: number, pair: number, guest: Guest) {
  const round = g.log[index]!
  const split = splits[pair]!
  const observed = responseTo(round, split)
  const alternative = responseTo(round, split, guest)
  if (!observed.valid || !alternative.valid) throw new Error('Invalid technique for this offer')
  const change = difference(observed, alternative)
  const original = round.original.cuts
  const yours = round.orders[0]
  const actual = rivalOf(g)
  const dishes = seats
    .map((side) => {
      const cuts = original.filter((_, i) => observed.split.includes(i) === (side === 0))
      return (
        '<div><b>Platter ' +
        label(side) +
        '</b><span>' +
        cuts.map(food).join('') +
        '</span><small>' +
        cuts.map((c) => c.name).join(' · ') +
        '</small></div>'
      )
    })
    .join('')
  function reply(v: Response, id: Guest) {
    const { side, action } = v.answer
    const [you, him] = v.result.diners
    const d = v.drink
    const bites = meal(v.served.diners[1], plate(v.served, side), d)
    const neutral = id === 'neutral'
    const who = neutral ? actual : id
    const name = shortName(who)
    const pose = neutral ? 'idle' : appraisal(v.proposal, who, round.habit).offer
    const closure =
      canWake(v.result, 0) && you.glory > him.glory
        ? 'You can wake the king to win.'
        : canWake(v.result, 1) && him.glory > you.glory
          ? name + ' can wake the king to win.'
          : ''
    const move = action
      ? cards[action.id]!.name +
        (action.targets.length
          ? ' on ' +
            action.targets.map((t) => v.served.cuts[t]!.name).join(action.id === 'long-fork' ? ' ↔ ' : ' → ')
          : '')
      : 'No technique'
    const drink =
      [d.appetite ? d.appetite + ' broth for appetite' : '', d.glory ? d.glory + ' broth for glory' : '']
        .filter(Boolean)
        .join(' and ') || 'No broth spent'
    return `<section class="response">
      <div class="reaction" data-pose="${pose}">${portrait(who)}
        <div><b>${neutral ? 'Habit off' : name} · Takes ${label(side)}</b>
          <p>${bites.eat} eaten · ${bites.spoil} spoiled</p></div></div>
      <div class="reply-card">${action ? technique(action.id) : ''}<p>${move} · ${drink}</p></div>
      <p>You ${value('glory', you.glory)} ${value('broth', stock(you))}
        <span>${name} ${value('glory', him.glory)} ${value('broth', stock(him))}</span></p>
      ${closure ? '<p>' + closure + '</p>' : ''}
      </section>`
  }
  const choices: Guest[] = ['neutral', ...rivals.filter((id) => id !== actual)]
  const buttons = choices
    .map((id) => {
      const off = id === 'neutral'
      const title = off ? 'Turn off the habit' : 'Compare with ' + court[id].name
      return ui(
        'trace:' + index + ':' + pair + ':' + id,
        off ? 'Habit<br>off' : portrait(id),
        '',
        accessible(title) + ' aria-pressed="' + (guest === id) + '"',
      )
    })
    .join('')
  const before = observed.result.diners[0]
  const after = alternative.result.diners[0]
  function differenceIn(n: number, unit: string) {
    return n ? Math.abs(n) + (n > 0 ? ' more ' : unit === 'glory' ? ' less ' : ' fewer ') + unit : ''
  }
  const bowls = stock(after) - stock(before)
  const trade = [
    differenceIn(after.glory - before.glory, 'glory'),
    differenceIn(bowls, Math.abs(bowls) === 1 ? 'bowl' : 'bowls'),
  ]
    .filter(Boolean)
    .join(' and ')
  const info = !change
    ? 'Same pick, technique and drink.'
    : guest === 'neutral'
      ? 'His habit changed his ' + change + '.'
      : trade
        ? 'You get ' + trade + '.'
        : 'Different ' + change + '. Your glory and broth stay the same.'
  return `<div class="result-plats replay-plats">${dishes}</div>
    <p class="sub">Same kitchens, cards and stock. Your drink stays fixed (${yours.appetite} for appetite, ${yours.glory} for glory). Scores are before any wake or toast.</p>
    ${reply(observed, actual)}
    <div class="guests"><b>Compare with</b>
    <div role="group" aria-label="Compare this offer with another rival">${buttons}</div></div>
    <div class="verdict" aria-live="polite"><p>${info}</p>${reply(alternative, guest)}</div>
    ${g.lesson === undefined ? row('compare:' + index, 'Back to all ten splits') : row('lesson:' + g.lesson, 'Repeat lesson')}`
}

export function sheet(
  page: string,
  g: Game,
  drink: Drink,
  volatile: boolean,
  session: Session,
): [string, string] {
  const { s } = g
  if (page.startsWith('trace:')) {
    const [, course, split, guest] = page.split(':')
    return [
      g.lesson === undefined ? 'Course ' + (Number(course) + 1) + ' · His choice' : 'The same offer',
      inspectReply(g, Number(course), Number(split), rivals.find((id) => id === guest) ?? 'neutral'),
    ]
  }
  if (page.startsWith('compare:')) return ['What if?', compare(g.log[Number(page.slice(8))]!, g)]
  switch (page) {
    case 'menu': {
      const home = session.active === 'hall'
      const practice = g.lesson !== undefined
      return [
        'The King’s Portion',
        [
          home
            ? ''
            : tip(
                practice
                  ? 'Lesson · ' + lessons[g.lesson!]!.title
                  : 'Feast ' + s.seed + ' · Course ' + s.course + ' of 6 · ' + foe(g),
              ),
          confirm('close', home ? 'Return to hall' : 'Return to table'),
          home ? '' : row('hall', 'Royal hall · Choose a rival'),
          home
            ? row('tournament', 'Royal tournaments')
            : g.setup.tour
              ? row('bracket', 'Tournament progress')
              : '',
          row('help', 'How to play'),
          row('lessons', 'Lessons · ' + session.completed.size + ' of ' + lessons.length),
          home || practice ? '' : row('history', 'Feast log'),
          home
            ? ''
            : practice
              ? row('lesson:' + g.lesson, 'Retry lesson')
              : row('restart', 'Restart this deal'),
          row('catalog', 'Kitchen guide'),
          '<p class="sub">' +
            (volatile
              ? 'Saving unavailable. Keep this tab open.'
              : 'Single feasts, Classic, Royal Kitchens and lessons save separately on this device.') +
            '</p>',
        ].join(''),
      ]
    }
    case 'hint': {
      const lesson = lessons[g.lesson!]!
      return [
        lesson.title,
        '<p><b>' +
          lesson.goal +
          '</b></p>' +
          tip(lesson.hint) +
          dossier(lesson.rival) +
          '<p>' +
          (s.carver
            ? 'Tap a platter, then take it.'
            : 'Tap one cut on each platter to swap. Serve both platters when ready.') +
          ' Choose how to spend stored broth before you eat.</p>' +
          (g.step === 'end'
            ? confirm('lesson:' + g.lesson, 'Try again')
            : confirm('close', 'Back to lesson')) +
          row(g.lesson! >= basics.length ? 'challenges' : 'lessons', 'All lessons'),
      ]
    }
    case 'history':
      return [
        'Feast log',
        '<p>Your glory is shown first. Scores follow each meal.</p>' +
          (g.setup.starters ? openingLog(g.setup.starters, s.over ? s.diners[0].spent : undefined) : '') +
          (g.log.length
            ? g.log
                .slice()
                .reverse()
                .map((r) => recap(r, s.over, g))
                .join('')
            : tip('Finish a course to record the first meal.')) +
          (s.over
            ? tip(
                s.wake === null
                  ? 'Final toast · You +' + finalToast(g, 0) + ' · ' + foe(g) + ' +' + finalToast(g, 1)
                  : person(g, s.wake) + ' woke the king. No final toast.',
              )
            : '<p>After the match, compare your offers against all ten divisions.</p>') +
          confirm('close', 'Back to table'),
      ]
    case 'next-cut':
      return [
        'Up next',
        '<div class="next-cut">' +
          food(s.next!) +
          '<h3>' +
          s.next!.name +
          '</h3>' +
          ingredients(s.next!) +
          '</div>' +
          '<p>This is the heaviest cut in the next course. ' +
          (s.carver ? 'You’ll split the platters.' : 'You’ll choose first.') +
          ' A bowl saved now can buy room for two extra bites.</p>' +
          row('close', 'Back to the table'),
      ]
    case 'restart':
      return [
        'Restart this deal?',
        '<p>Return to course one with the same kitchens, cuts and card draws. This replaces your current feast.</p>' +
          confirm('retry', 'Restart') +
          row('close', 'Cancel'),
      ]
    case 'opening':
      return [
        'Play the example?',
        '<p>Start the original Gullet deal. This replaces your single match. Tournament and lesson progress stay saved.</p>' +
          confirm('example', 'Deal example') +
          row('close', 'Cancel'),
      ]
    case 'wake':
      return [
        'Wake the king?',
        entry(
          'glory',
          'You have <b>' +
            s.diners[0].glory +
            '</b> glory. ' +
            foe(g) +
            ' has <b>' +
            s.diners[1].glory +
            '</b>.',
        ) +
          '<p>Spend two bowls to end the match now. Nobody scores for leftover broth.</p>' +
          confirm(
            'confirm-wake',
            'Wake and ' +
              (s.diners[0].glory === s.diners[1].glory
                ? 'draw'
                : s.diners[0].glory > s.diners[1].glory
                  ? 'win'
                  : 'lose'),
          ) +
          row('close', 'Keep playing'),
      ]
    case 'help':
      return ['How to play', help()]
    case 'guide':
      return ['Bait the bone collector', guide()]
    case 'catalog':
      return ['The kitchens', catalog()]
    case 'hand':
      return ['Techniques', hand(g)]
    case 'broth':
      return ['Drink or hold?', broth(g, drink)]
    case 'diner-0':
      return ['Your stock', diner(g, 0)]
    case 'diner-1':
      return [shortName(rivalOf(g)) + '’s stock', diner(g, 1)]
    default:
      throw new Error('Unknown page')
  }
}
