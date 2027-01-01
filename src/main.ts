import { start } from './frame/start.ts'
import './style.css'
import './court.css'
import './kitchens.css'
import { board, idle, masthead, targets } from './board.ts'
import { move, startLesson, startMatch, type Game, type Move } from './game.ts'
import { glyph, ui } from './art.ts'
import { sheet } from './sheets.ts'
import { chooseOpening, classroom, configure, royalHall, scout } from './lobby.ts'
import { matchFrom, prepare, selectKitchen, selectTechnique, type Draft } from './preparation.ts'
import { banquet, invite, type Invitation } from './banquet.ts'
import { stages, victory, wager } from './court.ts'
import type { Rival } from './ai.ts'
import { performanceAtTable } from './reactions.ts'
import { restore, record, tournamentSlot, type CupSlot } from './session.ts'
import { actions, cards, stock, type Action, type Faction, type Seat } from './rules.ts'
import { effect } from './sound.ts'

start()
const header = document.querySelector('header')!
const main = document.querySelector('main')!
const dialog = document.querySelector('dialog')!
const notice = document.getElementById('notice')!
let volatile = false
function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    volatile = true
    return null
  }
}
const session = restore(read)
let home = session.active === 'hall'
let game = (session.active === 'hall' ? null : session.slots[session.active]) ?? startMatch()
let focus = idle()
let draft: Draft
let invitation: Invitation
let newSeed: number
let setupScroll = 0
let setupSource = ''
let drink = game.drink
let pending = 0
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const reactions = performanceAtTable(main, reduced)
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]!
const cue = (name: Parameters<typeof effect>[0]) => {
  if (session.sound) effect(name)
}

function save() {
  record(session, home ? null : game, (key, data) => {
    try {
      localStorage.setItem(key, data)
    } catch {
      volatile = true
    }
  })
}
function message(text: string) {
  notice.textContent = text
  notice.className = 'toast'
  clearTimeout(pending)
  pending = window.setTimeout(() => {
    notice.className = 'sr'
  }, 3000)
}
function draw(animate = false) {
  const active = (document.activeElement as HTMLElement | null)?.dataset.op
  const old = new Map<string, DOMRect>()
  if (animate && !reduced.matches) {
    main
      .querySelectorAll<HTMLElement>('[data-cut]')
      .forEach((el) => old.set(el.dataset.cut!, el.getBoundingClientRect()))
  }
  header.innerHTML = masthead(game, session.sound, home)
  main.innerHTML = home ? royalHall(session) : board(game, focus)
  if (home) reactions.stop()
  else reactions.redraw(game)
  if (active && !dialog.open)
    document.querySelector<HTMLElement>('[data-op="' + active + '"]')?.focus({ preventScroll: true })
  if (old.size) {
    main.querySelectorAll<HTMLElement>('[data-cut]').forEach((el) => {
      const prev = old.get(el.dataset.cut!)!
      const rect = el.getBoundingClientRect()
      const dx = prev.left - rect.left + (prev.width - rect.width) / 2
      const dy = prev.top - rect.top + (prev.height - rect.height) / 2
      if (Math.abs(dx) + Math.abs(dy) < 3) return
      el.style.zIndex = '5'
      const animation = el.animate(
        [
          { translate: dx + 'px ' + dy + 'px' },
          { translate: dx / 2 + 'px ' + (dy / 2 - 25) + 'px', scale: 1.12 },
          { translate: '0px 0px' },
        ],
        { duration: 320, easing: 'ease-in-out' },
      )
      animation.onfinish = () => {
        el.style.zIndex = ''
      }
    })
  }
  notice.className = 'sr'
  notice.textContent = main.querySelector('.task')!.textContent
}

