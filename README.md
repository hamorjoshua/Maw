# Maw · The King’s Portion

You divide five cuts of food between two ogres. Your rival chooses first. Read the guest across the table, leave him something he can’t resist, and win in six courses or wake the sleeping king while you lead.

[Royal Kitchens study](trials/KITCHENS.md) · [Paired tournament results](trials/kitchens-results.md) · [Gullet follow-up](trials/gullet-results.md) · [Play the Long Fork wager](trials/WAGER.md) · [Illustrations](art/README.md)

[Royal household and Long Fork study](trials/COURT.md) · [Household results](trials/household-results.md) · [Original strategy study](trials/README.md) · [Original results](trials/results.md) · [Design draft](DESIGN.md) · [Research questions](RESEARCH.md)

## Enter the hall

**Single feast.** Choose one of the six portraits. Pick two kitchens and a pair of opening techniques. The carver and chooser slots accept cards legal for that role, including dual-role cards. You need two different cards. Each player prepares from their own two kitchens. Choose Subtle, Signature or Bold for each guest’s habit. A bold rival is more likely to make a tempting mistake.

**Royal tournament.** Beat the Glutton, one of four middle rivals and the Chamberlain to claim the crown. Tap any guest on the invitation to see his kitchens, starting bones, habit and tell. The route is fixed for that tournament. Each rival plays at Signature strength. A draw or defeat lets you change your preparation and retry the same deal as often as you like. The crown at the table opens your progress.

- **Classic** lets you repeat any legal opening each match.
- **Royal Kitchens** makes your two opening techniques rest after a victory, even if you never played them. You can still draw and use them at the usual cost. Beat the next guest and they return. Only the most recent winning pair rests. A defeat, tie or retry keeps the same restriction. Your rival prepares as usual.

Tap **Change** on a card to see all options for that role. In Royal Kitchens, tap the next guest below your opening cards to try different kitchens for the following match. Tap one of the six cards to mark it. The star reminds you if a choice would make that trick rest. You can ignore the reminder, and previewing leaves your current pair alone. At the end, tap each defeated guest to see which two techniques you took to that table.

**Try a decision that lasts two matches.** Open **How to play → Try the Long Fork wager**. Take Hush and Long Fork to Gullet, or give up the guaranteed Fork for a chance to use it against the Chamberlain. Replay the same route from the guide. The [walkthrough](trials/WAGER.md) includes both tested lines behind a spoiler. Starting this deal replaces your current Royal Kitchens run.

**Lessons.** Start with five single-course puzzles in Basics. Learn why size can mislead, how to bait a diner, when one bone wins, how to stop a wake and how to use the appetite limit. Each attempt gives feedback about your actual decision. Read a rival contains six more challenges, one for each guest. A portrait’s Practice link goes straight to that guest’s challenge. After solving a carving puzzle, tap **Compare**. Put a different guest in the same seat and see how the choice changes.

Tap MAW to return to the hall. A single feast, Classic, Royal Kitchens and a practice attempt each have their own save. Use **Switch to** on a saved tournament to visit the other variant. Your active game resumes after a reload. The game stores your completed lessons and individual habit settings on this device.

## At the table

Tap one cut on each platter to swap them, or drag one onto the other. On even courses, your rival divides and you tap a platter to claim it. Each ogre can play one optional technique before selection. Tap either score to inspect stock, kitchen specialties, hand size and spent techniques. Tap the book for the rules and the original worked example.

Watch the rival’s face when you pick up a cut or change the offer. He may follow it, glance at his stock, lick his lips or look suspicious. A close offer can make him hesitate. An impatient scowl becomes more frequent as the courses pass. Each clue holds for about three seconds, or until your next move changes it. You never have a time limit. His table technique can still change the choice. With reduced motion enabled, held expressions and captions preserve the clues.

| Guest | How to play him |
|---|---|
| The Glutton · Insatiable | Give him enough spice to eat a big joint. Pocket the bones he leaves behind. |
| The Gourmand · Particular | Season a small portion beyond what it actually needs. |
| Gullet · The Hoarder | Offer the bones for his second bowl only when you can stay ahead. |
| The Miser · Possessive | Give him a bony cut he would have to spend stock to finish. |
| The Jester · Mischievous | Let him see wasted meat on your plate. Keep enough edible bites to take the lead. |
| The Chamberlain · Calculating | Let him save a technique for the next heavy cut. Threaten to close before he can use it. |

After eating, either ogre may spend two bowls of broth to wake the king. The carver has first refusal. A wake ends the match immediately, so the lead matters more than unspent stock. If the king sleeps through course six, the last toast converts all remaining bowls into glory. Equal glory means a shared win in a single match.

The course indicator opens the feast log. After a match, expand a course you carved and choose **Compare all ten splits**. A star marks a different pick, card, target or drink when that rival's habit is switched off. Tap a pair of cuts to compare both replies with the same hands, your technique and your original drink. The table shows gains before drinks. The detailed comparison shows scores after eating, before a wake or toast. Tap a portrait to switch just the guest. He inherits the same kitchens, stock, hand and strength of habit. The original result stays saved.

