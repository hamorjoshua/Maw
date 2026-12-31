import { rivals, type Rival } from './ai.ts'
import { emblem, glyph, item, ornate, ui, value } from './art.ts'
import {
  boutSeed,
  champion,
  court,
  foe,
  preparation,
  shortName,
  stages,
  strengths,
  victory,
  type Tour,
} from './court.ts'
import { opening, type Setup } from './game.ts'
import { lessons, basics, challenges, practiceFor } from './lessons.ts'
import {
  cards,
  factions,
  starterPairs,
  startingBones,
  type Faction,
  type Pair,
  type Starters,
} from './rules.ts'
import type { Session } from './session.ts'

export function portrait(rival: Rival) {
  return `<span class="portrait face-${rival}" aria-hidden="true"><span class="frame"></span></span>`
}
export function royalHall(session: Session) {
  const { duel, cup } = session.slots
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
          : 'Resume tourney'
  const course = !bracket
    ? 'Three matches for the crown'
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

export type Draft = {
  rival: Rival
  habit: number
  tour?: Tour
  pair: Faction[]
  enemy: Faction[]
  starters: Starters
}

export function prepare(session: Session, rival: Rival, tour?: Tour): Draft {
  const last = (tour ? session.slots.cup : session.slots.duel)?.setup ?? session.slots.duel?.setup ?? opening
  const pair = last.pairs[0]
  return {
    rival,
    habit: tour ? 1 : (session.intensity[rival] ?? 1),
    tour,
    pair: [...pair],
    enemy: [...(!tour && last.rival === rival ? last.pairs[1] : court[rival].pair)],
    starters: last.starters ? [...last.starters] : preparation(pair),
  }
}

export function selectKitchen(draft: Draft, who: 'pair' | 'enemy', kitchen: Faction) {
  const pair = draft[who]
  if (pair.includes(kitchen)) pair.splice(pair.indexOf(kitchen), 1)
  else {
    if (pair.length === 2) pair.shift()
    pair.push(kitchen)
  }
  if (who === 'pair' && pair.length === 2) {
    const options = starterPairs(pair as Pair)
    const keep = (p: Starters) => Number(p[0] === draft.starters[0]) + Number(p[1] === draft.starters[1])
    draft.starters = options.reduce((best, p) => (keep(p) > keep(best) ? p : best), preparation(pair as Pair))
  }
}
export function selectTechnique(draft: Draft, role: 0 | 1, id: string) {
  const options = starterPairs(draft.pair as Pair).filter((p) => p[role] === id)
  if (!options.length) return
  draft.starters = options.find((p) => p[1 - role] === draft.starters[1 - role]) ?? options[0]!
}
export function matchFrom(draft: Draft, seed: number): Setup {
  const { pair, enemy, rival, habit, tour, starters } = draft
  return {
    rival,
    habit,
    seed: tour ? boutSeed(tour) : seed,
    pairs: [[...pair] as Pair, [...enemy] as Pair],
    starters: [...starters],
    tour,
  }
}
export const titles = ['Subtle', 'Signature', 'Bold']
export function dossier(rival: Rival, practice = false) {
  const d = court[rival]
  const face = practice
    ? ui('practice:' + practiceFor(rival), portrait(rival) + '<span>Practice</span>', 'study')
    : portrait(rival)
  return `<div class="dossier">${face}<div><b>${d.trait}</b><p>${d.weakness}</p></div></div>`
}
export function route(tour: Tour) {
  return (
    '<ol class="route">' +
    stages(tour.seed)
      .map((id, i) => {
        const score = tour.wins[i]
        return `<li class="${score ? 'won' : i === tour.wins.length ? 'current' : ''}">${score ? glyph('check') : ''}<span>${shortName(id)}<small>${score ? score.join(' – ') : 'Match ' + (i + 1)}</small></span></li>`
      })
      .join('') +
    '</ol>'
  )
}

function options(draft: Draft, key: 'pair' | 'enemy', name: string) {
  const pair = draft[key]
  return `<h3>${name}<small>${pair.length === 2 ? value('bone', startingBones(pair as Pair)) + ' at start' : 'Pick two'}</small></h3>
 <div class="factions">${factions.map((f) => ui(key + ':' + f, item(emblem[f]) + f + (pair.includes(f) ? glyph('check') : ''), 'faction', 'aria-pressed="' + pair.includes(f) + '"')).join('')}</div>`
}
function techniqueSelect(draft: Draft, role: 0 | 1) {
  const legal = starterPairs(draft.pair as Pair)
  const ids = [...new Set(legal.map((t) => t[role]))]
  const id = draft.starters[role]
  return `<label>${role === 0 ? 'Carver' : 'Chooser'}
 <select data-role="${role}">${ids.map((v) => '<option value="' + v + '"' + (v === id ? ' selected' : '') + '>' + cards[v]!.name + '</option>').join('')}</select>
 <small>${cards[id]!.text}</small></label>`
}

export function configure(draft: Draft, session: Session): [string, string] {
  const { rival, tour, pair, enemy } = draft
  const d = court[rival]
  const intro = tour ? route(tour) : ''
  const heading = tour ? 'Tournament · ' + (tour.wins.length + 1) + ' of 3' : d.name
  const enemyConfig = tour
    ? `<div class="lineup"><b>${d.name}</b> · ${enemy.join(' & ')} · ${value('bone', startingBones(enemy as Pair))}</div>`
    : `<div class="temper"><b>Strength of habit</b><div class="levels">${strengths.map((n, i) => ui('habit:' + n, titles[i]!, '', 'aria-pressed="' + (n === draft.habit) + '"')).join('')}</div></div>`
  const cups = tour && session.slots.cup?.setup.tour?.seed === tour.seed
  const retry = cups && session.slots.cup!.setup.tour!.wins.length === tour!.wins.length
  const replace = tour
    ? !cups && !!session.slots.cup && !champion(session.slots.cup)
    : session.slots.duel && session.slots.duel.step !== 'end' && session.slots.duel.moves.length
  const valid = pair.length === 2 && enemy.length === 2
  return [
    heading,
    `<div class="settings">
 ${intro}${tour ? enemyConfig : ''}${dossier(rival, !tour)}${tour ? '' : enemyConfig}
 ${options(draft, 'pair', 'Your kitchens')}
 <h3>Opening techniques</h3>
 ${pair.length === 2 ? '<div class="starters">' + techniqueSelect(draft, 0) + techniqueSelect(draft, 1) + '</div>' : '<p>Choose two kitchens to prepare techniques.</p>'}
 ${tour ? '<p class="sub">Win to advance. Revise your kitchens and cards between matches or retry the same deal.</p>' : options(draft, 'enemy', 'Rival’s kitchens')}
 <details><summary>Kitchen rules</summary><p>Pick two kitchens per ogre. Tap a third to replace the oldest. Each kitchen’s techniques are free. Other cards cost one loose bone. Both ogres prepare a distinct card for each role, then draw one card per course.</p><p>Start with one bone. Butchers and Spicers each add one. Jesters take one away.</p></details>
 ${replace ? '<p class="sub">Starting replaces your current ' + (tour ? 'tournament.' : 'single match.') + '</p>' : ''}
 </div><div class="deal">${ui('begin', valid ? (tour ? (retry ? 'Retry match' : 'Begin match ' + (tour.wins.length + 1)) : 'Begin feast') + glyph('arrow') : 'Choose two kitchens each', 'confirm', valid ? '' : 'disabled')}</div>`,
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
