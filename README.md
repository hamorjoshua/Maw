# Maw · The King’s Portion

You divide a feast between two ogres. Your rival chooses first. Outscore Gullet in six courses, or wake the sleeping king while you lead.

[Strategy assessment](trials/README.md) · [Results and ten-way example](trials/results.md) · [Original design draft](DESIGN.md) · [Research questions](RESEARCH.md)

## At the table

The first launch deals a playable match. Tap a cut on each platter to swap them or drag one onto the other. Serve when you like your offer. On even courses, Gullet divides and you tap a platter to claim it. Each ogre can play one optional technique before selection. Tap either score to inspect public stock, kitchen specialties, hand size and spent techniques. Tap the book for the rules and a worked example.

After eating, either ogre may spend two bowls of broth to wake the king. The carver has first refusal. A wake ends the match immediately, so the lead matters more than unspent stock. If the king sleeps through course six, the last toast converts all remaining bowls into glory. Equal glory means a shared win.

The course indicator opens the feast log. After a match, expand a course you carved and choose **Compare all ten splits**. It replays Gullet’s actual response to each possible offer with the same hands and your chosen technique. The comparison shows meal gains before drinks. **Same deal** replays the match from the beginning. **New feast** lets you choose two kitchens for each ogre and draws a fresh seed.

## The working rules

- Four appetite resets each course. Every spice on a platter adds one before eating. Each meat eaten earns two glory. Excess meat spoils.
- Every two loose bones count as one available broth. Bones stay available for technique costs until a pair is spent. Ready-made bowls are spent first. Fresh bones arrive **after** eating and count toward a wake immediately. This keeps a diner with stored broth distinct from one relying on the current joint.
- Before eating, a bowl can buy two extra bites of capacity or three glory. You may hold any number. When eating order cannot change the result, the game resolves it automatically.
- Nine cuts deal without replacement within each course. The five visible cuts must split two and three. Up next reveals a heaviest cut of the following course.
- Twelve techniques span Butchers, Cooks, Spicers and Jesters. Each ogre starts with two cards and draws one per new course. Five of seven draws belong to the chosen kitchens. An outside technique costs an extra loose bone. Changes remain reversible until the offer or choice is committed.
- To balance the six pairs, each ogre starts with one bone, plus one each for Butchers and Spicers, minus one for Jesters. The [matched trials](trials/README.md#balance-revision) compare this with empty stores.
- Gullet evaluates all ten divisions, his own legal techniques and potential replies from up to two sampled opposing hands. His choice considers both stomachs, future stock, the next heavy cut and possible wakes. He puts a premium on filling a second bowl. He never reads your hidden cards or the pantry seed to pick a move.

The [phone frame](src/frame/README.md) handles installation, safe areas, offline play and updates. Progress and the effects setting stay in this browser under `maw:kings-portion:1`. If storage is blocked the current tab still plays. No server account or analytics are required. The earlier dungeon game’s saves are untouched.

## Build and play

Use Node 22.18 or newer. Run `npm ci` once.

| Command | Result |
|---|---|
| `npm run dev` | Vite development server |
| `npm test` | Rules, AI, match, save, frame and experiment checks |
| `npm run build` | Typecheck game and trials, then build the installable site to `dist/` |
| `npm run preview` | Serve the production site locally |
| `npm run standalone` | Create `Maw.html`, one portable playtest file with art, effects, fonts and rules embedded |
| `npm run --silent trials` | Print the complete deterministic strategy comparison |
| `node trials/sensitivity.ts` | Repeat the opening stock and card omission checks |

Serve the contents of `dist/` over HTTPS to install on a phone. Open the site in Safari or Chrome, allow the initial download to finish, then use Add to Home Screen or Install. The standalone file runs without an installation step in browsers that allow local HTML. It has no service worker or automatic updates.

## Replay checks

For a deterministic six-course check, play the opening deal (seed 1122) without techniques. Put the two listed cuts on A on odd courses and choose the listed side on even ones. Save any broth beyond the specified drink.

| Course | Your move | Drink | Your glory / Gullet |
|---|---|---|---|
| 1 | Shank + Ribs | 1 for appetite | 16 / 8 |
| 2 | B | None | 24 / 18 |
| 3 | Steak + Shank | 1 for glory | 33 / 30 |
| 4 | A | 1 for appetite | 47 / 34 |
| 5 | Sausage + Haunch | None | 55 / 49 |
| 6 | A | 1 for appetite | 67 / 66 |

For an early ending, restart and put Steak + Haunch on A. Save your broth. Gullet wakes the king while leading. For an offline check, load the production app, wait for the worker to finish installing, disconnect, reload mid-course and finish the match.
