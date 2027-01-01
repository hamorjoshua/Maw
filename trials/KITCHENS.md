# Royal Kitchens · should I save a trick for the Chamberlain?

**Keep the rule optional and keep Long Fork’s price.** On 8,192 fresh routes, saving Skim and Hot Sauce for the Chamberlain cost the automated player 242 wins against Gullet but earned it **158 more crowns**. Saving Long Fork in a different opening cost it 246 crowns. Across the broader tournament, looking ahead gave no reliable average advantage. A well-practised player may also find a repeatable two-pair pattern.

[All counts and paired estimates](kitchens-results.md) · [Fresh Gullet routes](gullet-results.md) · [Play both sides of the wager](WAGER.md) · [Previous Long Fork study](COURT.md#long-fork)

## The choice in one deal

Start **How to play → Try the Long Fork wager**. After a one-course win over the Glutton, Thin Slice and Hot Sauce are resting. Bring Butchers and Jesters to Gullet. Tap the Chamberlain below the opening cards, mark Long Fork and change your chooser card. The preview tells you whether you can guarantee the Fork in the final.

| Opening against Gullet | Result | Opening against the Chamberlain | Result |
|---|---|---|---|
| Hush + Long Fork | Win 79–72 | Skim + Sleight | Lose 40–42 to a wake |
| Hush + Sleight | Win 79–76 | Skim + Long Fork | **Win 66–65** |

On the second line, Long Fork comes through an ordinary draw against Gullet. Playing it on course six leaves it available for the final. Hush and Sleight were the two prepared cards, so they rest. In the final, swapping Haunch and Pepper on course two turns a 10–12 deficit into a 28–17 lead. The Chamberlain claws back ten points of that lead.

This is a deliberately selected illustration from the evaluation set, seed 622534. Both lines replay through the actual game. They show what can happen under one policy. The broader comparison below gives a good reason to think twice before holding the Fork against Gullet.

## Is every preparation playable?

The [legality test](../src/court.test.ts) takes all six unordered kitchen combinations. Three offer 11 openings and three offer 14. That makes 75 kitchen and card combinations, or **53 distinct ordered card pairs** after removing duplicates. For each winning pair, try all six kitchen combinations again, remove both cards in both roles and compare the result with the live match validator.

| Legal openings left | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 11 | 14 |
|---|---|---|---|---|---|---|---|---|---|
| Cases out of 318 | 6 | 15 | 42 | 24 | 36 | 78 | 42 | 42 | 33 |

Each case keeps at least three possibilities. The tests replay an unused winner, an 8–10 defeat, a 75–75 tie, a reload, a retry with new kitchens and a full three-win run. On seed 10, Hush and Long Fork rest against Gullet. Long Fork appears in the normal hand by course four, costs one bone outside Jesters and can be played. With identical legal openings, Classic and Royal Kitchens produce identical course logs.

## What changed across 8,192 routes?

Each row uses the same 8,192 tournament seeds, player policy and signature rivals. **Classic** takes the strongest opening for the current guest. **Rest** does the same under the new restriction. **Plan** uses the restriction and accounts for the following guests when ranking an opening. A clear requires three outright wins. Only the trial caps retries at two per guest.

In the detailed tables, B means Butchers, C means Cooks, S means Spicers and J means Jesters. A row prefixed with **Jesters** limits only the player’s kitchen combinations. The guest still plays with his own specialties.

| Policy | Clear without retry | Clear within cap | Retries per start | Retries per clear | Switched kitchens | Repeated A–B–A |
|---|---|---|---|---|---|---|
| Classic | 19.8% | 40.8% | 1.661 | 0.817 | 51.7% | 7.4% |
| Rest | 18.3% | 38.4% | 1.716 | 0.841 | 83.2% | 19.7% |
| Plan | 18.4% | 38.1% | 1.714 | 0.826 | 84.4% | 15.8% |

- **Cost of the rule.** Rest cleared 195 fewer routes than Classic, a paired difference of −2.38 ± 0.75 percentage points. The number of different winning card pairs grew from 19 to 29. Skim + Hot Sauce fell from 42.6% to 26.3% of winning openings, and to 23.4% under Plan.
- **Value of looking ahead.** Plan cleared 359 routes that Rest missed and lost 383 that Rest cleared. The difference was −0.29 ± 0.65 points with retries and +0.12 ± 0.52 without. The sign varies across practice samples. Plan’s objective is a clean sweep. It does not predict how a retry will go on a deal it has just lost.
- **Middle guest.** Hold the incoming rest fixed at Thin Slice + Hot Sauce. Changing only the middle guest changed Plan’s middle pair in 42 of 48 comparisons and the kitchens in 34. Even the first pair changed in 19 comparisons. These are all six pairwise guest comparisons within each of eight practice samples. They overlap and serve as a sensitivity check.
- **Hardest route for this player.** With Plan, the Gullet route cleared 30.7% of the time and the Miser route 44.0%. A first try at the middle table beat Gullet 45.7% of the time and the Miser 81.4%. The preferred middle openings included Whole Roast + Extra Helping against Gullet and Stockpot + Marrow against the Miser.

Kitchen switching compares the last winning kitchen combination with the first try at the following table, including routes that later failed. A–B–A counts completed runs whose first and final winning **ordered technique pairs** match, with a different middle pair. The kitchen combination may differ. These rates condition on the tables reached and can change with survival.

## Does the tournament solve itself?

There is a serious **A–B–A risk**. Pool all eight sets of practice results, giving each guest and preparation 768 practice deals. Against all four routes, Rest and Plan now open with Cooks & Spicers, Skim + Hot Sauce. Both return to that pair for the Chamberlain on **all 1,675 clean sweeps**. Including runs with retries, Plan repeats the first pair in 1,953 of 3,299 clears (59.2%). Even Classic shows strong preferences. Its most common winning sequence repeats Skim + Hot Sauce at every table and accounts for 38.0% of its clears.

The middle decision still matters. With pooled practice, Plan chooses Saffron + Extra Helping against the Gourmand, Stockpot + Marrow against the Miser, and Whole Roast + Extra Helping against Gullet and the Jester. The last two use different kitchens. The difference affects starting bones and the cards that can be drawn.

To measure the cost of ignoring the guest, choose the strongest fixed A–B–A script on practice deals, weighting each middle guest equally. That script uses Butchers & Spicers with Whole Roast + Extra Helping in the middle. It clears 1,600 of 8,192 routes without a retry. Adapting to the public guest clears 1,675, a **+0.92 ± 0.44 point** improvement. Of the 75 extra crowns, 47 come against the Gourmand. The two policies pick the same openings on Gullet’s route.

### When does it pay to save a trick?

Change the situation at the start of match two. Suppose you beat the Glutton with Hush + Long Fork. Now Skim + Hot Sauce is available. On each of 2,048 Gullet routes, play each table once using the pooled rankings. Resolve the Chamberlain independently even after a middle loss to isolate the cost of each opening.

| Decision against Gullet | Gullet win | Final preparation | Chamberlain win | Win both |
|---|---|---|---|---|
| Take Skim + Hot Sauce | 49.2% | Saffron + Extra Helping | 29.2% | 296/2,048 (14.5%) |
| Take Whole Roast + Extra Helping | 44.0% | Skim + Hot Sauce | 37.9% | **352/2,048 (17.2%)** |

Plan trades a weaker chance now for 56 more two-match wins, **+2.73 ± 1.96 points**. In the same exercise the advantage was +5.13 against the Gourmand, +4.98 against the Miser and +3.81 against the Jester. This is a conditional exercise. It does not include the price of reaching that particular state. A player who always opens with Skim + Hot Sauce cannot face this choice at the second table.

## How often was Long Fork deliberately saved?

The crude pattern is easy to count. Plan won the middle match without preparing Long Fork and opened the final with it in **1,462 of 5,924** runs that reached the final (24.7%). Rest did so in 19.3% and Classic in 23.6%. The same pattern can happen when the Fork was already unavailable or simply unattractive.

A stricter measure asks what the current-guest policy would prefer at the **same** middle table, with the **same** incoming restrictions. Long Fork was available on 7,305 middle visits. Rest would take it on 430. On 422 of those visits, Plan omitted it and would put it in the final opening after a victory. That is **5.8% of eligible visits**, or 98.1% of the 430 direct conflicts. The plan carried through to an actual first attempt at the final on 316 of the 422 visits. Failed tables and changed openings on retry account for the rest.

Requiring the player to bring Jesters to every match gives a useful check. Rest shows the crude pattern in 92.6% of finals, although Long Fork was always resting at the middle table. Under Plan in this restricted set, none of 1,619 direct conflicts became a deliberate reservation. The distinction between selecting, holding and having no choice matters.

### Controlled exchange of Long Fork and Sleight

The [previous experiment](COURT.md#long-fork) found a +9.4 ± 3.9 point advantage for Hush + Long Fork over Hush + Sleight, scoring a draw as half a win. That study covered both opening roles. Here the player carves first and only a win advances the tournament.

Start with Butchers & Spicers, Thin Slice + Hot Sauce. At the next two tables use the same four techniques and the same kitchens. Pair Hush with Long Fork or Sleight at the Butchers & Jesters table and Skim with the other card at the Cooks & Jesters table. Each route gets one attempt. Play the final separately on every seed. Changing the opening may change later draws through the normal deck rules.

| Across 8,192 routes | Win middle | Win final | Win both |
|---|---|---|---|
| Guarantee Long Fork in the middle | 49.9% | 27.5% | 13.5% |
| Guarantee Long Fork in the final | 36.6% | 33.3% | 12.2% |

Deferring the Fork costs **1.32 ± 0.81 points** over both tables and **1.39 ± 0.71 points** when the Glutton win is also required. Against Gullet, the cost over the last two tables is 4.64 ± 1.31 points (8.7% down to 4.1%). Against the Miser the difference is +0.93 ± 1.80 points. The wager is a counterexample to a blanket recommendation either way.

The earlier flat one-bone price widened the measured kitchen spread from 11.6 to 17.3 points and reduced Cooks & Jesters from 52.1% to 42.9%. No price changes are justified by this comparison. Long Fork remains free with Jesters and costs one loose bone otherwise.

## Does the trade survive a real first match?

The earlier exercise put the player straight into the second match. In the [follow-up](gullet-results.md), each plan starts with the Glutton and has to earn its seat opposite Gullet. We fixed the plans before playing **8,192 fresh tournament seeds**. One attempt per match. A defeat or draw ends the tournament.

With Butchers & Jesters, Hush + Long Fork, the player beat the Glutton on 5,315 routes. Here are four ways to play those same 5,315 routes. Skim + Hot Sauce always comes from Cooks & Spicers. The other two pairs come from Butchers & Spicers.

| Plan | Gullet | Chamberlain | Beat Gullet | Won both |
|---|---|---|---|---|
| Current guest | Skim + Hot Sauce | Saffron + Extra Helping | 49.3% | 724 (13.6%) |
| Save Skim and Hot Sauce | Whole Roast + Extra Helping | Skim + Hot Sauce | 44.8% | **882 (16.6%)** |
| Reverse the same two pairs | Skim + Hot Sauce | Whole Roast + Extra Helping | 49.3% | 665 (12.5%) |
| Repeat in Classic | Skim + Hot Sauce | Skim + Hot Sauce | 49.3% | 972 (18.3%) |

**It paid to take a harder match.** Saving Skim and Hot Sauce reduced the chance of beating Gullet by 4.55 ± 1.51 percentage points. It raised the chance of winning both remaining matches by **2.97 ± 1.16 points**. The two plans disagreed on 1,000 crowns. Saving the pair won 579 of those and lost 421. Counting the earlier losses to the Glutton, tournament completion rose from 8.8% to 10.8%.

Swapping exactly the same two preparations between Gullet and the Chamberlain also favored saving Skim and Hot Sauce, by 4.08 ± 1.13 points among arrivals. This comparison holds the two sets of kitchens and cards fixed across the two matches. It cannot identify which card matters more. Classic lets the player guarantee the pair twice, which beat the saving plan by 1.69 ± 0.91 points.

**The Fork gave the opposite result.** With Butchers & Spicers, Thin Slice + Hot Sauce, the player reached Gullet on a different set of 6,275 routes. We repeated the exchange of Long Fork and Sleight described above. Preparing the Fork against Gullet earned 510 crowns. Saving it for the Chamberlain earned 264. Among those who reached Gullet, the chance of beating both guests fell from 8.1% to 4.2%, a change of −3.92 ± 0.72 points. On 151 seeds only the saving plan won. The wager illustrates a genuine exception.

These comparisons test six particular plans with the same automated player. A higher win rate for one route gives a reason to try the choice with people. It cannot establish how often people will notice it, or whether they will enjoy making it.

## Did less popular cards do useful work?

Every attempt, including a retry, counts once. The [full tables](kitchens-results.md#how-often-each-card-was-prepared) give all twelve rates. They sum to about 200% per column because each attempt has two cards. For Plan, replay the same match with the player passing over one prepared card. The deck keeps that card, all rivals retain their usual options, and the diagnostic replays cannot influence any tournament decision.

| Card | Prepared in Classic | Prepared in Plan | Plan wins gained / lost against passing | Net wins per 100 preparations |
|---|---|---|---|---|
| Extra Helping | 4.8% | 17.1% | 621 / 50 | +9.42 |
| Thin Slice | 2.2% | 9.5% | 287 / 130 | +4.63 |
| Pepper Mill | 1.8% | 4.2% | 149 / 66 | +5.54 |
| Long Fork | 8.0% | 7.2% | 692 / 7 | +26.64 |

Preparing these cards helped in the selected matches compared with declining to use them. That comparison leaves open whether a different opening would have been stronger. Plan never prepared Hush with unrestricted kitchens. No benefit can be estimated there. Of 173 Plan attempts with the Fork resting, 40 drew it before the match ended.

## Reproduce the comparison

Use Node 22.18 or later. From the repository root, run `npm ci`, then `npm test`. The quick command exercises the same paths with a small sample. Use the full command to reproduce the published tables.

```sh
npm run --silent kitchens -- quick
npm run --silent kitchens > trials/kitchens-results.md
node trials/gullet.ts > trials/gullet-results.md
```

- **Practice.** [The fit](kitchen-fit.ts) evaluates 75 preparations against six rivals on identical deals. Eight disjoint cohorts get 96 seeds each, 520000–520767 in total. All policies receive the same 345,600 practice matches. The player uses the existing reader strategy throughout. Each guest uses their actual signature policy, kitchens and preferred opening. The same provision, cost, appetite, draw, drink and wake rules apply in every arm.
- **Rankings.** [The tournament harness](kitchen-cups.ts) ranks every permitted opening before evaluation. Classic and Rest maximize observed wins at the current table. Plan works backwards, multiplying the current smoothed win estimate `(wins + 1) / (deals + 2)` by the best legal continuation after a win. Ties favor more immediate wins, then higher summed glory margin, then stable enumeration order. The player gets the same within-match searches and the same number of practice deals. Looking ahead reuses that table of results and never samples an extra future deal.
- **Evaluation.** Each fit gets 1,024 fresh seeds. The complete block is 620000–628191, with 2,048 routes per middle guest. Use the game’s stage order and seed calculation for each table. The same seed, opponent and food recur on a retry. The policy tries the next ranked legal preparation without repeating a failed combination. Only the winning pair becomes the next restriction. An unrecovered loss or draw stops that run. All frequency tables use actual attempts unless labelled otherwise.
- **Uncertainty.** [The report](kitchen-report.ts) computes differences per matched tournament seed. Each ± value is 1.96 times the sample standard error of those differences, expressed in percentage points. These are approximate intervals conditional on the learned rankings. The cohort table shows how much the rankings matter. The pooled and targeted checks reuse the same evaluation block and are exploratory. No correction for multiple comparisons was applied.
- **Fresh Gullet routes.** [The follow-up](gullet.ts) freezes six plans before playing any new deals. It plays seeds 820002 through 852766 in steps of four. This selects the Gullet route. All three match seeds on each route are distinct from the original practice and evaluation seeds. Within each comparison, the two plans use the same Glutton opening. Neither plan gets a retry. A draw or defeat at any stage ends that run.

## What to watch in a human playtest

The simulations measure game outcomes under defined policies. They cannot tell us whether a person enjoys planning or finds a guest difficult. Give players the wager, then a fresh route with a different middle guest. Before they commit, ask which trick they want available in the final and what they would sacrifice for it. After a loss, watch whether they change the opening, change the offer or simply repeat the sequence. The strongest evidence for the design would be a player explaining why the same pair is worth spending against one guest and saving against another.
