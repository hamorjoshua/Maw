import assert from 'node:assert/strict'
import test from 'node:test'
import { choose, order, rivals } from './ai.ts'
import { feedback, loadGame, move, responseTo, startLesson, storeGame, type Game } from './game.ts'
import { basics, challenges, lessons, practiceFor } from './lessons.ts'
import { drinks, splits, type Seat } from './rules.ts'

// Traverse the actual prompts, including the player's choice to spend the
// two bowls after eating, rather than calling a lesson's predicate in isolation.
function playOut(start: Game) {
  const positions = start.s.carver
    ? ([0, 1] as const).map((take) => move(start, { type: 'serve', take }))
    : splits.map((split) => move(move(start, { type: 'swap', split }), { type: 'serve', take: null }))
  return positions.flatMap((game) =>
    drinks(game.s.diners[0]).flatMap((drink) => {
      const result = move(move(game, { type: 'drink', drink }), { type: 'eat' })
      return result.step === 'end'
        ? [result]
        : [move(result, { type: 'wake' }), move(result, { type: 'next' })]
    }),
  )
}
const counts = [2, 10, 7, 30, 30]
for (const [i, lesson] of lessons.entries()) {
  test(
    'Lesson ' +
      (i + 1) +
      ' · ' +
      lesson.title +
      ' has one replayable solution and useful feedback on every path',
    () => {
      const start = startLesson(i)
      assert.deepEqual(start.s, lesson.start())
      assert.deepEqual(start.s.diners[0].hand, [])
      assert.throws(() => feedback(start))
      const paths = playOut(start)
      assert.equal(paths.length, counts[i] ?? 10)
      for (const end of paths) {
        assert.equal(end.step, 'end')
        assert.equal(end.log.length, 1)
        assert.ok(feedback(end).message.length > 40)
        assert.throws(() => move(end, { type: 'next' }))
        assert.deepEqual(loadGame(storeGame(end, false)), { game: end, sound: false })
      }
      const solved = paths.filter((g) => feedback(g).won)
      assert.equal(solved.length, 1)
      const win = solved[0]!
      if (i === 0) assert.equal(win.side, 0)
      if (i === 1) assert.deepEqual(win.s.split, [1, 2])
      if (i === 2) assert.equal(win.s.wake, 0)
      if (i === 3) {
        assert.equal(win.drink.glory, 1)
        assert.equal(paths.filter((g) => g.s.wake === 1).length, 29)
      }
      if (i === 4) assert.equal(win.drink.appetite, 1)
      if (i >= basics.length) {
        // Same legal actions, hand, deals and search. Turning the habit off
        // removes every solution. A habit must change the pick, card or drink.
        const neutral = playOut({ ...start, setup: { ...start.setup, habit: 0 } })
        assert.equal(
          neutral.some((g) => feedback(g).won),
          false,
        )
        const round = win.log[0]!
        const option = { strategy: lesson.rival, habit: 0 }
        const off = choose(round.original, option)
        assert.ok(
          off.side === win.side ||
            off.action?.id !== round.served.played[1]?.id ||
            JSON.stringify(order(round.original, 1, off.side, option)) !== JSON.stringify(round.orders[1]),
        )
      }
    },
  )
}
test('every portrait has a dedicated trap, and two guests pick opposite sides of the same offer', () => {
  assert.equal(basics.length, 5)
  assert.equal(challenges.length, rivals.length)
  for (const id of rivals) assert.equal(lessons[practiceFor(id)]?.rival, id)
  const [a, b] = (['glutton', 'gullet'] as const).map(
    (rival) => playOut(startLesson(practiceFor(rival))).find((g) => feedback(g).won)!,
  )
  assert.deepEqual(a!.s.cuts, b!.s.cuts)
  assert.deepEqual(a!.s.split, b!.s.split)
  assert.notEqual(a!.side, b!.side)
  assert.throws(() => startLesson(-1))
})

test('changing the guest replays the same offer with identical resources and leaves the ledger intact', () => {
  for (const id of rivals) {
    const solved = playOut(startLesson(practiceFor(id))).find((g) => feedback(g).won)!
    const original = structuredClone(solved)
    const r = solved.log[0]!
    const picks: Seat[] = []
    for (const guest of rivals) {
      const v = responseTo(r, r.original.split, guest)
      assert.ok(v.valid)
      assert.deepEqual(v.proposal, r.original)
      const options = { strategy: guest }
      assert.deepEqual(v.answer, choose(r.original, options))
      assert.deepEqual(v.drink, order(v.served, 1, v.answer.side, options))
      if (id === guest) assert.deepEqual(v.result, r.result)
      picks.push(v.answer.side)
    }
    assert.equal(new Set(picks).size, 2)
    if (id === 'glutton') {
      assert.deepEqual(Object.fromEntries(rivals.map((guest, i) => [guest, picks[i]])), {
        glutton: 1,
        gourmand: 1,
        gullet: 0,
        miser: 0,
        jester: 0,
        chamberlain: 0,
      })
    }
    assert.deepEqual(solved, original)
  }
  const chooser = playOut(startLesson(0))[0]!.log[0]!
  assert.throws(() => responseTo(chooser, [0, 1], 'gullet'))
})
