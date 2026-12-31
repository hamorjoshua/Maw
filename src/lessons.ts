import { carve, wake, type Rival } from './ai.ts'
import type { Round } from './game.ts'
import { court, shortName } from './court.ts'
import {
  advance,
  canWake,
  deal,
  divide,
  initial,
  meal,
  plate,
  stock,
  type Seat,
  type State,
} from './rules.ts'

export type Lesson = {
  title: string
  goal: string
  hint: string
  rival: Rival
  start: () => State
  practiceWake?: boolean
  judge: (round: Round, woke?: Seat | null) => { won: boolean; message: string }
}

// Each puzzle uses a real five-cut deal with a fixed public ledger. Removing both
// hands isolates one decision. When the rival carves, it makes its own offer.
type Ledger = [glory: number, bones: number]
function position(seed: number, course: number, you: Ledger, rival: Ledger, carver?: Rival): State {
  const s = initial(
    seed,
    [
      ['Butchers', 'Jesters'],
      ['Cooks', 'Jesters'],
    ],
    carver ? 1 : 0,
  )
  s.course = course
  s.cuts = deal(seed, course)
  s.next = deal(seed, course + 1).reduce((a, b) => (a.meat >= b.meat ? a : b))
  function set(seat: Seat, [glory, bones]: Ledger) {
    Object.assign(s.diners[seat], { glory, bones, hand: [] })
  }
  set(0, you)
  set(1, rival)
  const split = carver ? carve(s, { strategy: carver }).split : [0, 1]
  return divide(s, split)
}

function portion(r: Round, seat: Seat) {
  const side = seat === 0 ? r.side : r.side === 0 ? 1 : 0
  return meal(r.served.diners[seat], plate(r.served, side), r.orders[seat])
}

function score(s: State) {
  return s.diners[0].glory + '–' + s.diners[1].glory
}

const small: Lesson = {
  title: 'Room for spice',
  goal: 'Pick a platter that earns you at least 12 glory.',
  hint: 'Each bite earns 2 glory. Start with room for 4 bites and add 1 for each spice on that platter.',
  rival: 'gourmand',
  start: () => position(29387, 2, [10, 0], [10, 0], small.rival),
  judge(r) {
    const m = portion(r, 0)
    const won = m.gain >= 12
    const tally = `You ate ${m.eat} of ${m.meat} meat for ${m.gain} glory.`
    const why = won
      ? 'The Sausage added two spice. Those two cuts fed you more than all three cuts on the other platter.'
      : `${m.spoil} spoiled. Look for a cut that adds appetite as well as meat.`
    return { won, message: tally + ' ' + why }
  },
}

const lure: Lesson = {
  title: 'The bony lure',
  goal: 'Tempt Gullet into leaving you a lead of at least 4 glory.',
  hint: 'Gullet loves a pair of bones. Can you put both on one platter and keep the Pepper away from them?',
  rival: 'gullet',
  start: () => position(93945, 1, [0, 1], [0, 0]),
  judge(r) {
    const [you, gullet] = r.result.diners
    const won = you.glory - gullet.glory >= 4
    const theirs = portion(r, 1)
    const why = won
      ? 'Gullet took both bones to make broth. He could only eat four bites. The Pepper he passed up let you eat six.'
      : theirs.bones < 2
        ? 'With the bones split up, neither platter offered Gullet a whole bowl. Try putting them together.'
        : theirs.spice
          ? 'Gullet got both bones and the spice. Leave him the bones and put the spice to work on your side.'
          : 'The bait worked. Now leave enough meat beside the Pepper to use all six bites of appetite.'
    return { won, message: `You finished ${score(r.result)}. ${why}` }
  },
}