function commit(m: Move) {
  game = move(game, m)
  focus = idle()
  save()
  draw(m.type === 'swap' || m.type === 'tech' || m.type === 'serve')
  if (m.type === 'serve') reactions.served(game)
  if (m.type === 'eat') reactions.dine(game)
  if (m.type === 'swap' || m.type === 'tech') {
    cue('cut')
    reactions.offer(game)
  } else if (m.type !== 'drink') {
    cue(m.type === 'serve' ? 'plate' : 'knock')
    if (m.type !== 'serve') main.scrollTop = 0
    if (!reduced.matches)
      main.querySelector('.dishes, .outcome')?.animate(
        [
          { opacity: 0.45, translate: '0 9px' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 290 },
      )
  }
}

function pageContent(page: string): [string, string] {
  if (page === 'bracket') return banquet(invitation, session)
  if (page === 'scout') return scout(draft, invitation)
  if (page === 'setup') return configure(draft, session)
  if (page.startsWith('opening:')) return chooseOpening(draft, Number(page.slice(8)) as Seat)
  if (page === 'lessons' || page === 'challenges') return classroom(session, page === 'challenges')
  return sheet(page, game, drink, volatile, session)
}

function withinSetup(page?: string) {
  return page === 'scout' || page?.startsWith('opening:')
}

function openSheet(page: string, keep = false) {
  if (page === 'broth' && !keep) drink = { ...game.drink }
  const scroll = keep ? dialog.scrollTop : 0
  const active = (document.activeElement as HTMLElement | null)?.dataset
  const [title, body] = pageContent(page)
  if (!keep && withinSetup(page)) {
    setupScroll = dialog.scrollTop
    setupSource = active?.op ?? ''
  }
  dialog.dataset.page = page
  dialog.innerHTML =
    '<div class="sheet-title"><h2 id="heading">' +
    title +
    '</h2>' +
    ui('close', glyph('close'), '', 'aria-label="Close"') +
    '</div><div class="content">' +
    body +
    '</div>'
  if (!keep && page === 'bracket' && invitation.saved && victory(invitation.saved)) {
    dialog.querySelector('.festival')?.classList.add('arrival')
    cue('knock')
  }
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = scroll
  if (keep && active) {
    const source = '[data-op="' + active.op + '"]'
    dialog.querySelector<HTMLElement>(source)?.focus({ preventScroll: true })
  } else dialog.querySelector<HTMLElement>('[data-op="close"]')?.focus({ preventScroll: true })
}

function swap(a: number, b: number) {
  const split = game.s.split
  if (split.includes(a) === split.includes(b)) return
  const next = split.map((i) => (i === a ? b : i === b ? a : i))
  if (game.s.played[0]?.id === 'pepper-mill') {
    const p = game.s.played[0]
    const valid = actions({ ...game.base, split: next }, 0).some(
      (x) => x.id === p.id && x.targets[0] === p.targets[0],
    )
    if (!valid) {
      focus = idle()
      draw()
      return message('No spice would be left opposite the mill. Undo Pepper Mill first.')
    }
  }
  commit({ type: 'swap', split: next })
}
function select(i: number) {
  const { target, selected } = focus
  if (i === selected) focus.selected = null
  else if (target) {
    const chosen = selected === null ? [i] : [selected, i]
    const legal = targets(game, focus).filter((p) => chosen.every((v, k) => p[k] === v))
    if (!legal.length) return
    if (chosen.length === legal[0]!.length)
      return commit({ type: 'tech', action: { id: target, targets: chosen } })
    focus.selected = i
  } else if (selected !== null && game.s.split.includes(i) !== game.s.split.includes(selected)) {
    return swap(i, selected)
  } else focus.selected = i
  cue('tap')
  draw()
  if (focus.selected !== null) reactions.track(game, focus.selected)
}

function useCard(id: string) {
  const first: Action | undefined = actions(game.base, 0).find((a) => a.id === id)
  if (!first) return
  if (!first.targets.length) return commit({ type: 'tech', action: first })
  focus = { ...idle(), target: id }
  draw()
  notice.textContent = cards[id]!.text
}

function visit(next: Game | null) {
  home = !next
  if (next) game = next
  focus = idle()
  cue(home ? 'tap' : 'knock')
  save()
  reactions.stop()
  draw()
  main.scrollTop = 0
}
function showCup(slot: CupSlot, fresh = false) {
  invitation = invite(session, slot, newSeed, fresh)
  openSheet('bracket')
}
function returnToSetup() {
  openSheet('setup')
  dialog.scrollTop = setupScroll
  dialog.querySelector<HTMLElement>('[data-op="' + setupSource + '"]')?.focus({ preventScroll: true })
}
dialog.addEventListener('cancel', (e) => {
  if (withinSetup(dialog.dataset.page)) {
    e.preventDefault()
    returnToSetup()
  }
})
function dispatch(op: string) {
  if (reactions.paused) return
  const [kind, arg, id] = op.split(':')
  if (kind === 'variant') {
    if (arg !== tournamentSlot(invitation.tour)) showCup(arg as CupSlot)
    return
  }
  if (kind === 'study') {
    invitation.guest = Number(arg)
    openSheet(dialog.dataset.page!, true)
    dialog.querySelector('.guest-notes')?.scrollIntoView({ block: 'nearest' })
    return
  }
  if (kind === 'preview') {
    selectKitchen(draft, 'preview', arg as Faction)
    openSheet('scout', true)
    dialog.querySelector('.preview')?.scrollIntoView({ block: 'nearest' })
    return
  }
  if (kind === 'mark' && arg) {
    draft.marked = draft.marked === arg ? undefined : arg
    cue('tap')
    openSheet('scout', true)
    dialog.querySelector('.preview-cards')?.scrollIntoView({ block: 'nearest' })
    return
  }
  if (kind === 'scout') {
    draft.preview = [...draft.pair]
    invitation.guest = Number(arg)
    return openSheet('scout')
  }
  if (kind === 'opening') return openSheet(op)
  if (op === 'wager') {
    invitation = { ...invite(session, 'kitchens', wager.seed, true), example: true }
    return openSheet('bracket')
  }
  if (kind === 'prepare') {
    selectTechnique(draft, Number(arg) as Seat, id!)
    cue('tap')
    return returnToSetup()
  }
  if (op === 'back-setup' || (op === 'close' && withinSetup(dialog.dataset.page))) return returnToSetup()
  if (op === 'enter-cup') {
    const { saved, tour } = invitation
    if (saved && saved.step !== 'end') {
      dialog.close()
      if (home || saved !== game) visit(saved)
      return
    }
    draft = prepare(session, stages(tour.seed)[tour.wins.length]!, tour)
    if (invitation.example) {
      draft.pair = [...wager.pair]
      draft.starters = [...wager.starters]
    }
    return openSheet('setup')
  }
  if (op === 'new-cup') {
    newSeed = randomSeed()
    return showCup(tournamentSlot(invitation.tour), true)
  }
  if (kind === 'pair' || kind === 'enemy') {
    selectKitchen(draft, kind, arg as Faction)
    return openSheet('setup', true)
  }
  if (kind === 'habit') {
    draft.habit = Number(arg)
    return openSheet('setup', true)
  }
  if (kind === 'trace' && dialog.open && dialog.dataset.page?.startsWith('trace:')) {
    openSheet(op, true)
    dialog.querySelector('.verdict')?.scrollIntoView({ block: 'nearest' })
    return
  }
  if (kind === 'glory' || kind === 'appetite') {
    drink[kind] += Number(arg)
    return openSheet('broth', true)
  }
  if (dialog.open) dialog.close()
  if (op.startsWith('cut-')) return select(Number(op.slice(4)))
  if (op.startsWith('pick-')) {
    focus.pick = Number(op.slice(5)) as Seat
    cue('plate')
    draw()
    return reactions.inspect(game, focus.pick)
  }
  if (kind === 'card') return useCard(arg!)
  if (kind === 'rival') {
    draft = prepare(session, arg as Rival)
    return openSheet('setup')
  }
  if (kind === 'practice' || kind === 'lesson') {
    const old = session.slots.practice
    const i = Number(arg)
    return visit(kind === 'practice' && old?.lesson === i && old.step !== 'end' ? old : startLesson(i))
  }
  switch (op) {
    case 'hall':
      return visit(null)
    case 'resume':
      return visit(session.slots.duel)
    case 'tournament':
    case 'bracket':
      newSeed = randomSeed()
      return showCup(!home && game.setup.tour ? tournamentSlot(game.setup.tour) : session.lastCup)
    case 'close':
      return
    case 'sound':
      session.sound = !session.sound
      save()
      draw()
      cue('plate')
      return
    case 'cancel':
      focus = idle()
      return draw()
    case 'undo':
      return commit({ type: 'tech', action: null })
    case 'serve':
      return reactions.serve(game, () => commit({ type: 'serve', take: focus.pick }))
    case 'set-drink':
      return commit({ type: 'drink', drink })
    case 'eat':
      if (stock(game.s.diners[0]) && game.moves.at(-1)?.type !== 'drink') return openSheet('broth')
      return commit({ type: 'eat' })
    case 'dine':
      game = move(game, { type: 'drink', drink })
      return commit({ type: 'eat' })
    case 'next':
      return commit({ type: 'next' })
    case 'confirm-wake':
      return commit({ type: 'wake' })
    case 'begin':
      if (draft.tour?.royalKitchens) session.marked = draft.marked
      return visit(startMatch(matchFrom(draft, randomSeed())))
    case 'example':
      return visit(startMatch())
    case 'retry':
      return visit(startMatch(game.setup))
    default:
      return openSheet(op)
  }
}

// Native buttons remain usable by keyboard or tap. Pointer capture adds free
// dragging across platters without intercepting touches outside movable cuts.
type Drag = { x: number; y: number; i: number; el: HTMLElement; pointer: number; ghost?: HTMLElement }
let drag: Drag | null = null
let dragged = false
document.addEventListener(
  'pointerdown',
  () => {
    dragged = false
  },
  true,
)
main.addEventListener('pointerdown', (event) => {
  if (
    home ||
    reactions.paused ||
    game.step !== 'offer' ||
    game.s.carver ||
    focus.target ||
    !event.isPrimary ||
    event.button !== 0
  )
    return
  const el = (event.target as HTMLElement).closest<HTMLElement>('button[data-cut]')
  if (!el) return
  el.setPointerCapture(event.pointerId)
  drag = { x: event.clientX, y: event.clientY, i: Number(el.dataset.cut), el, pointer: event.pointerId }
})
function under(e: PointerEvent) {
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-cut]')
  if (el && drag && game.s.split.includes(Number(el.dataset.cut)) !== game.s.split.includes(drag.i)) return el
}
main.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.pointer) return
  if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return
  if (!drag.ghost) {
    const img = drag.el.querySelector('img')!
    reactions.track(game, drag.i)
    drag.ghost = img.cloneNode() as HTMLElement
    drag.ghost.className = 'ghost'
    drag.ghost.style.width = img.clientWidth + 'px'
    drag.el.classList.add('dragging')
    document.body.append(drag.ghost)
    dragged = true
  }
  drag.ghost.style.left = e.clientX + 'px'
  drag.ghost.style.top = e.clientY + 'px'
  main.querySelector('.hovered')?.classList.remove('hovered')
  under(e)?.classList.add('hovered')
})
// Prevent the browser from interpreting a cut drag as a fling and swallowing
// the very next tap while the simulated momentum is still active.
main.addEventListener(
  'touchmove',
  (e) => {
    if (drag?.ghost && e.cancelable) e.preventDefault()
  },
  { passive: false },
)
function release(e: PointerEvent) {
  if (!drag || drag.pointer !== e.pointerId) return
  const el = e.type === 'pointerup' && drag.ghost ? under(e) : null
  const from = drag.i
  drag.el.classList.remove('dragging')
  drag.ghost?.remove()
  main.querySelector('.hovered')?.classList.remove('hovered')
  drag = null
  if (el) swap(from, Number(el.dataset.cut))
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
  main.addEventListener(event, release)
document.addEventListener('click', (e) => {
  if (dragged && e.detail > 0) {
    dragged = false
    return
  }
  if (
    e.target === dialog &&
    (e.clientX < dialog.getBoundingClientRect().left ||
      e.clientX > dialog.getBoundingClientRect().right ||
      e.clientY < dialog.getBoundingClientRect().top ||
      e.clientY > dialog.getBoundingClientRect().bottom)
  )
    return dispatch('close')
  const el = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-op]')
  if (el && !el.disabled) dispatch(el.dataset.op!)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !dialog.open && !reactions.paused) {
    focus = idle()
    draw()
  }
})
draw()
if (volatile) message('Saving is unavailable. Keep this tab open to continue your feast.')
