# Reading the royal household

**An offer can work because of the guest who sees it.** In the two opening rival challenges, put Marrow and Ribs on A against Steak, Haunch and Pepper on B. The Glutton takes B for six bites. Gullet takes A for its three bones. Both rivals see the same food, and the different starting ledgers give the player a reason to want opposite things. Try it under **Lessons → Read a rival**. After solving the first challenge, tap **Compare** to keep both starting scores, kitchens, hands and stocks fixed. In that seat the Glutton and the Gourmand both take B. Gullet, the Miser, the Jester and the Chamberlain all take A. Against Gullet the player gets four more glory but loses two bowls compared with the Glutton.

The controlled comparisons below hold the starting ledger fixed as well. The [complete run](household-results.md) includes counts, kitchen scores and uncertainty estimates. Run `npm run --silent court` from the project root after `npm ci`. Append `-- opponents`, `-- lures`, `-- pilot`, `-- household`, `-- tells`, `-- fork` or `-- prepared` to run one panel. All results use deterministic deals. A win scores 1, a draw ½ and a loss 0. Tournament progression requires a win.

## Can a carver exploit each rival?

For each of the 126 distinct five-cut menus, start tied on course five with zero, one, two or three loose bones **each**. This makes 504 positions and 5,040 legal offers per guest. Both hands are empty. The public preview is a Haunch. Compare each rival at signature strength against the same search with their characteristic preferences disabled. The Chamberlain keeps his forecasting ability in both arms.

We resolve drinks using the player's neutral planning policy and each guest’s own policy. A leading diner who can close does so. Otherwise, average over the 70 equally weighted final menus containing the preview. The guest now carves. For each menu we enumerate all ten divisions, both choices, optimal drinks and final toasts. The last division minimizes the chooser’s best margin.

For the carver who ignores the habit, take every split tied for best against the neutral guest and give that player the most favorable of those splits against the actual guest. For the informed carver, optimize directly against the actual guest. An improvement therefore requires the neutral optima to miss every best offer against the real rival.

| Guest | Pick flips in 5,040 offers | Positions where reading helped, out of 504 | Mean player score gain |
|---|---:|---:|---:|
| Glutton | 420 | 146 | 9.09 points |
| Gourmand | 652 | 217 | 13.40 points |
| Gullet | 124 | 70 | 3.14 points |
| Miser | 399 | 137 | 7.76 points |
| Jester | 942 | 254 | 16.67 points |
| Chamberlain | 81 | 12 | 0.18 points |

The Jester is the most exploitable in this setup. A huge, wasteful platter can still deliver a lead. The Chamberlain is a different puzzle. With no cards, guessing his preferences buys very little. In the playable **A costly delay** challenge he can use Hot Sauce now or save it for a forecast Haunch. If he banks it and takes the bony pair, you lead 32–30. Without the saving habit he plays the card, takes the larger plate and leads 36–30. The unit tests exhaust all ten splits in each of the six rival challenges. Each has one solution at signature strength and none with the habit disabled.

## Are the preferences actually distinct?

The `opponents` panel runs 420 matches per setting against the neutral planner. Twenty-one unordered kitchen pairings get ten seeds apiece from 121000 through 121209. Both starting roles play on each seed. Kitchen assignments alternate and both players use the original shuffled opening rule. Only the tested rival’s habit changes within a pair. Averages pool all courses played, so the mix of late courses can differ between arms.

| Guest | Measured behavior per course | Habit off | Signature |
|---|---|---:|---:|
| Glutton | Bites eaten | 5.521 | 5.755 |
| Gourmand | Bites paired with a unit of spice | 1.759 | 2.477 |
| Gullet | Carried bowls held back from drinking | 0.171 | 0.675 |
| Miser | Loose bones paid in technique fees | 0.080 | 0.054 |
| Jester | Bites wasted by the other player | 0.959 | 2.644 |
| Chamberlain | Fraction of courses saving all techniques | 0.326 | 0.521 |

Gullet's score changed by only −0.1 percentage points even though his stock management changed substantially. The Jester dropped 33.9 points against the planner. His compulsion to leave waste is conspicuous and costly. This is a reason to watch for an easy middle match in human play.

## Can you trust a glance?

The game evaluates both public plates before a table card. It measures the value each cut adds, including a small valuation in isolation, and gives more attention to the stronger platter when the scores separate. A reaction can reflect a desirable ingredient on a platter that eventually loses. The pauses depend on the gap between these scores. A scowl after waiting is a pacing cue. Waiting never forces a move.

The `tells` panel uses 100 fresh opening deals from 191000, with all ten splits, no player technique, and each rival’s regular preparations. Each cut gets one observation per offer. We count the cut as received if the rival actually gets it after any table card, including Long Fork.