const bone: Lesson = {
  title: 'The fourth bone',
  practiceWake: true,
  goal: 'Wake the king this course and win.',
  hint: 'You have three bones. Two broth cost four bones, and a fresh bone counts as soon as you finish eating.',
  rival: 'chamberlain',
  start: () => position(1468, 4, [35, 3], [30, 0], bone.rival),
  judge(r, woke) {
    const [you, rival] = r.result.diners
    if (canWake(r.result, 0) && woke !== 0)
      return {
        won: false,
        message:
          'You had the fourth bone and the lead. Choose Wake king after eating to win before the next course.',
      }
    if (canWake(r.result, 0) && you.glory > rival.glory) {
      const end = advance(r.result, 0)
      return {
        won: true,
        message: `The Wing supplied your fourth bone. You served two bowls and woke the king to win ${score(end)}. One point was enough.`,
      }
    }
    const why =
      portion(r, 0).bones === 0
        ? 'You left the only bone on the table for the Chamberlain.'
        : 'You took the bone, but drinking spent a pair before you ate.'
    return {
      won: false,
      message: `${why} You finished ${score(r.result)} with ${you.bones} of the four bones needed.`,
    }
  },
}

const sleep: Lesson = {
  title: 'Let him sleep',
  goal: 'Stop Gullet from waking the king this course.',
  hint: 'Gullet needs one more bone. If he gets it, take the lead instead. One bowl buys 3 glory even on a full stomach.',
  rival: 'gullet',
  start: () => position(72005, 3, [18, 2], [20, 3]),
  judge(r) {
    if (!wake(r.result, 1, { strategy: sleep.rival })) {
      return {
        won: true,
        message: `You both ate five bites. Drinking for glory turned a two-point deficit into a ${score(r.result)} lead. Gullet has two bowls but waking the king would lose him the feast.`,
      }
    }
    const end = advance(r.result, 1)
    const yours = portion(r, 0)
    const theirs = portion(r, 1)
    const why =
      yours.eat === theirs.eat && r.orders[1].glory === 0 && !r.orders[0].appetite
        ? 'You matched his bites. Spend your bowl on glory to break his lead.'
        : theirs.eat > 5
          ? `He ate ${theirs.eat} bites. Keep spice away from his heaviest cuts.`
          : 'Try leaving yourself five bites and enough appetite to eat them without broth.'
    return {
      won: false,
      message: `Gullet served two bowls and woke the king. You lost ${score(end)}. ${why}`,
    }
  },
}

const appetite: Lesson = {
  title: 'Eyes too big',
  goal: 'Eat at least 7 bites while the Miser spoils at least 4.',
  hint: 'The Miser wants bones and has no broth. Load his plate past its limit. Keep one spice and a bowl for yourself.',
  rival: 'miser',
  start: () => position(31818, 5, [40, 2], [40, 0]),
  judge(r) {
    const yours = portion(r, 0)
    const theirs = portion(r, 1)
    const won = yours.eat >= 7 && theirs.spoil >= 4
    const tally = `You ate ${yours.eat}. The Miser ate ${theirs.eat} of ${theirs.meat}, wasting ${theirs.spoil}.`
    const why = won
      ? 'His fresh bones arrived too late to save the meat. Your stored broth gave you two extra bites.'
      : theirs.spoil < 4
        ? 'Tempt him with bones beside a heavy joint. Leave him too little spice to finish it.'
        : yours.meat < 7
          ? 'His platter overflowed, but you need seven meat left for yourself.'
          : yours.spice === 0
            ? 'Keep a spiced cut. Your bowl alone only raises appetite to six.'
            : 'Your platter has enough meat. Drink for appetite to make room for two more bites.'
    return { won, message: tally + ' ' + why }
  },
}

export const basics: Lesson[] = [small, lure, bone, sleep, appetite]

