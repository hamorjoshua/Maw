# Maw · The King’s Portion

**Divide.** You divide the feast. Your rival chooses a platter before you eat.

Two ogres carve a banquet under a sleeping king’s nose. The choicest cut is worthless to a diner already full, and a bone can make a broth.

Draft for discussion. All proposed values and predicted choices need testing. Based on Joshua Hamor’s *Designing for Magic’s depth*, especially chapters 13–19.

## The match

| Field | First design |
| --- | --- |
| Nouns | Course, platter, cut, meat, bone, broth, spice, appetite, glory. |
| Play | Deal five visible cuts. The carver splits them into platters of two and three and may use one knife technique. The chooser may use one table technique after the split, before selection. Both eat their portions in any order. Swap roles each course. |
| Reply | Start each course with four appetite. Each meat costs one appetite and gives two glory if eaten. Excess meat spoils. Each spice adds one appetite before that cut is eaten. Bank bones after each cut, even if its meat spoils. Spend two anytime for one broth. Drink it for three glory or two appetite. |
| Rival | Gullet hoards bones until a second broth is possible. Show appetite, broth, bones, glory, hand count and spent techniques. Hide the rival’s remaining techniques. |
| Hold back | One technique at most per player per course. Holding a broth makes a heavy platter credible, changing how the rival must divide the next feast. |
| Hurry | After each course either side may wake the king by serving two broth, ending the feast before the next deal. Otherwise stop when the six-course pantry empties. High glory wins. Unserved broth scores only if drunk before closing. |
| Luck | Reveal all five cuts before division. Preview the next heaviest cut. Start with two techniques and draw one per course. Eating and broth conversion are deterministic. |
| Slack | Even the small platter can leave enough bones for broth. The next course reverses the advantage of choosing. Earned glory stays banked. |

## The pool

| Faction | Strength and plan | Its pieces can never |
| --- | --- | --- |
| Butchers | Carve scarce meat into uneven bargains | Create spice or cook broth |
| Cooks | Keep a stock of broth for a heavy meal | Add meat or move spice |
| Spicers | Stretch appetite on a chosen platter | Make bones or add meat |
| Jesters | Disturb a careful split at the table | Create food or change appetite |

Faction limits apply to the text of that faction’s pieces. Shared actions remain available to both players.

| Field | First design |
| --- | --- |
| Mix | Choose two kitchens. A non-specialty technique costs a stored bone. Knife techniques serve the carver. Table techniques serve the chooser. |
| Revision | Review both platters, the one you expected to keep, spoiled meat and the rival’s actual pick. Swap a knife technique for a table technique or reverse that trade. |
| Favorites | Spectacle — Whole Roast doubles a joint. Invention — Stockpot extracts tomorrow’s appetite. Precision — Thin Slice shifts a single bite. |
| Engine | Whole Roast makes a joint too big for a normal stomach. Yesterday’s Stockpot lets you eat it. The rival sees your broth and can still deny you the joint. |
| Screen | Two platters flank the knife. Each cut shows meat stripes, spice stars and bones. A bite strip shows what fits each stomach. Bowls and glory sit by the diners. Show the current course and next heavy cut above. |

## One decision

You can eat six meat with a broth. Gullet can eat four and already has one bone. Do you put the only new bone beside six meat or beside four? If the bone buys enough appetite immediately, the supposed decoy is a full meal.

## Six sample pieces

The first line is the rule a player sees. The uses below it are predictions to test.

### Thin Slice · Butchers · knife

> Move one meat from one cut to another.

1. Balance two platters.
2. Overload the platter the rival wants.
3. Make both acceptable so a hidden swap hurts less.

**Without the restriction** — You simply load your own platter.

### Whole Roast · Butchers · knife

> Double the meat of one joint.

1. Create a banquet.
2. Offer a spectacular but wasteful distraction.
3. Make an uneven split only your broth can exploit.

**Without the restriction** — The temptation is gone.

### Stockpot · Cooks · either

> Turn a single stored bone into one broth.

1. Buy room for two bites.
2. Threaten an early ending.
3. Make the rival choose a big platter just to deny it.

**Without the restriction** — Capacity matters, but cannot influence a pick.

### Pepper Mill · Spicers · knife

> Move all spice on a platter onto one cut of the other.

1. Make a heavy plate edible.
2. Make a small platter look safer than a bony one.
3. Force Gullet to choose between appetite and a second broth.

**Without the restriction** — No choice has to be induced.

### Long Fork · Jesters · table

> Exchange one cut on each platter before choosing.

1. Take a better joint.
2. Deny the last bone needed to wake the king.
3. Move spice away from meat the rival needs to eat.

**Without the restriction** — The carver can now take your improved portion.

### Marrow · Cooks · table

> Trade one broth for three bones. Place one on either platter.

1. Store bones for later.
2. Add a bone to the platter you intend to take for a future broth.
3. Keep loose bones to pay for an off-kitchen technique.

**Without the restriction** — Resource conversion survives the lost bargaining.

## Remove the rule

Let the carver take first pick, still swapping roles each course. Track how often the carver builds two genuinely attractive platters and how much selection depends on the rival’s stored bones.

## First experiment

Enumerate the ten legal splits per deal. Compare a meat balancer with an opponent model that prices broth and the right to close. Check whether instant broth conversion makes five cuts equivalent to a single sum.

**Ask a player** — Which platter did you expect to get back, and what convinced you?

[Vocabulary, faction pairs and testing plan](RESEARCH.md)