| Guest | Received if noticed | Received if ignored | Changed preferred side after a card, per 1,000 offers |
|---|---:|---:|---:|
| Glutton | 84.3% | 39.4% | 110 |
| Gourmand | 68.0% | 51.6% | 88 |
| Gullet | 65.8% | 52.4% | 62 |
| Miser | 80.9% | 40.9% | 0 |
| Jester | 62.5% | 54.9% | 209 |
| Chamberlain | 81.1% | 41.1% | 56 |

The Miser begins this test without the stock needed to use Marrow, which explains his zero side reversals. He still passes up some cuts that caught his eye. These rates describe a specific opening. They do not measure whether a human notices the expression or correctly interprets it.

## Can the first match teach and the last match challenge?

The [original benchmark](results.md) gives a simple meat balancer 0.7% against Gullet. The `pilot` panel holds the player at Butchers + Spicers and varies the Glutton’s kitchens on seeds 172000–172119. Moving him from Butchers + Spicers to Butchers + Jesters retains Whole Roast and Extra Helping, reduces his starting bones from three to one and cuts opening-course losses for that player from **50 to 3 of 120**. Both diners still use the normal provision rules.

The `household` panel uses the actual prepared openings and signature opponents on a separate block of 200 deals from 181000. The player carves first with Butchers + Spicers, Thin Slice and Hot Sauce. Balanced minimizes the raw meat gap and chooses for immediate points. Reader evaluates public outcomes for both diners. Planner also samples potential hidden replies. Each column is **player** score.

| Opponent | Balanced | Reader | Planner |
|---|---:|---:|---:|
| Glutton | 6.3% | 77.5% | 85.8% |
| Gourmand | 13.8% | 89.8% | 93.0% |
| Gullet | 1.0% | 42.0% | 49.0% |
| Miser | 14.2% | 85.3% | 87.0% |
| Jester | 30.5% | 67.3% | 77.5% |
| Chamberlain | 1.3% | 37.5% | 45.3% |

The final opponent resists a basic division much better than the first. Against the Glutton an edible surplus can buy the bones. Against the Chamberlain, exploit occasions when he keeps a card for the future, and watch the next cut before offering a meal that supports an early close. The four possible middle matches vary substantially. These matchups combine culinary pairings, opening cards and behavior. They cannot isolate personality or establish human difficulty.

## Long Fork

**Keep the current price for now.** The card has a measurable advantage. The tested price increases also hurt starting kitchens that already have little stock. The strongest reason to revisit it is guaranteed preparation alongside Hush.

In the original sample, 64.2% of outright winners had drawn Long Fork. The fresh `fork` panel repeats the six-pair round robin with 30 seeds per pairing from 151000 through 151629 and two opening roles per seed. Both bots use Gullet’s policy and the original shuffled openings. A kitchen label uses B for Butchers, C for Cooks, S for Spicers and J for Jesters.

- The Fork appeared in **1,282 of 2,520 seats** (50.9%), including **728 of 1,192 winners** (61.1%). Its holders used it 1,039 times. These rates include any card drawn by match end.
- To isolate access, replay each holder's match with only that seat declining the Fork. Keep it in the hand and leave the rival free to use theirs. At today’s cost, access improved 525 results, worsened 12 and left 745 unchanged. The average paired gain was **35.8 ± 2.3 percentage points** for seats that drew it. A fee affects both players and can also change the number of courses and draws.
- Charging everyone one bone moved the strongest and weakest kitchen scores from a spread of 11.6 points to 17.3. Cooks + Jesters fell from 52.1% to 42.9%. A surcharge of one bone everywhere produced a 13.5-point spread. Disabling it for both seats produced a 33.8-point spread.

| Cost in / outside Jesters | Both seats’ rule | Games whose outcome changed, of 1,260 | Conditional benefit of access |
|---|---|---:|---:|
| 0 / 1 | Current | 0 | 35.8 ± 2.3 points |
| 1 / 1 | Flat one | 232 | 27.3 ± 2.2 points |
| 1 / 2 | Extra bone | 278 | 25.4 ± 2.1 points |
| Unavailable | Neither can play it | 484 | — |

The `prepared` panel compares Hush + Long Fork with Hush + Sleight using the reader against each of the six actual rivals. Each of three Jester pairings gets 20 deals per rival and both starting roles, for 720 matches per arm using seeds 161000–161359. Preparing a different card can change which techniques appear later. This estimates the value of an opening plan.

| Cost in / outside Jesters | Score with Fork | Score with Sleight | Paired difference |
|---|---:|---:|---:|
| 0 / 1 | 52.3% | 42.8% | +9.4 ± 3.9 points |
| 1 / 1 | 45.6% | 44.9% | +0.7 ± 3.7 points |
| 1 / 2 | 46.3% | 45.7% | +0.6 ± 3.7 points |

Differences use unrounded paired scores. The ± values are approximate 95% half-widths using standard errors clustered by deal seed, keeping mirrored roles and both seats together. The experiments describe these policies and deal blocks. The best next human check is whether players repeatedly prepare the same pair, whether they can name a tell they used and whether they change their next offer after seeing the ten-split review.