// Second folio. Each challenge has exactly one successful split against the
// signature rival, and none against the same search with the preference off.
type Challenge = {
  rival: Rival
  title: string
  seed: number
  goal: string
  hint: string
  success: string
  failure: string
  you?: Ledger
  them?: Ledger
  target?: number
  card?: string
}
function challenge(data: Challenge): Lesson {
  const { rival, title, goal, hint } = data
  return {
    rival,
    title,
    goal,
    hint,
    start() {
      const state = position(data.seed, 3, data.you ?? [20, 0], data.them ?? [20, 0])
      state.diners[1].pair = [...court[rival].pair]
      if (data.card) state.diners[1].hand = [data.card]
      return state
    },
    judge(r) {
      const [you, them] = r.result.diners
      const won =
        data.target === undefined
          ? stock(you) >= 2 && you.glory >= them.glory
          : you.glory - them.glory >= data.target
      const report = 'You finished ' + score(r.result) + '. '
      if (won) return { won, message: report + data.success }
      const portionTaken = portion(r, 1)
      const result =
        shortName(rival) + ' took ' + (r.side === 0 ? 'B' : 'A') + ' and ate ' + portionTaken.eat + '. '
      return { won, message: report + result + data.failure }
    },
  }
}

export const challenges: Lesson[] = [
  challenge({
    rival: 'glutton',
    title: 'A full stomach',
    seed: 3305,
    you: [24, 1],
    them: [20, 0],
    goal: 'Keep two bowls and at least a tie against the Glutton.',
    hint: 'He will take six bites over four. What if the Pepper sat beside the two biggest joints?',
    success:
      'He ate six but left every bone. Your fourth bone makes a second bowl. Save both until you lead.',
    failure: 'You need all three new bones. Give him more edible meat on the boneless side.',
  }),
  challenge({
    rival: 'gullet',
    title: 'Same cuts, new guest',
    seed: 3305,
    you: [18, 0],
    them: [20, 2],
    target: 1,
    goal: 'Turn a two-point deficit into a lead against Gullet.',
    hint: 'Try the same offer as against the Glutton. Gullet can spend his bowl for glory, but he hates to empty it.',
    success:
      'The Glutton took the big roast. Gullet took the bony cuts and saved his broth. Drinking for glory would have put him ahead.',
    failure: 'He wants bones. Keep the spice where it can turn four bites into six.',
  }),
  challenge({
    rival: 'gourmand',
    title: 'Too much pepper',
    seed: 3310,
    target: 4,
    goal: 'Lead the Gourmand by at least 4 glory.',
    hint: 'He craves a heavily seasoned mouthful. Pile the Pepper next to the Sausage, then keep a little spice for the Steak.',
    success:
      'He chose four spice on just three meat. The Wing gave you the one extra bite of appetite you needed for the Steak.',
    failure: 'Try seasoning his lightest portions. Give yourself just enough spice to eat five.',
  }),
  challenge({
    rival: 'miser',
    title: 'The untouched bowl',
    seed: 3304,
    them: [20, 2],
    target: 4,
    goal: 'Lead the Miser by at least 4 glory despite his spare bowl.',
    hint: 'He hates to spend even with a bowl in hand. Two bony cuts with no spice make a fine trap.',
    success:
      'He kept his bowl and the three new bones. He let a bite spoil. You ate six thanks to the Chop and Wing.',
    failure: 'Let him keep his stock. Take enough spice to eat six without it.',
  }),
  challenge({
    rival: 'jester',
    title: 'The joke’s on him',
    seed: 3301,
    target: 6,
    goal: 'Lead the Jester by at least 6 glory.',
    hint: 'He wants your platter to spoil. Offer him the Ribs with Pepper, leaving enough spice among the big cuts to eat six.',
    success: 'He laughed at the five bites you wasted. You still ate six while he ate three.',
    failure: 'Waste is his favorite joke. Make your big platter look impossible to finish.',
  }),
  challenge({
    rival: 'chamberlain',
    title: 'A costly delay',
    seed: 3337,
    target: 2,
    card: 'hot-sauce',
    goal: 'Take the lead. The Chamberlain holds Hot Sauce.',
    hint: 'The next Haunch makes him want to keep his card. Try pairing the two cuts with bones to give him a bowl for later.',
    success:
      'He took the bones and saved Hot Sauce for the next Haunch. He could have used it on your platter to eat eight instead.',
    failure:
      'Let him put something away for next time. His restraint gives you room to take a small lead now.',
  }),
]

export const lessons = [...basics, ...challenges]
export const practiceFor = (id: Rival) => basics.length + challenges.findIndex((c) => c.rival === id)
