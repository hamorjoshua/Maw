import { rivals, type Rival } from './ai.ts'
import { strengths } from './court.ts'
import { lessons } from './lessons.ts'
import { feedback, key, loadGame, storeGame, type Game } from './game.ts'

export type Slot = 'duel' | 'cup' | 'practice'
export const slotOf = (g: Game): Slot => (g.lesson !== undefined ? 'practice' : g.setup.tour ? 'cup' : 'duel')
const slotKey = (slot: Slot) => (slot === 'duel' ? key : key + ':' + slot)
const settingsKey = key + ':court'

// Retain the original save key for duels. A practice attempt and a cup can
// each be suspended without costing the player a course in either other mode.
export function restore(read: (key: string) => string | null) {
  let sound = true
  function load(slot: Slot) {
    const raw = read(slotKey(slot))
    if (!raw) return null
    const { game, sound: effects } = loadGame(raw)
    if (slot === 'duel') sound = effects
    return slotOf(game) === slot ? game : null
  }
  const slots = { duel: load('duel'), cup: load('cup'), practice: load('practice') }
  const intensity: Partial<Record<Rival, number>> = {}
  const completed = new Set<number>()
  let active: Slot | 'hall' = slots.duel ? 'duel' : 'hall'
  const raw = read(settingsKey)
  if (raw) {
    try {
      const settings = JSON.parse(raw)
      if (typeof settings.sound === 'boolean') sound = settings.sound
      const mode = settings.active
      active =
        (mode === 'duel' || mode === 'cup' || mode === 'practice') && slots[mode as Slot] ? mode : 'hall'
      if (Array.isArray(settings.completed)) {
        for (const i of settings.completed) if (Number.isInteger(i) && lessons[i]) completed.add(i)
      }
      for (const id of rivals) {
        const n = settings.intensity?.[id]
        if (strengths.includes(n)) intensity[id] = n
      }
    } catch {
      // Preserve playable ledgers even if preferences could not be decoded.
    }
  }
  return { slots, active, sound, completed, intensity }
}
export type Session = ReturnType<typeof restore>

export function record(session: Session, game: Game | null, write: (key: string, data: string) => void) {
  if (game) {
    const slot = slotOf(game)
    session.active = slot
    session.slots[slot] = game
    if (game.lesson !== undefined && game.step === 'end' && feedback(game).won)
      session.completed.add(game.lesson)
    if (slot === 'duel' && game.setup.rival) session.intensity[game.setup.rival] = game.setup.habit ?? 1
    write(slotKey(slot), storeGame(game, session.sound))
  } else session.active = 'hall'
  const { active, sound, completed, intensity } = session
  write(settingsKey, JSON.stringify({ active, sound, completed: [...completed], intensity }))
}