## The working rules

- Four appetite resets each course. Every spice on a platter adds one before eating. Each meat eaten earns two glory. Excess meat spoils.
- Every two loose bones count as one available broth. Bones stay available for technique costs until a pair is spent. Ready-made bowls are spent first. Fresh bones arrive **after** eating and count toward a wake immediately. This keeps a diner with stored broth distinct from one relying on the current joint.
- Before eating, a bowl can buy two extra bites of capacity or three glory. You may hold any number. When eating order cannot change the result, the game resolves it automatically.
- Nine cuts deal without replacement within each course. The five visible cuts must split two and three. Up next reveals a heaviest cut of the following course.
- Twelve techniques span Butchers, Cooks, Spicers and Jesters. Each ogre starts with two cards and draws one per new course. Five of seven draws belong to the chosen kitchens. An outside technique costs an extra loose bone. Changes remain reversible until the offer or choice is committed.
- To balance the six pairs, each ogre starts with one bone, plus one each for Butchers and Spicers, minus one for Jesters. The [matched trials](trials/README.md#balance-revision) compare this with empty stores.
- All six rivals enumerate all ten divisions and their own legal techniques. They estimate table replies using up to two sampled hands drawn from the public kitchens. Their decisions use visible food and stock, the public preview and their own hand. The Chamberlain also solves three plausible next menus with roles reversed. No decision reads the other hand’s identities, secret prepared cards or deal seed.

## Tuning and saves

Edit the per-guest coefficients in [profiles.ts](src/profiles.ts) and kitchen or card preferences in [court.ts](src/court.ts). The [decision engine](src/ai.ts) takes a strategy and an independent habit multiplier per diner. Zero removes the habit for comparison. The three playable strengths are 0.5, 1 and 1.5. The shared [rules](src/rules.ts) determine what either diner can afford. Alternate Long Fork prices are confined to the experiment harness.

[Table appraisal](src/tells.ts) compares both offers before a table card and measures the contribution of each cut. [Reaction timing](src/reactions.ts) selects among twelve original illustrated poses per rival and never changes game state. The [lessons](src/lessons.ts) and their [exhaustive tests](src/lessons.test.ts) use the match engine.

The [phone frame](src/frame/README.md) handles installation, safe areas, offline play and updates. The duel key is `maw:kings-portion:1`. Classic keeps its `:cup` ledger, Royal Kitchens uses `:kitchens`, lessons use `:practice`, and settings including the starred reminder use `:court`. Existing tournaments have no rest history and resume under Classic rules. If storage is blocked the current tab still plays. No server account or analytics are required. The earlier dungeon game’s saves are untouched.

## Build and play

Use Node 22.18 or newer. Run `npm ci` once.

| Command | Result |
|---|---|
| `npm run dev` | Vite development server |
| `npm test` | Rules, AI, match, save, frame and experiment checks |
| `npm run build` | Typecheck game and trials, then build the installable site to `dist/` |
| `npm run preview` | Serve the production site locally |
| `npm run standalone` | Create `Maw.html`, one portable playtest file with art, effects, fonts and rules embedded |
| `npm run --silent trials` | Repeat the original Gullet benchmark and ten-way worked example |
| `npm run --silent court` | Reproduce all seven household, learning and Long Fork panels |
| `npm run --silent kitchens -- quick` | Smoke-test both tournament rules on 32 held-out routes |
| `npm run --silent kitchens > trials/kitchens-results.md` | Recreate the 8,192-seed comparison and sensitivity checks |
| `node trials/gullet.ts > trials/gullet-results.md` | Retest six fixed plans on 8,192 new routes through Gullet |
| `npm run art` | Repack the [Royal Kitchens artwork](art/README.md) with ImageMagick 7, optional |
| `node trials/sensitivity.ts` | Repeat the opening stock and card omission checks |

Serve the contents of `dist/` over HTTPS to install on a phone. Open the site in Safari or Chrome, allow the initial download to finish, then use Add to Home Screen or Install. The standalone file runs without an installation step in browsers that allow local HTML. It has no service worker or automatic updates.

## Replay checks

For a deterministic six-course check, open **How to play → Try a worked example → Play this deal from the start** (seed 1122) and play without techniques. Put the two listed cuts on A on odd courses and choose the listed side on even ones. Save any broth beyond the specified drink.

| Course | Your move | Drink | Your glory / Gullet |
|---|---|---|---|
| 1 | Shank + Ribs | 1 for appetite | 16 / 8 |
| 2 | B | None | 24 / 18 |
| 3 | Steak + Shank | 1 for glory | 33 / 30 |
| 4 | A | 1 for appetite | 47 / 34 |
| 5 | Sausage + Haunch | None | 55 / 49 |
| 6 | A | 1 for appetite | 67 / 66 |

For an early ending, restart and put Steak + Haunch on A. Save your broth. Gullet wakes the king while leading. For an offline check, load the production app, wait for the worker to finish installing, disconnect, reload mid-course and finish the match.
