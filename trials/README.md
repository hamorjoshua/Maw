# Is the feast worth manipulating?

[New household, learning and Long Fork trials](COURT.md) · This report preserves the original Gullet baseline.

**Keep the chooser’s privilege.** When the chooser picks first, Gullet makes two attractive platters on 87.9% of turns. Give the carver first pick and that falls to 1.1%. In 217 of 420 matched games this change altered who won or whether they drew. It changes the decisions even when it leaves the winner alone.

[Full results, including all ten divisions of a worked hand](results.md)

## How to bait an ogre

On course five, start tied with empty stores and put the techniques aside. The next course will include a Haunch. Try offering **Ribs and Marrow** against **Haunch, Shank and Sausage**.

- Gullet takes the four meat and three bones. The other ogre gets eleven meat, eats six with the Sausage’s spice, and leads 12–8 for the course.
- The planner with Gullet’s search budget and no hoarding habit takes the eleven meat. The 12–8 lead changes hands.
- Finish with Haunch, Ribs, Chop, Marrow and Pepper. After the role swap, perfect division, selection and drinking give the original carver a one-point win against Gullet’s pick or a one-point loss against the planner’s.

This opportunity is narrow enough to be interesting. Holding the forecast fixed, the habit changed **66 of 1,260** legal offers. Across all 70 compatible last courses for each changed pick, it turned 798 outright losses for the original carver into outright wins. These are controlled continuations. A player sees only the heaviest cut in advance, and a table technique could spoil the trap.

## What else the trials found

**Sometimes keep the smaller plate.** On the final course with one broth against one loose bone, the best raw meat balance was optimal in only 52 of 126 possible deals. In 33, an optimal carver could beat every balanced offer while taking less meat. In [row 23](results.md#example-with-all-ten-divisions), the chooser wants the ten meat because it limits their loss to two. The carver gets seven, eats six with broth and cashes two new bones. That wins 15–13. Every split of eight against nine loses.

**Timing matters more than stock alone.** Tied on course five against an empty opponent, a chooser holding one bone and one broth could force an immediate win on 935 of 1,260 offers. Cashing the broth for three points earlier cut that to 284. In 101 of the 126 deals, the carver could prevent an otherwise available wake by choosing the split carefully. By course six an extra bowl for the chooser never eliminated every previously optimal split in our fixed position. A loose bone still did so in 54 deals. The odd bone changes which plate completes a pair.

**The kitchens change play.** Equalizing both players to one starting bone and changing only the carver’s kitchens produced at least two different opening splits on 104 of 128 common deals against Cooks + Jesters. In full self-play, Butchers + Cooks spent 200 bowls on appetite and won early 16 times in 140 seats. Spicers + Jesters spent 100 and won early 45 times. Early endings also reduce the number of chances to drink.

**Watch the opening difficulty.** Gullet’s forecast got the chosen side right 71% of the time. A raw balancer scored only 0.7% against Gullet, while the public-state reader scored 37.7%. The planner scored 52.9%, too close to Gullet’s own 52.0% for a clear advantage in this sample. The opening carver scored 42.5% in self-play. Eleven of 420 games ended after one course. Human tests should check whether players can spot early wakes and infer what the rival wants. The simulations leave player enjoyment and clarity unmeasured.

## One whole match

In seed 73017, Butchers + Spicers carved first against Butchers + Cooks. Both used Gullet’s policy. The scores went 12–12, 25–27, 37–39, 52–54, 64–66, **83–82**. The two-point gap hid an important difference. The first player had four bones and the second had three going into course six.

Whole Roast made Shank + Pepper exactly as meaty as Steak + Chop + Wing. Passing and picking either side would lose 83–85. Spending a bone on Sleight and moving the Shank bone to the Steak denied the carver a final broth. The chooser took the Steak plate and still cashed one pair. The last choice reversed a lead that had held for four courses.

## Balance revision

B, C, S and J stand for Butchers, Cooks, Spicers and Jesters. Scores count a draw as half a win. All pairs played each opponent and themselves.

An initial 420-game pilot on seeds 10000–10209 exposed a strong Cooks + Jesters advantage. Charging one bone for Long Fork even in its home kitchen reduced their score from 77.5% to 70.7%. Moving only one bone with Sleight yielded 75.4%, and both changes together yielded 71.8%. We dropped those edits. Starting with one bone, adding one each for Butchers and Spicers, and subtracting one for Jesters retained the full techniques and narrowed the gap.

Each row below uses 1,260 games on seeds 11000–11629, with 420 seats per pair.

| Opening | BC | BS | BJ | CS | CJ | SJ | Wakes |
|---|---|---|---|---|---|---|---|
| No bones | 37.6% | 29.3% | 58.3% | 41.8% | 75.1% | 57.9% | 623 |
| Revised | 45.4% | 56.5% | 47.4% | 49.2% | 52.3% | 49.3% | 599 |

On a fresh block the six scores ranged from 42.5% to 57.1%. Long Fork deserves another look. It appeared in 51.4% of hands drawn over a match and 64.2% of winners’ hands. Bots used it on 81% of draws. When both bots passed over it, Cooks + Jesters fell to 35.4%. Removing the option entirely risks overcorrecting.

| Matched play | BC | BS | BJ | CS | CJ | SJ | Wakes |
|---|---|---|---|---|---|---|---|
| Standard | 42.5% | 48.6% | 51.4% | 52.5% | 57.1% | 47.9% | 198 |
| Skip Hot Sauce | 48.9% | 46.8% | 53.6% | 43.9% | 61.8% | 45.0% | 205 |
| Skip Long Fork | 54.3% | 65.7% | 42.9% | 61.8% | 35.4% | 40.0% | 184 |
| Skip Sleight | 40.7% | 57.1% | 47.1% | 60.7% | 43.2% | 51.1% | 209 |

## Reproduce

From the repository root with Node 22.18 or later, the scripts use the same rules and decision code as the game. No extra packages are needed.

```sh
npm run --silent trials
node trials/sensitivity.ts
node --test trials/trials.test.ts
```

- `node trials/run.ts` prints [results.md](results.md). Add `--base 80000` for another block or `--json` for per-course match records. The exact pantry puzzles are independent of the seed block.
- `node trials/sensitivity.ts` reproduces the opening comparison, then replays the standard block with each card drawn by over half the winners withheld in turn. Bots still draw that card and preserve their usual beliefs about opposing hands. The last check compares opening divisions on seeds 91000–91127.
- The main run uses 21 unordered kitchen pairings × 10 distinct seeds × both opening roles, repeated across seven conditions for 2,940 games. Seat zero uses the strategy under test, seat one Gullet. Kitchens alternate seats by seed. Switching the opening carver preserves each seat’s draws. The seed fixes all six deals even if play stops early. The two roles for one seed are averaged before calculating paired uncertainty.

Random play samples legal actions with a deterministic stream. Balanced minimizes raw meat difference and otherwise plays greedily. Greedy values immediate glory. Reader models the other diner’s choice, reserves and closing threat. Planner also forecasts responses from up to two plausible hidden hands. Gullet adds a preference for bones and retaining a second bowl. The carver-first experiment lets both bots adapt while preserving the original roles for techniques and waking.

For the two-attractive-plates measure, score both sides for the table player after the knife and before any reply. Use optimal final-course drinks, subtract the cash value of existing stock, and require both sides to yield at least eight and differ by at most two. Carver swing is the carver’s change in lead each course, valuing live bowls at three, loose odd bones at 1.5 and closed games at actual glory. Mean bowls kept excludes fresh bones. Technique percentages use each seat’s actual draws before the match ended.
