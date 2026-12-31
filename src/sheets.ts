import {
  actions,
  cards,
  cost,
  factions,
  meal,
  plate,
  startingBones,
  stock,
  type Action,
  type Drink,
  type Faction,
  type Pair,
  type Seat,
  type State,
} from './rules.ts'
import { alternatives, finalToast, other, type Game, type Round } from './game.ts'
import {
  accessible,
  emblem,
  food,
  glyph,
  ingredients,
  item,
  label,
  player,
  ui,
  value,
  type Icon,
} from './art.ts'

export type Draft = { pair: Faction[]; enemy: Faction[]; drink: Drink }
const seats = [0, 1] as const
const tip = (message: string) => '<div class="tip">' + message + '</div>'
const entry = (icon: Icon, text: string) => '<div class="entry">' + item(icon) + '<p>' + text + '</p></div>'
const row = (op: string, title: string, disabled = false) => ui(op, title, 'row', disabled ? 'disabled' : '')
const confirm = (op: string, title: string, disabled = false) =>
  ui(op, title, 'confirm', disabled ? 'disabled' : '')
const roles = { knife: 'Carver', table: 'Chooser', either: 'Both roles' }
const factionText: Record<Faction, string> = {
  Butchers: 'Double a roast or move meat between cuts.',
  Cooks: 'Take bones and stretch your stock.',
  Spicers: 'Move spice to make heavy platters edible.',
  Jesters: 'Swap cuts, move bones or silence a rival.',
}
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
  return `<p>Win the most <b>glory</b> by the end of six courses. A tie shares the win. Serve the king two bowls of broth to end the feast early.</p>
    <h3>One divides, one decides</h3>
    <p>You carve first. Tap one cut on each platter to swap them, or drag one onto the other. Serve when you like the split. Gullet chooses first and you keep what’s left. Next course, you choose.</p>
    ${entry('meat', '<b>Meat</b> costs 1 appetite and earns 2 glory per bite. Both ogres start each course with 4 appetite. Excess meat spoils.')}
    ${entry('spice', '<b>Spice</b> adds 1 appetite per star on your platter. It always takes effect before you eat.')}
    ${entry('bone', '<b>Bones</b> go into your stock after eating, even if meat spoils. Every two stored bones count as one available broth. They stay loose until spent.')}
    ${entry('broth', '<b>Broth</b> from earlier courses can buy 2 appetite or 3 glory per bowl. Tap <b>Use broth</b> before eating. Keep it for later by leaving it unspent.')}
    ${entry('glory', '<b>Wake the king</b> after eating by paying 2 broth, including newly earned pairs. The carver gets first refusal. Current glory decides the winner immediately. If you finish course six, unused bowls earn 3 glory each instead.')}
    <h3>Reading the table</h3>
    <p>The numbers under each dish show bites eaten, spoilage, glory and new bones before drinks. Your bowl count includes bone pairs. Tap an ogre’s score to inspect their stock and spent cards. Tap <b>Up next</b> for the next course’s heaviest cut.</p>
    ${entry('cards', '<b>Techniques</b> are optional, one per ogre per course. The carver acts first. The chooser may then change the offer before picking. Each ogre starts with two cards and draws one each new course. Played cards are spent.')}
    ${tip('Gullet loves bones until he has two bowls. Try putting the bones on a smaller meal. Check the scores before you give him the power to end the feast.')}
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

function catalog() {
  return `<p>Pick two kitchens for each ogre in <b>New feast</b>. Your specialties are free. Other kitchens charge one loose bone per play, in addition to any ingredient the technique needs.</p>
    ${factions
      .map(
        (f) =>
          `<h3>${item(emblem[f])}${f}</h3>` +
          Object.values(cards)
            .filter((c) => c.faction === f)
            .map((c) => `<p><b>${c.name}</b> · ${roles[c.role]}<br>${c.text}</p>`)
            .join(''),
      )
      .join('')}
    ${row('help', 'How to play')}`
}

function setup(g: Game, draft: Draft) {
  function options(key: 'pair' | 'enemy', name: string) {
    const pair = draft[key]
    return (
      '<h3>' +
      name +
      '<small>' +
      (pair.length === 2 ? value('bone', startingBones(pair as Pair)) + ' at start' : 'Select two') +
      '</small></h3>' +
      '<div class="factions">' +
      factions
        .map((f) =>
          ui(
            key + ':' + f,
            item(emblem[f]) + f + (pair.includes(f) ? glyph('check') : ''),
            'faction',
            'aria-pressed="' + pair.includes(f) + '"',
          ),
        )
        .join('') +
      '</div>'
    )
  }
  return (
    '<p>Choose two kitchens per ogre. Techniques from these kitchens cost no extra bones.</p>' +
    options('pair', 'Your kitchens') +
    options('enemy', 'Gullet’s kitchens') +
    '<p class="sub">Each ogre starts with one bone. Butchers and Spicers add one each. Jesters take one away.</p>' +
    (g.step !== 'end' && g.moves.length ? tip('Starting a new feast replaces your current match.') : '') +
    confirm('begin', 'Deal new feast', draft.pair.length !== 2 || draft.enemy.length !== 2) +
    factions.map((f) => entry(emblem[f], '<b>' + f + '</b> · ' + factionText[f])).join('')
  )
}

function diner(g: Game, seat: Seat) {
  const d = g.s.diners[seat]
  const explains =
    seat === 1
      ? tip(
          'Gullet hoards bones for a second broth. He’ll sacrifice a bite for it and wake the king if he’s ahead.',
        )
      : ''
  return `<h3>${d.pair.join(' & ')}</h3>
    ${entry('glory', '<b>' + d.glory + ' glory</b> banked so far. High glory wins.')}
    ${entry('appetite', '<b>4 base appetite</b> each course. Add spice and broth to eat more.')}
    ${entry('bone', '<b>' + d.bones + ' loose bones</b>. Spend in pairs for broth or one at a time on off-kitchen cards.')}
    ${entry('broth', '<b>' + stock(d) + ' available broth</b> including ' + Math.floor(d.bones / 2) + ' bone pairs and ' + d.broth + ' cooked bowls.')}
    ${explains}
    <h3>Techniques · ${d.hand.length} in hand</h3>
    <p>Spent so far · ${d.spent.map((id) => cards[id]!.name).join(', ') || 'None'}</p>
    ${g.s.played[seat] ? tip(describe(g.s, g.s.played[seat]!)) : ''}
    ${!seat && g.step === 'offer' ? row('hand', 'See your hand') : ''}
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
      `${item(emblem[c.faction])}<span><b>${c.name}</b>
      <small>${c.faction} · ${roles[c.role]} · ${price ? '1 bone' : 'Free'}</small>${c.text}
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
    ' loose bones</p>' +
    (hush
      ? tip('Gullet played Hush. You cannot use a technique this course.')
      : '<p>Play one card or save them all. You can change your mind until you ' +
        (g.s.carver ? 'take a platter.' : 'serve.') +
        '</p>') +
    (used ? row('undo', 'Undo ' + cards[used.id]!.name) : '') +
    (list.join('') || tip('No cards left.')) +
    row('close', 'Back to the table')
  )
}

function broth(g: Game, draft: Draft) {
  const d = g.s.diners[0],
    stockpile = stock(d)
  const left = stockpile - draft.drink.appetite - draft.drink.glory
  const portion = meal(d, plate(g.s, g.side!), draft.drink)
  const rival = g.s.diners[1]
  const enemy = meal(rival, plate(g.s, other(g.side!)))
  const reserve = (bones: number, earned: number) => Math.floor(((bones % 2) + earned) / 2)
  const held = left + reserve(d.bones, portion.bones)
  const bowls = stock(rival) + reserve(rival.bones, enemy.bones)
  const warning =
    g.s.course === 6
      ? 'At the final toast, each leftover bowl and new bone pair earns 3 glory.'
      : bowls >= 2
        ? '<b>Gullet can have ' +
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
        accessible('Remove broth from ' + kind) + (!draft.drink[kind] ? ' disabled' : ''),
      ) +
      draft.drink[kind] +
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

function recap(r: Round, canReview: boolean) {
  const { served, orders, result } = r
  const details = seats.map((i) => {
    const side = i === 0 ? r.side : other(r.side)
    const cuts = plate(served, side)
    const m = meal(served.diners[i], cuts, orders[i])
    const a = served.played[i]
    return `<div class="recap"><b>${player(i)} · Platter ${label(side)}</b>
      <p>${cuts.map((c) => c.name).join(', ')}</p>
      <p>${m.eat} eaten · ${m.spoil} spoiled · ${value('glory', '+' + m.gain)} ${value('bone', '+' + m.bones)}</p>
      <p>Broth for appetite ${orders[i].appetite} · for glory ${orders[i].glory}</p>
      ${a ? '<p>' + describe(served, a) + '</p>' : ''}</div>`
  })
  return `<details ${canReview ? '' : 'open'}><summary>Course ${served.course} · ${player(served.carver)} carved · ${result.diners[0].glory}–${result.diners[1].glory}</summary>
    ${details.join('')}${tip('Gullet · “' + r.reason + '”')}
    ${canReview && !served.carver ? row('compare:' + (served.course - 1), 'Compare all ten splits') : ''}</details>`
}

function compare(round: Round) {
  const list = alternatives(round)
  const head =
    '<p>Keep your technique and try all ten splits against Gullet’s actual hand. These are gains <b>before drinks or the final toast</b>. The highlighted row is your offer.</p>'
  return (
    head +
    '<div class="comparison"><b>Platter A</b><b>Pick</b><b>You</b><b>Gullet</b>' +
    list
      .map((a) => {
        const chosen = a.split.join() === round.original.split.join()
        const cell = (html: string) => '<span class="' + (chosen ? 'marked' : '') + '">' + html + '</span>'
        const name = cell(a.split.map((i) => round.original.cuts[i]!.name).join(' + '))
        if (!a.valid) return name + '<span style="grid-column:span 3">Invalid target</span>'
        const act = a.answer.action
        return (
          name +
          cell(label(a.answer.side) + (act ? '<small>' + cards[act.id]!.name + '</small>' : '')) +
          [a.you, a.rival].map((m) => cell(value('glory', m.gain) + value('bone', m.bones))).join('')
        )
      })
      .join('') +
    '</div><p>B holds the other three cuts. Pick is Gullet’s choice after any table technique.</p>' +
    row('history', 'Feast log')
  )
}

export function sheet(page: string, g: Game, draft: Draft, volatile: boolean): [string, string] {
  const { s } = g
  if (page.startsWith('compare:')) return ['What if?', compare(g.log[Number(page.slice(8))]!)]
  switch (page) {
    case 'menu':
      return [
        'The King’s Portion',
        `
      ${tip('Feast ' + s.seed + ' · Course ' + s.course + ' of 6' + (s.over ? ' · Finished' : ''))}
      ${confirm('close', 'Return to table')}${row('help', 'How to play')}${row('history', 'Feast log')}
      ${row('setup', 'New feast · Choose kitchens')}${row('restart', 'Restart this deal')}${row('catalog', 'Kitchen guide')}
      <p class="sub">${volatile ? 'Saving unavailable. Keep this tab open.' : 'Your feast saves automatically on this device.'}</p>`,
      ]
    case 'history':
      return [
        'Feast log',
        '<p>Your glory is shown first. Scores follow each meal.</p>' +
          (g.log.length
            ? g.log
                .slice()
                .reverse()
                .map((r) => recap(r, s.over))
                .join('')
            : tip('Finish a course to record the first meal.')) +
          (s.over
            ? tip(
                s.wake === null
                  ? 'Final toast · You +' + finalToast(g, 0) + ' · Gullet +' + finalToast(g, 1)
                  : player(s.wake) + ' woke the king. No final toast.',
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
        '<p>Replace this match with the original opening deal.</p>' +
          confirm('example', 'Deal example') +
          row('close', 'Cancel'),
      ]
    case 'wake':
      return [
        'Wake the king?',
        entry(
          'glory',
          'You have <b>' + s.diners[0].glory + '</b> glory. Gullet has <b>' + s.diners[1].glory + '</b>.',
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
    case 'setup':
      return ['New feast', setup(g, draft)]
    case 'hand':
      return ['Techniques', hand(g)]
    case 'broth':
      return ['Drink or hold?', broth(g, draft)]
    case 'diner-0':
      return ['Your stock', diner(g, 0)]
    case 'diner-1':
      return ['Gullet’s stock', diner(g, 1)]
    default:
      throw new Error('Unknown page')
  }
}
