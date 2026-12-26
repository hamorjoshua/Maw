import type { Action, Scenario } from './rules.ts'
export { limit } from './rules.ts'
export const id = 'maw'
export const name = 'Maw'
export const title = 'The Living Dungeon'
export const unit = 'Visitor'
export const goal =
  'Feed a living dungeon. Lure twelve visitors through its chambers and keep its heart beating.'
export const help =
  '<h3>Keep the heart alive</h3><p>Face all twelve visitors with at least one heart point left and enough essence to meet the quota. You can spend heart to let a dangerous visitor escape.</p>\n <h3>Choose one chamber</h3><p>Rangers are weak to Briars, Knights to the Furnace and Seers to the Mirror. A weakness adds two power. In the same order, their armor resists Furnace, Mirror and Briars by one. The other match is neutral.</p>\n <h3>Feast or escape</h3><p>Match guard to gain two essence. Each point above guard adds one more. Fall short and lose the difference from your heart instead. Champions at 4, 8 and 12 double either outcome.</p><p>The chosen chamber loses three power, down to one. The other two recover one each, up to six. This happens even on escape.</p>'
export const lessons = [
  'Choose the Mirror. Its six power beats the Knight’s guard even after armor subtracts one.',
  'Use Briars. Matching guard earns two essence while the Mirror recovers.',
  'Use the Furnace. Each point above guard adds another essence.',
  'The champion doubles rewards and damage. Use the Furnace again. Weakness adds two power.',
  'Use the recovered Mirror. Look at the list in Visitors to see the coming Rangers.',
  'Choose Briars. A neutral match lets the Furnace and Mirror recover.',
  'Take one damage in Briars. We need the Mirror at full power for the next champion.',
  'Send the Seer into the Mirror. The weakness bonus and champion multiplier pay off.',
  'Use the Furnace. We have enough essence, but we still need to survive the last three visitors.',
  'Let the Ranger escape the Mirror. This costs one heart and strengthens Briars.',
  'Use Briars. The bonus brings Briars up to six, just enough to match guard.',
  'Choose the Furnace. The last champion takes two heart, leaving one. That is enough.',
]
export const guide: Scenario = {
  lair: [5, 4, 6],
  heart: 5,
  quota: 22,
  visitors: [
    { weak: 1, guard: 4 },
    { weak: 2, guard: 5 },
    { weak: 2, guard: 4 },
    { weak: 1, guard: 5 },
    { weak: 0, guard: 4 },
    { weak: 1, guard: 5 },
    { weak: 0, guard: 6 },
    { weak: 2, guard: 6 },
    { weak: 1, guard: 6 },
    { weak: 0, guard: 4 },
    { weak: 0, guard: 6 },
    { weak: 1, guard: 7 },
  ],
}
export const line: Action[] = [2, 0, 1, 1, 2, 0, 0, 2, 1, 2, 0, 1]
// Practice starts partway through a separate scenario.
export const practice: { scenario: Scenario; prefix: Action[]; hint: string }[] = [
  {
    scenario: {
      lair: [6, 6, 5],
      heart: 5,
      quota: 34,
      visitors: [
        { weak: 1, guard: 5 },
        { weak: 2, guard: 6 },
        { weak: 2, guard: 5 },
        { weak: 0, guard: 6 },
        { weak: 0, guard: 5 },
        { weak: 0, guard: 5 },
        { weak: 0, guard: 4 },
        { weak: 1, guard: 6 },
        { weak: 1, guard: 4 },
        { weak: 0, guard: 5 },
        { weak: 2, guard: 4 },
        { weak: 0, guard: 7 },
      ],
    },
    prefix: [1, 1, 2, 0, 0, 2, 0, 1, 1, 2],
    hint: 'Two visitors remain. Save strength for the champion who deals double damage.',
  },
  {
    scenario: {
      lair: [5, 4, 5],
      heart: 7,
      quota: 22,
      visitors: [
        { weak: 2, guard: 6 },
        { weak: 2, guard: 5 },
        { weak: 2, guard: 6 },
        { weak: 1, guard: 7 },
        { weak: 1, guard: 6 },
        { weak: 0, guard: 4 },
        { weak: 0, guard: 5 },
        { weak: 2, guard: 7 },
        { weak: 2, guard: 4 },
        { weak: 2, guard: 6 },
        { weak: 2, guard: 6 },
        { weak: 0, guard: 7 },
      ],
    },
    prefix: [2, 0, 2, 1, 1, 0, 0, 2],
    hint: 'You can spend heart on an escape if it gives a better chamber time to recover.',
  },
]
// Keep these in order. Case numbers identify local saves and playtest records.
// prettier-ignore
export const cases: Scenario[] = [
  {"lair":[5,6,6],"heart":7,"quota":38,"visitors":[{"weak":2,"guard":5},{"weak":1,"guard":4},{"weak":1,"guard":4},{"weak":2,"guard":6},{"weak":1,"guard":6},{"weak":2,"guard":6},{"weak":2,"guard":5},{"weak":2,"guard":5},{"weak":0,"guard":5},{"weak":0,"guard":4},{"weak":2,"guard":4},{"weak":0,"guard":5}]},
  {"lair":[6,6,6],"heart":5,"quota":27,"visitors":[{"weak":1,"guard":4},{"weak":0,"guard":5},{"weak":2,"guard":5},{"weak":0,"guard":6},{"weak":2,"guard":6},{"weak":0,"guard":6},{"weak":2,"guard":4},{"weak":1,"guard":6},{"weak":1,"guard":6},{"weak":2,"guard":6},{"weak":2,"guard":4},{"weak":1,"guard":7}]},
  {"lair":[4,4,6],"heart":8,"quota":22,"visitors":[{"weak":1,"guard":6},{"weak":2,"guard":5},{"weak":1,"guard":4},{"weak":2,"guard":7},{"weak":0,"guard":4},{"weak":0,"guard":5},{"weak":2,"guard":5},{"weak":0,"guard":6},{"weak":1,"guard":5},{"weak":0,"guard":6},{"weak":0,"guard":5},{"weak":0,"guard":5}]},
  {"lair":[5,6,4],"heart":5,"quota":39,"visitors":[{"weak":1,"guard":4},{"weak":1,"guard":4},{"weak":1,"guard":4},{"weak":1,"guard":5},{"weak":1,"guard":5},{"weak":0,"guard":5},{"weak":2,"guard":6},{"weak":0,"guard":6},{"weak":2,"guard":4},{"weak":0,"guard":6},{"weak":0,"guard":4},{"weak":1,"guard":6}]},
  {"lair":[5,5,6],"heart":6,"quota":39,"visitors":[{"weak":1,"guard":5},{"weak":1,"guard":4},{"weak":1,"guard":5},{"weak":0,"guard":5},{"weak":1,"guard":5},{"weak":0,"guard":5},{"weak":2,"guard":6},{"weak":0,"guard":6},{"weak":1,"guard":4},{"weak":1,"guard":5},{"weak":0,"guard":5},{"weak":0,"guard":5}]},
  {"lair":[5,6,6],"heart":5,"quota":33,"visitors":[{"weak":0,"guard":6},{"weak":2,"guard":4},{"weak":2,"guard":5},{"weak":0,"guard":5},{"weak":2,"guard":5},{"weak":0,"guard":4},{"weak":2,"guard":6},{"weak":1,"guard":6},{"weak":1,"guard":5},{"weak":0,"guard":6},{"weak":1,"guard":6},{"weak":2,"guard":7}]},
  {"lair":[4,4,6],"heart":7,"quota":35,"visitors":[{"weak":0,"guard":4},{"weak":0,"guard":6},{"weak":0,"guard":6},{"weak":2,"guard":5},{"weak":0,"guard":4},{"weak":2,"guard":4},{"weak":2,"guard":5},{"weak":1,"guard":6},{"weak":1,"guard":5},{"weak":1,"guard":5},{"weak":2,"guard":4},{"weak":2,"guard":6}]},
  {"lair":[6,5,6],"heart":8,"quota":43,"visitors":[{"weak":2,"guard":4},{"weak":2,"guard":4},{"weak":1,"guard":6},{"weak":0,"guard":6},{"weak":0,"guard":4},{"weak":1,"guard":6},{"weak":0,"guard":4},{"weak":1,"guard":5},{"weak":0,"guard":4},{"weak":0,"guard":6},{"weak":0,"guard":4},{"weak":2,"guard":5}]},
  {"lair":[6,5,5],"heart":8,"quota":42,"visitors":[{"weak":2,"guard":4},{"weak":1,"guard":4},{"weak":0,"guard":6},{"weak":1,"guard":6},{"weak":0,"guard":6},{"weak":1,"guard":6},{"weak":1,"guard":6},{"weak":0,"guard":5},{"weak":2,"guard":4},{"weak":0,"guard":5},{"weak":2,"guard":6},{"weak":1,"guard":5}]},
  {"lair":[4,4,4],"heart":8,"quota":36,"visitors":[{"weak":0,"guard":5},{"weak":1,"guard":4},{"weak":0,"guard":5},{"weak":1,"guard":7},{"weak":1,"guard":4},{"weak":1,"guard":6},{"weak":0,"guard":4},{"weak":0,"guard":5},{"weak":2,"guard":6},{"weak":1,"guard":4},{"weak":0,"guard":4},{"weak":0,"guard":5}]},
  {"lair":[4,4,6],"heart":8,"quota":45,"visitors":[{"weak":2,"guard":6},{"weak":0,"guard":4},{"weak":1,"guard":4},{"weak":0,"guard":5},{"weak":1,"guard":4},{"weak":2,"guard":5},{"weak":1,"guard":5},{"weak":2,"guard":6},{"weak":2,"guard":5},{"weak":1,"guard":4},{"weak":1,"guard":4},{"weak":2,"guard":5}]},
  {"lair":[4,4,6],"heart":8,"quota":33,"visitors":[{"weak":0,"guard":5},{"weak":1,"guard":6},{"weak":2,"guard":4},{"weak":1,"guard":6},{"weak":2,"guard":6},{"weak":0,"guard":5},{"weak":1,"guard":4},{"weak":2,"guard":6},{"weak":2,"guard":6},{"weak":0,"guard":6},{"weak":0,"guard":4},{"weak":2,"guard":6}]},
  {"lair":[5,6,5],"heart":6,"quota":33,"visitors":[{"weak":0,"guard":5},{"weak":0,"guard":4},{"weak":1,"guard":6},{"weak":0,"guard":7},{"weak":0,"guard":5},{"weak":0,"guard":5},{"weak":0,"guard":4},{"weak":1,"guard":6},{"weak":1,"guard":5},{"weak":0,"guard":4},{"weak":0,"guard":4},{"weak":1,"guard":7}]},
  {"lair":[5,4,5],"heart":8,"quota":33,"visitors":[{"weak":1,"guard":4},{"weak":2,"guard":5},{"weak":2,"guard":6},{"weak":0,"guard":7},{"weak":2,"guard":6},{"weak":1,"guard":6},{"weak":1,"guard":6},{"weak":0,"guard":6},{"weak":0,"guard":4},{"weak":1,"guard":6},{"weak":0,"guard":4},{"weak":0,"guard":5}]},
  {"lair":[5,6,4],"heart":6,"quota":41,"visitors":[{"weak":0,"guard":4},{"weak":1,"guard":4},{"weak":1,"guard":5},{"weak":0,"guard":6},{"weak":0,"guard":6},{"weak":0,"guard":4},{"weak":0,"guard":6},{"weak":1,"guard":5},{"weak":0,"guard":4},{"weak":1,"guard":4},{"weak":2,"guard":4},{"weak":1,"guard":6}]},
  {"lair":[4,5,4],"heart":8,"quota":28,"visitors":[{"weak":2,"guard":4},{"weak":1,"guard":6},{"weak":1,"guard":5},{"weak":2,"guard":6},{"weak":1,"guard":4},{"weak":2,"guard":6},{"weak":1,"guard":4},{"weak":1,"guard":7},{"weak":2,"guard":6},{"weak":0,"guard":5},{"weak":2,"guard":6},{"weak":1,"guard":7}]},
  {"lair":[6,5,6],"heart":6,"quota":39,"visitors":[{"weak":1,"guard":5},{"weak":0,"guard":6},{"weak":1,"guard":6},{"weak":2,"guard":5},{"weak":1,"guard":4},{"weak":2,"guard":4},{"weak":0,"guard":6},{"weak":1,"guard":5},{"weak":2,"guard":4},{"weak":2,"guard":6},{"weak":0,"guard":6},{"weak":0,"guard":7}]},
  {"lair":[5,5,5],"heart":8,"quota":33,"visitors":[{"weak":0,"guard":4},{"weak":1,"guard":4},{"weak":1,"guard":5},{"weak":0,"guard":5},{"weak":2,"guard":5},{"weak":0,"guard":4},{"weak":2,"guard":6},{"weak":0,"guard":6},{"weak":0,"guard":4},{"weak":1,"guard":6},{"weak":0,"guard":6},{"weak":0,"guard":7}]},
  {"lair":[4,6,5],"heart":8,"quota":34,"visitors":[{"weak":0,"guard":5},{"weak":0,"guard":5},{"weak":0,"guard":4},{"weak":0,"guard":6},{"weak":1,"guard":6},{"weak":1,"guard":5},{"weak":1,"guard":6},{"weak":1,"guard":7},{"weak":0,"guard":5},{"weak":2,"guard":4},{"weak":0,"guard":4},{"weak":1,"guard":7}]},
  {"lair":[5,4,5],"heart":5,"quota":43,"visitors":[{"weak":0,"guard":4},{"weak":2,"guard":6},{"weak":2,"guard":4},{"weak":1,"guard":6},{"weak":1,"guard":6},{"weak":0,"guard":5},{"weak":1,"guard":4},{"weak":0,"guard":6},{"weak":2,"guard":6},{"weak":2,"guard":5},{"weak":0,"guard":4},{"weak":2,"guard":6}]},
  {"lair":[6,4,6],"heart":5,"quota":35,"visitors":[{"weak":0,"guard":5},{"weak":0,"guard":4},{"weak":0,"guard":4},{"weak":0,"guard":7},{"weak":0,"guard":6},{"weak":2,"guard":4},{"weak":0,"guard":6},{"weak":2,"guard":5},{"weak":0,"guard":5},{"weak":1,"guard":4},{"weak":1,"guard":5},{"weak":2,"guard":7}]},
  {"lair":[6,4,4],"heart":7,"quota":39,"visitors":[{"weak":0,"guard":6},{"weak":2,"guard":5},{"weak":0,"guard":5},{"weak":1,"guard":5},{"weak":2,"guard":4},{"weak":2,"guard":5},{"weak":1,"guard":4},{"weak":2,"guard":5},{"weak":1,"guard":5},{"weak":1,"guard":5},{"weak":0,"guard":6},{"weak":0,"guard":7}]},
  {"lair":[5,6,5],"heart":8,"quota":49,"visitors":[{"weak":1,"guard":4},{"weak":1,"guard":5},{"weak":1,"guard":4},{"weak":2,"guard":5},{"weak":2,"guard":5},{"weak":1,"guard":6},{"weak":1,"guard":6},{"weak":0,"guard":5},{"weak":2,"guard":5},{"weak":0,"guard":5},{"weak":2,"guard":4},{"weak":1,"guard":7}]},
  {"lair":[6,4,6],"heart":6,"quota":34,"visitors":[{"weak":1,"guard":6},{"weak":0,"guard":4},{"weak":2,"guard":4},{"weak":1,"guard":6},{"weak":1,"guard":6},{"weak":2,"guard":6},{"weak":0,"guard":5},{"weak":1,"guard":7},{"weak":2,"guard":4},{"weak":1,"guard":4},{"weak":2,"guard":6},{"weak":2,"guard":6}]},
  // Second chapter. Preserve the original save indices.
  {"lair":[6,6,6],"heart":8,"quota":42,"visitors":[{"weak":2,"guard":5},{"weak":1,"guard":6},{"weak":1,"guard":6},{"weak":2,"guard":6},{"weak":2,"guard":5},{"weak":2,"guard":5},{"weak":1,"guard":5},{"weak":0,"guard":5},{"weak":2,"guard":6},{"weak":0,"guard":4},{"weak":2,"guard":4},{"weak":0,"guard":7}]},
  {"lair":[6,5,5],"heart":6,"quota":45,"visitors":[{"weak":0,"guard":5},{"weak":1,"guard":4},{"weak":2,"guard":5},{"weak":0,"guard":5},{"weak":1,"guard":4},{"weak":2,"guard":4},{"weak":2,"guard":5},{"weak":0,"guard":7},{"weak":1,"guard":4},{"weak":0,"guard":5},{"weak":0,"guard":6},{"weak":0,"guard":6}]},
  {"lair":[5,6,6],"heart":8,"quota":48,"visitors":[{"weak":2,"guard":4},{"weak":0,"guard":4},{"weak":2,"guard":4},{"weak":2,"guard":6},{"weak":1,"guard":4},{"weak":2,"guard":5},{"weak":2,"guard":5},{"weak":1,"guard":5},{"weak":2,"guard":5},{"weak":1,"guard":5},{"weak":1,"guard":4},{"weak":0,"guard":6}]},
  {"lair":[6,5,6],"heart":9,"quota":40,"visitors":[{"weak":1,"guard":5},{"weak":2,"guard":4},{"weak":2,"guard":4},{"weak":0,"guard":5},{"weak":0,"guard":4},{"weak":0,"guard":6},{"weak":0,"guard":5},{"weak":0,"guard":5},{"weak":0,"guard":6},{"weak":0,"guard":6},{"weak":2,"guard":4},{"weak":0,"guard":6}]},
  {"lair":[6,6,6],"heart":7,"quota":46,"visitors":[{"weak":1,"guard":5},{"weak":2,"guard":6},{"weak":2,"guard":5},{"weak":1,"guard":5},{"weak":0,"guard":4},{"weak":0,"guard":4},{"weak":0,"guard":6},{"weak":0,"guard":6},{"weak":1,"guard":4},{"weak":1,"guard":4},{"weak":0,"guard":5},{"weak":1,"guard":5}]},
  {"lair":[5,6,6],"heart":9,"quota":40,"visitors":[{"weak":0,"guard":6},{"weak":2,"guard":4},{"weak":1,"guard":5},{"weak":1,"guard":6},{"weak":0,"guard":6},{"weak":2,"guard":5},{"weak":1,"guard":5},{"weak":2,"guard":6},{"weak":1,"guard":4},{"weak":2,"guard":6},{"weak":0,"guard":6},{"weak":2,"guard":6}]},
  {"lair":[5,5,6],"heart":7,"quota":46,"visitors":[{"weak":0,"guard":6},{"weak":2,"guard":5},{"weak":1,"guard":5},{"weak":0,"guard":5},{"weak":2,"guard":5},{"weak":1,"guard":4},{"weak":2,"guard":6},{"weak":0,"guard":6},{"weak":2,"guard":6},{"weak":0,"guard":5},{"weak":2,"guard":4},{"weak":0,"guard":6}]},
  {"lair":[5,6,6],"heart":8,"quota":39,"visitors":[{"weak":2,"guard":6},{"weak":2,"guard":5},{"weak":2,"guard":5},{"weak":0,"guard":7},{"weak":0,"guard":5},{"weak":0,"guard":4},{"weak":0,"guard":4},{"weak":1,"guard":6},{"weak":1,"guard":6},{"weak":1,"guard":6},{"weak":2,"guard":4},{"weak":1,"guard":6}]},
  {"lair":[5,6,5],"heart":6,"quota":34,"visitors":[{"weak":2,"guard":6},{"weak":2,"guard":4},{"weak":0,"guard":5},{"weak":1,"guard":6},{"weak":1,"guard":6},{"weak":2,"guard":6},{"weak":2,"guard":6},{"weak":1,"guard":6},{"weak":2,"guard":5},{"weak":2,"guard":6},{"weak":0,"guard":5},{"weak":2,"guard":5}]},
  {"lair":[6,5,6],"heart":6,"quota":43,"visitors":[{"weak":1,"guard":4},{"weak":1,"guard":6},{"weak":1,"guard":4},{"weak":2,"guard":6},{"weak":0,"guard":6},{"weak":0,"guard":4},{"weak":0,"guard":5},{"weak":1,"guard":7},{"weak":0,"guard":4},{"weak":1,"guard":6},{"weak":1,"guard":4},{"weak":2,"guard":7}]},
  {"lair":[5,5,6],"heart":5,"quota":37,"visitors":[{"weak":2,"guard":5},{"weak":2,"guard":5},{"weak":1,"guard":6},{"weak":1,"guard":7},{"weak":1,"guard":5},{"weak":0,"guard":5},{"weak":0,"guard":6},{"weak":0,"guard":6},{"weak":2,"guard":4},{"weak":0,"guard":5},{"weak":1,"guard":4},{"weak":2,"guard":7}]},
  {"lair":[6,6,5],"heart":5,"quota":30,"visitors":[{"weak":2,"guard":6},{"weak":1,"guard":6},{"weak":1,"guard":5},{"weak":1,"guard":7},{"weak":1,"guard":5},{"weak":2,"guard":5},{"weak":0,"guard":6},{"weak":0,"guard":5},{"weak":0,"guard":5},{"weak":2,"guard":5},{"weak":0,"guard":6},{"weak":1,"guard":6}]},
]
