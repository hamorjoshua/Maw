# Maw · First experiments

[Read the design brief](DESIGN.md)

## Vocabulary

These are proposed jobs across the pool, including roles beyond the six samples. A dash marks an open slot. The table distinguishes effects that merely remove something from those that spend it to get something else.

| Noun | Enters | Leaves | While present | Quantity matters | Spent on |
| --- | --- | --- | --- | --- | --- |
| Course | Deal | Finish eating | Role priority | Remaining courses | — |
| Platter | Divide | Choose and eat | Forces comparison | Two or three cuts | Choose |
| Cut | Pantry | Eat | Binds parts together | Meat load | Consume |
| Meat | Roast | Eat or spoil | Appetite pressure | Glory payout | Eat |
| Bone | Strip cut | Cook | Threat of broth | Pairs | Stockpot |
| Broth | Cook | Drink or serve | Credible appetite | Two wake the king | Serve |
| Spice | Deal | Eat | Expands capacity | Appetite added | Eat first |
| Appetite | Course, spice | Eating | Credible portion | Capacity | Meat |
| Glory | Meat, broth | — | Public lead | Close decision | — |

Glory is protected. Broth is the interesting currency. Track whether an ogre ever sacrifices six drinkable glory for the right to end early.

## Six ways to mix factions

| Pair | Plan to try |
| --- | --- |
| Butchers + Cooks | Roast a cut only the owner of stock can finish. |
| Butchers + Spicers | Concentrate spice where the roast would be wasted. |
| Butchers + Jesters | Offer an uneven split while threatening a later cut swap. |
| Cooks + Spicers | Collect bones instead of seasoning an already edible cut. |
| Cooks + Jesters | Use a swap to keep the bones for a closing feast. |
| Spicers + Jesters | Carve spice into the smaller meal, then use a later chance to swap a heavy cut into a spiced meal when choosing. |

## Questions before writing the engine

Would letting a diner cook broth before finishing a cut make every roast safe? Which side may wake the king first? Is there a common deal where all ten possible splits lead to the same score?

## Test the defining restriction

Let the carver take first pick, still swapping roles each course. Track how often the carver builds two genuinely attractive platters and how much selection depends on the rival’s stored bones.

Enumerate the ten legal splits per deal. Compare a meat balancer with an opponent model that prices broth and the right to close. Check whether instant broth conversion makes five cuts equivalent to a single sum.

## Trial protocol

**First deal** — Write down setup, ties, costs, exhaustion and all legal targets. Start with about twenty simple pieces, drawing from all four factions. Give the human and rival the same legal moves and observation rules. Keep unknown facts out of legal highlights and search inputs.

**Rivals** — Compare random play, immediate gain and two increasing search budgets. Sample hidden information consistent with the public history. Run an equal-budget match with the rival’s habit switched off. Measure latency separately on a phone.

**Matched trials** — For each version, pair all six faction combinations against each other and themselves. Start with ten independent seeds per pairing and swap seats for each seed. That gives 21 pairings × 10 seeds × 2 seats = 420 games per version. Replay identical deals across one-rule changes. Keep a fresh seed block for the final check.

**Decision quality** — Record the options offered, the chosen use, the best immediate alternative, lead changes, repeated actions, time to finish and recoveries from a deficit halfway through. Count each piece’s uses and nonuse. Record fuel use only where fuel exists. Compare longer searches within this game, including uncertainty across deals.

**Failure signals** — Investigate a pair outside 40–60% overall, a single use above 80%, or fuel use at 60% or more. Look for a piece in over half the winning sets, compare its base inclusion rate and rerun without it. Treat these as prompts to inspect matches. Report ties separately.

**Review** — Read at least one whole match and record where the decisions stopped changing. Log one change, reason, before and after, and whether it stayed. Keep failed changes. On a plain phone screen ask the player what was fun, what dragged and which missing fact would have changed a hard choice.

## Design log

| Version | Change | Reason | Evidence | Next |
| --- | --- | --- | --- | --- |
| 0 | Propose the rule “You divide the feast. Your rival chooses a platter before you eat.” | Test whether the same piece changes value with the rival’s options. | Desk review only. No game trials yet. | Which platter did you expect to get back, and what convinced you? |
