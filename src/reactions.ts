import { appraisal, cues, patience, type Pose } from './tells.ts'
import { foe, rivalOf } from './court.ts'
import { other, type Game } from './game.ts'
import { meal, plate, stock, type Seat } from './rules.ts'

type Frame = Pose | 'blink' | 'taste' | 'swipe' | 'chew' | 'raise' | 'finish'
type Beat = [ms: number, frame: Frame]

// Timed, separately illustrated drawings. Interruptible sequences never
// influence the strategy, the replay ledger or the time to make a move.
export function performanceAtTable(main: HTMLElement, reduced: MediaQueryList) {
  const timers = new Set<number>()
  let paused = false
  let last: Game | undefined
  let eyes: ReturnType<typeof appraisal>
  function look(g: Game) {
    if (last !== g) {
      last = g
      eyes = appraisal(g.s, rivalOf(g), g.setup.habit)
    }
    return eyes
  }
  function paint(pose: Frame, label = '') {
    const hall = main.querySelector<HTMLElement>('.hall')
    if (!hall) return
    hall.dataset.pose = pose
    const text = hall.querySelector('.tell')!
    if (label !== text.textContent) text.textContent = label
  }
  function later(delay: number, act: () => void) {
    const id = window.setTimeout(() => {
      timers.delete(id)
      act()
    }, delay)
    timers.add(id)
  }
  function stop() {
    for (const id of timers) window.clearTimeout(id)
    timers.clear()
  }
  function sequence(beats: Beat[], caption: string) {
    for (const [ms, frame] of beats) {
      const draw = () => paint(frame, caption)
      if (ms === 0) draw()
      else later(ms, draw)
    }
  }
  function wait(g: Game) {
    if (g.step === 'end' || reduced.matches) return
    const visible = () => !document.hidden && !document.querySelector('dialog[open]') && !paused
    function blink() {
      if (visible() && main.querySelector('.hall[data-pose=idle]')) {
        paint('blink')
        later(115, () => paint('idle'))
      }
      later(3800 + Math.random() * 3000, blink)
    }
    function impatient() {
      if (visible()) {
        sequence(
          [
            [0, 'doubt'],
            [210, 'fume'],
            [720 + g.s.course * 105, 'doubt'],
          ],
          cues.fume,
        )
        later(990 + g.s.course * 105, () => paint('idle'))
      }
      later(patience(g.s.course, rivalOf(g)), impatient)
    }
    later(3300 + Math.random() * 2000, blink)
    if (g.step === 'offer') later(patience(g.s.course, rivalOf(g)), impatient)
  }
  function rest(g: Game) {
    paint(g.step === 'end' && g.s.diners[1].glory < g.s.diners[0].glory ? 'fume' : 'idle')
  }
  function show(g: Game, pose: Pose = 'idle') {
    stop()
    if (pose === 'idle' || g.step === 'end') rest(g)
    else {
      if (reduced.matches) paint(pose, cues[pose])
      else if (pose === 'lick') {
        sequence(
          [
            [0, 'watch'],
            [155, 'taste'],
            [275, 'swipe'],
            [460, 'lick'],
            [830, 'taste'],
            [990, 'watch'],
          ],
          cues.lick,
        )
      } else if (pose === 'pause')
        sequence(
          [
            [0, 'watch'],
            [340, 'pause'],
            [1290, 'doubt'],
          ],
          cues.pause,
        )
      else if (pose === 'stock')
        sequence(
          [
            [0, 'watch'],
            [210, 'stock'],
            [1640, 'watch'],
          ],
          cues.stock,
        )
      else if (pose === 'doubt')
        sequence(
          [
            [0, 'watch'],
            [210, 'doubt'],
          ],
          cues.doubt,
        )
      else paint(pose, cues[pose])
      later(reduced.matches ? 3100 : 1920, () => rest(g))
    }
    wait(g)
  }
  function track(g: Game, index: number) {
    if (g.step === 'offer') show(g, look(g).interest(index))
  }
  function inspect(g: Game, side: Seat) {
    const { best, close, take } = look(g)
    show(g, close ? 'pause' : best === side ? 'doubt' : take)
  }
  function offer(g: Game) {
    if (!g.s.carver) show(g, look(g).offer)
    else if (g.s.played[0]) show(g, look(g).close ? 'pause' : 'watch')
  }
  function serve(g: Game, commit: () => void) {
    if (g.s.carver || reduced.matches) {
      commit()
      return
    }
    stop()
    const { delay, offer, close } = look(g)
    paused = true
    main.inert = true
    main.setAttribute('aria-busy', 'true')
    const button = main.querySelector<HTMLElement>('[data-op="serve"]')!
    button.textContent = 'Choosing…'
    button.setAttribute('aria-label', foe(g) + ' is choosing')
    paint('watch', 'Studies the platters')
    later(Math.round(delay * 0.35), () => {
      const pose = close ? 'pause' : offer === 'lick' ? 'watch' : offer
      paint(pose, cues[pose])
    })
    later(delay, () => {
      paused = false
      main.inert = false
      main.removeAttribute('aria-busy')
      commit()
    })
  }
  function served(g: Game) {
    const { best, take } = look(g)
    show(g, g.side === best ? 'doubt' : take)
  }
  // These gestures refer to the actual, now public events of this meal.
  // A bowl is raised to the lips only if broth was really spent on a drink.
  function dine(g: Game) {
    if (reduced.matches) return
    const r = g.log.at(-1)!
    const id = rivalOf(g)
    const d = r.orders[1]
    const rival = meal(r.served.diners[1], plate(r.served, other(r.side)), d)
    const you = meal(r.served.diners[0], plate(r.served, r.side), r.orders[0])
    const drinks = d.appetite + d.glory > 0
    const held = stock(r.result.diners[1])
    const flourish =
      id === 'glutton' && rival.eat >= 5
        ? 'Tears into the roast'
        : id === 'gourmand' && rival.spice
          ? 'Savours the spice'
          : id === 'gullet' && drinks
            ? 'Slurps his broth'
            : id === 'gullet' && held
              ? 'Guards his broth'
              : id === 'miser' && r.result.diners[1].bones >= 2
                ? 'Clutches his bones'
                : id === 'jester' && you.spoil
                  ? 'Laughs at the waste'
                  : id === 'chamberlain'
                    ? 'Checks his figures'
                    : ''
    stop()
    if (flourish) {
      const action: Beat[] = [
        [0, 'watch'],
        [175, 'raise'],
      ]
      if (id !== 'gullet' || drinks) action.push([550, 'finish'])
      if (id === 'glutton' || (id === 'gullet' && drinks)) action.push([1330, 'chew'])
      sequence(action, flourish)
      later(1910, () => rest(g))
    } else if (rival.eat) {
      sequence(
        [
          [0, 'watch'],
          [140, 'chew'],
          [490, 'blink'],
          [670, 'chew'],
          [970, 'blink'],
        ],
        '',
      )
      later(1140, () => rest(g))
    } else rest(g)
    wait(g)
  }
  return {
    get paused() {
      return paused
    },
    show,
    stop,
    track,
    offer,
    inspect,
    serve,
    served,
    dine,
  }
}
