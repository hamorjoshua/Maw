import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { rivals } from './ai.ts'
import { move, startMatch, type Game } from './game.ts'
import { performanceAtTable } from './reactions.ts'
import { cues } from './tells.ts'

type Shown = { pose: string; caption: string; ms: number }

/** A table with nobody at it but the rival. Records what he shows and for how long. */
function table(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  Object.assign(globalThis, { window: globalThis, document: { hidden: false, querySelector: () => null } })
  const set = () => ({ dataset: { pose: 'idle' }, tell: { textContent: '' } })
  let hall = set()
  const button = { textContent: '', setAttribute() {} }
  const main = {
    querySelector(q: string) {
      if (q === '.hall') return Object.assign(hall, { querySelector: () => hall.tell })
      if (q.startsWith('.hall[')) return hall.dataset.pose === 'idle' ? hall : null
      return button
    },
    setAttribute() {},
    removeAttribute() {},
  }
  const face = performanceAtTable(main as unknown as HTMLElement, { matches: false } as MediaQueryList)
  const now = () => ({ pose: hall.dataset.pose, caption: hall.tell.textContent })
  return {
    face,
    now,
    // The page replaces the whole table whenever something on it changes.
    rebuild: () => (hall = set()),
    watch(ms: number) {
      const shown: Shown[] = []
      for (let at = 0; at < ms; at += 5) {
        const { pose, caption } = now()
        const last = shown.at(-1)
        if (last?.pose === pose && last.caption === caption) last.ms += 5
        else shown.push({ pose, caption, ms: 5 })
        t.mock.timers.tick(5)
      }
      return shown
    },
  }
}

const clues = ['lick', 'doubt', 'stock', 'pause'] as const

test('each clue holds its own drawing for over two seconds and ends at rest', (t) => {
  const { face, watch } = table(t)
  for (const clue of clues) {
    face.show(startMatch(), clue)
    const shown = watch(3200)
    const held = shown.find((x) => x.pose === clue)!
    assert.ok(held.ms >= 2000, clue + ' shows for ' + held.ms + ' ms')
    assert.equal(held.caption, cues[clue])
    const others = clues.filter((x) => x !== clue)
    assert.ok(!shown.some((x) => others.includes(x.pose as typeof clue)), clue + ' shows a different clue')
    assert.equal(shown.at(-1)!.pose, 'idle')
  }
})

test('an impatient scowl lasts long enough to see', (t) => {
  const { face, watch } = table(t)
  face.show(startMatch())
  const scowl = watch(30_000).find((x) => x.pose === 'fume')!
  assert.ok(scowl.ms >= 1900, scowl.ms + ' ms')
})

test('rebuilding the table keeps an expression, but a new course clears it', (t) => {
  const { face, now, rebuild, watch } = table(t)
  const g = startMatch()
  face.show(g, 'lick')
  watch(600)
  rebuild()
  face.redraw(g)
  assert.deepEqual(now(), { pose: 'lick', caption: cues.lick })
  // Redrawing must not restart the clock either.
  assert.equal(watch(3000).at(-1)!.pose, 'idle')

  face.show(g, 'lick')
  watch(600)
  rebuild()
  face.redraw({ ...g, s: { ...g.s, course: g.s.course + 1 } })
  assert.deepEqual(now(), { pose: 'idle', caption: '' })
})

test('a choosing rival shows one face until he has chosen', (t) => {
  for (const rival of rivals) {
    const { face, watch } = table(t)
    const g: Game = startMatch({ ...startMatch().setup, rival })
    if (g.s.carver) continue
    let chosen = false
    face.serve(g, () => (chosen = true))
    const shown = watch(1300)
    assert.ok(chosen)
    assert.equal(shown.length, 1, rival + ' ' + shown.map((x) => x.pose).join())
    face.stop()
    t.mock.timers.reset()
  }
})

test('every gesture after a meal lasts long enough to follow', (t) => {
  let gestures = 0
  for (const rival of rivals)
    for (let seed = 1; seed <= 12; seed++) {
      const { face, watch } = table(t)
      let g = startMatch({ ...startMatch().setup, rival, seed })
      if (!g.s.carver) {
        g = move(move(g, { type: 'serve', take: null }), { type: 'eat' })
        face.dine(g)
        for (const { pose, ms } of watch(3100)) {
          if (pose === 'finish' || pose === 'raise') {
            gestures++
            assert.ok(ms >= 700, rival + ' ' + pose + ' ' + ms)
          }
          if (pose === 'chew') assert.ok(ms >= 800, rival + ' chew ' + ms)
        }
      }
      face.stop()
      t.mock.timers.reset()
    }
  assert.ok(gestures > 10, 'only ' + gestures + ' gestures were tested')
})
